import base64
import mimetypes
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
import unicodedata
from functools import wraps
from urllib.parse import urlparse

from concurrent.futures import ThreadPoolExecutor

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
from flask import Flask, Response, abort, g, jsonify, request, send_from_directory, Request

try:  # Web Push (pywebpush). App still boots without it; push features just report "not ready".
    from pywebpush import webpush, WebPushException
except Exception:  # pragma: no cover
    webpush = None
    WebPushException = Exception

# static_folder=None: Flask isn't allowed to serve the whole project folder
# (app.py, .env, *.sql would otherwise be downloadable). See static_files() below.
# Muunganisho mmoja unaotumika tena kwa maombi yote ya Supabase (haufanyi TLS handshake kila mara).
_http = requests.Session()
_retry = Retry(total=2, connect=2, read=1, other=1, status=0, allowed_methods=frozenset(['GET', 'HEAD']))
_http.mount('https://', HTTPAdapter(pool_connections=8, pool_maxsize=32, max_retries=_retry))
_http.mount('http://', HTTPAdapter(pool_connections=2, pool_maxsize=8, max_retries=_retry))

app = Flask(__name__, static_folder=None)
app.config['MAX_CONTENT_LENGTH'] = 256 * 1024  # reject huge request bodies


class AppRequest(Request):
    # Admin ads route accepts a compressed image (data URL); everything else stays at 256 KB.
    @property
    def max_content_length(self):
        if self.path.startswith('/api/admin/ads'):
            return 1024 * 1024
        if self.path.startswith(('/api/support/', '/api/admin/support/')):
            return 1536 * 1024          # chat: ujumbe + picha iliyobanwa
        if self.path.startswith('/api/auth/avatar'):
            return 320 * 1024           # picha ya profile (imebanwa kuwa ndogo)
        return app.config.get('MAX_CONTENT_LENGTH')

    @max_content_length.setter
    def max_content_length(self, value):
        pass


app.request_class = AppRequest


def _load_local_env():
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
    if not os.path.isfile(env_path):
        return
    try:
        with open(env_path, 'r', encoding='utf-8') as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                k, v = line.split('=', 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k and k not in os.environ:
                    os.environ[k] = v
    except Exception:
        pass


_load_local_env()

def _resolve_session_secret() -> str:
    explicit = os.environ.get('SESSION_SECRET', '').strip()
    if explicit:
        if len(explicit) < 32:
            print('[SECURITY] SESSION_SECRET ni fupi. Tumia angalau herufi 32: python -c "import secrets; print(secrets.token_hex(32))"', flush=True)
        return explicit
    # Never derive the secret from the file path (it is guessable). Use a real secret instead.
    seed = (
        os.environ.get('SUPABASE_SERVICE_ROLE_KEY', '').strip()
        or os.environ.get('DALIPAY_SECRET_KEY', '').strip()
        or os.environ.get('SUPABASE_SECRET_KEY', '').strip()
    )
    if seed:
        print('[SECURITY] SESSION_SECRET haijawekwa. Weka SESSION_SECRET yako mwenyewe kwenye Environment Variables.', flush=True)
        return hashlib.sha256(f'malimi:{seed}'.encode('utf-8')).hexdigest()
    print('[SECURITY] SESSION_SECRET haijawekwa. Secret ya muda imetengenezwa; session zitafutika seva ikizimwa.', flush=True)
    return secrets.token_hex(32)


SESSION_SECRET = _resolve_session_secret()
DEVICE_COOKIE_NAME = 'tra_device_token'
SESSION_COOKIE_NAME = 'malimi_session'
try:
    _session_days = max(1, min(365, int(os.environ.get('SESSION_MAX_AGE_DAYS', '30'))))
except ValueError:
    _session_days = 30
SESSION_MAX_AGE_SEC = 60 * 60 * 24 * _session_days
GENERATION_COIN_COST = 1
GENERATION_COSTS = {'bl': 2, 'nida': 3, 'wakala': 2, 'passport': 2, 'idcard': 2}  # nyingine zote ni GENERATION_COIN_COST
FREE_SIGNUP_COINS = 0  # hakuna coin za bure wakati wa kujisajili

PACKAGES = {
    'coins_22': {'id': 'coins_22', 'label': '22 Coins', 'amountTzs': 2000, 'coins': 22, 'unlimitedDays': 0, 'category': 'coins'},
    'coins_55': {'id': 'coins_55', 'label': '55 Coins', 'amountTzs': 5000, 'coins': 55, 'unlimitedDays': 0, 'category': 'coins'},
    'coins_100': {'id': 'coins_100', 'label': '100 Coins', 'amountTzs': 9000, 'coins': 100, 'unlimitedDays': 0, 'category': 'coins'},
    'coins_230': {'id': 'coins_230', 'label': '230 Coins', 'amountTzs': 20000, 'coins': 230, 'unlimitedDays': 0, 'category': 'coins'},
    'coins_600': {'id': 'coins_600', 'label': '600 Coins', 'amountTzs': 50000, 'coins': 600, 'unlimitedDays': 0, 'category': 'coins'},
    'coins_1200': {'id': 'coins_1200', 'label': '1,200 Coins', 'amountTzs': 100000, 'coins': 1200, 'unlimitedDays': 0, 'category': 'coins'},
    'unlimited_30d': {
        'id': 'unlimited_30d',
        'label': 'Unlimited (1 Month / 30 Days)',
        'amountTzs': 30000,
        'coins': 0,
        'unlimitedDays': 30,
        'category': 'unlimited',
    },
    'unlimited_55d': {
        'id': 'unlimited_55d',
        'label': 'Unlimited (55 Days)',
        'amountTzs': 50000,
        'coins': 0,
        'unlimitedDays': 55,
        'category': 'unlimited',
    },
}


def get_supabase_config():
    url = os.environ.get('SUPABASE_URL', '').strip().rstrip('/')
    if url and not url.startswith(('http://', 'https://')):
        url = f'https://{url}'
    if url.endswith('/rest/v1'):
        url = url[:-8]
    key = (
        os.environ.get('SUPABASE_SERVICE_ROLE_KEY', '').strip()
        or os.environ.get('SUPABASE_SECRET_KEY', '').strip()
    )
    if not url or not key:
        raise RuntimeError('SUPABASE_URL na SUPABASE_SERVICE_ROLE_KEY hazijawekwa kwenye Environment Variables.')
    return url, key


def sb_headers(service_key: str, prefer: str = 'return=representation'):
    headers = {
        'apikey': service_key,
        'Content-Type': 'application/json',
        'Prefer': prefer,
    }
    # Legacy JWT service_role keys require Bearer; new sb_secret_ keys are opaque and fail if sent as Bearer JWT
    if service_key.startswith('eyJ'):
        headers['Authorization'] = f'Bearer {service_key}'
    return headers


def _extract_sb_error(resp: requests.Response) -> str:
    try:
        body = resp.json()
        if isinstance(body, dict):
            msg = body.get('message') or body.get('error_description') or body.get('error') or ''
            hint = body.get('hint') or ''
            return f'{msg} ({hint})'.strip() if hint else str(msg)
    except Exception:
        pass
    return resp.text[:200] if resp.text else f'HTTP {resp.status_code}'


def sb_select(table: str, params: dict):
    url, key = get_supabase_config()
    resp = _http.get(f'{url}/rest/v1/{table}', headers=sb_headers(key), params=params, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'Supabase select {table} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    return resp.json()


def sb_select_all(table: str, params: dict):
    """Inasoma mistari yote kwa kurasa za 1,000 (Supabase inakata kila ombi hapo)."""
    out = []
    while len(out) < 100000:
        page = sb_select(table, dict(params, order=params.get('order', 'id.asc'), limit='1000', offset=str(len(out))))
        out += page
        if len(page) < 1000:
            break
    return out


def sb_insert(table: str, payload: dict):
    url, key = get_supabase_config()
    resp = _http.post(f'{url}/rest/v1/{table}', headers=sb_headers(key), json=payload, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'Supabase insert {table} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    rows = resp.json()
    return rows[0] if isinstance(rows, list) and rows else rows


def sb_update(table: str, params: dict, payload: dict):
    url, key = get_supabase_config()
    resp = _http.patch(f'{url}/rest/v1/{table}', headers=sb_headers(key), params=params, json=payload, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'Supabase update {table} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    return resp.json()


def sb_rpc(fn_name: str, payload: dict):
    url, key = get_supabase_config()
    resp = _http.post(f'{url}/rest/v1/rpc/{fn_name}', headers=sb_headers(key), json=payload, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'Supabase RPC {fn_name} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    return resp.json()


def now_ms():
    return int(time.time() * 1000)


# ----------------------------------------------------------------------------
# Security helpers
# ----------------------------------------------------------------------------
def verbose_errors() -> bool:  # dev only (Admin > Env au Vercel)
    return get_setting('VERBOSE_ERRORS') == '1'


MIN_PASSWORD_LEN = 8
MAX_PASSWORD_LEN = 128  # stops huge passwords being used to burn CPU in scrypt
LOGIN_WINDOW_SEC = 15 * 60
LOGIN_MAX_FAILS_PER_EMAIL = 5
LOGIN_MAX_FAILS_PER_IP = 20
EMAIL_RE = re.compile(r'^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$')

# In-memory rate limiter. Per server instance only: on serverless/multi-instance
# hosting it slows attackers down but is not a hard global limit.
_rl_lock = threading.Lock()
_rl_hits = {}


def rl_count(key: str, window_sec: int) -> int:
    now = time.time()
    with _rl_lock:
        hits = [t for t in _rl_hits.get(key, []) if now - t < window_sec]
        if hits:
            _rl_hits[key] = hits
        else:
            _rl_hits.pop(key, None)
        return len(hits)


def rl_record(key: str):
    now = time.time()
    with _rl_lock:
        _rl_hits.setdefault(key, []).append(now)
        if len(_rl_hits) > 20000:
            cutoff = now - 3600
            for k in [k for k, v in _rl_hits.items() if not v or v[-1] < cutoff]:
                _rl_hits.pop(k, None)


def rl_reset(key: str):
    with _rl_lock:
        _rl_hits.pop(key, None)


def rate_limited(key: str, limit: int, window_sec: int) -> bool:
    """True if the limit is already reached; otherwise records this request."""
    if rl_count(key, window_sec) >= limit:
        return True
    rl_record(key)
    return False


def client_ip() -> str:
    fwd = request.headers.get('X-Forwarded-For', '')
    ip = fwd.split(',')[0].strip() if fwd else (request.remote_addr or '')
    return (ip or 'unknown')[:64]


def get_json_dict() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def clean_text(raw, max_len: int) -> str:
    text = ''.join(ch for ch in str(raw or '') if ch.isprintable())
    return text.strip()[:max_len]


def service_unavailable(err=None):
    if err is not None:
        print(f'[Service Unavailable] {err}', flush=True)
    return jsonify({'error': 'Huduma haipatikani kwa sasa. Tafadhali jaribu tena baadaye.'}), 503


def too_many_requests(message: str = 'Maombi mengi mno. Tafadhali subiri kidogo kisha ujaribu tena.'):
    return jsonify({'error': message}), 429


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(password.encode('utf-8'), salt=salt.encode('utf-8'), n=16384, r=8, p=1, dklen=64)
    return f'{salt}:{derived.hex()}'


def verify_password(password: str, stored: str) -> bool:
    parts = stored.split(':')
    if len(parts) != 2:
        return False
    salt, original_hex = parts
    derived = hashlib.scrypt(password.encode('utf-8'), salt=salt.encode('utf-8'), n=16384, r=8, p=1, dklen=64)
    try:
        original = bytes.fromhex(original_hex)
    except ValueError:
        return False
    return hmac.compare_digest(derived, original)


# Used so that login takes the same time whether or not the email exists.
DUMMY_PASSWORD_HASH = hash_password(secrets.token_hex(8))


def sign_token(user_id: int, sid: str = '') -> str:
    claims = {'uid': user_id, 'exp': now_ms() + SESSION_MAX_AGE_SEC * 1000}
    if sid:
        claims['sid'] = sid
    payload_bytes = json.dumps(claims).encode('utf-8')
    payload = base64.urlsafe_b64encode(payload_bytes).decode('ascii').rstrip('=')
    sig = base64.urlsafe_b64encode(
        hmac.new(SESSION_SECRET.encode('utf-8'), payload.encode('utf-8'), hashlib.sha256).digest()
    ).decode('ascii').rstrip('=')
    return f'{payload}.{sig}'


def verify_token(token: str):
    res = verify_token_full(token)
    return res[0] if res else None


def verify_token_full(token: str):
    """Returns (user_id, session_id) or None. session_id is '' for tokens issued before one-device login existed."""
    parts = token.split('.')
    if len(parts) != 2:
        return None
    payload, sig = parts
    expected = base64.urlsafe_b64encode(
        hmac.new(SESSION_SECRET.encode('utf-8'), payload.encode('utf-8'), hashlib.sha256).digest()
    ).decode('ascii').rstrip('=')
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        padded = payload + '=' * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded).decode('utf-8'))
        uid = data.get('uid')
        exp = data.get('exp', 0)
        if not isinstance(uid, int) or isinstance(uid, bool) or not isinstance(exp, int):
            return None
        # Reject expired tokens and tokens with an expiry longer than we ever issue.
        if exp < now_ms() or exp > now_ms() + SESSION_MAX_AGE_SEC * 1000 + 60000:
            return None
        sid = data.get('sid') or ''
        return uid, (sid if isinstance(sid, str) else '')
    except Exception:
        return None


# ----------------------------------------------------------------------------
# Sessions: one device at a time
# ----------------------------------------------------------------------------
def new_session_id() -> str:
    return secrets.token_hex(16)


def set_user_session(user_id: int, sid: str):
    """The newest login wins: saving a new sid makes every older device's token invalid."""
    sb_update('users', {'id': f'eq.{user_id}'}, {'session_id': sid})


# ----------------------------------------------------------------------------
# Kumbukumbu ya shughuli ya mtumiaji (login ya mwisho, mara ya mwisho kuonekana, idadi ya login).
# Ni "best-effort": inahitaji safu mpya kwenye users (angalia migration mwishoni mwa supabase_schema.sql).
# Safu zikiwa hazipo, app inaendelea kufanya kazi kama kawaida na kumbukumbu hii inajizima yenyewe.
# ----------------------------------------------------------------------------
_TRACK = {'ok': True}
_seen_cache = {}
SEEN_EVERY_MS = 5 * 60 * 1000


def _track(user_id: int, payload: dict):
    if not _TRACK['ok']:
        return
    try:
        sb_update('users', {'id': f'eq.{user_id}'}, payload)
    except requests.HTTPError as e:
        if getattr(getattr(e, 'response', None), 'status_code', 0) == 400:   # safu hazipo bado
            _TRACK['ok'] = False
    except Exception:
        pass


def track_login(row: dict):
    ts = now_ms()
    _seen_cache[int(row['id'])] = ts
    if 'login_count' in row:
        _track(int(row['id']), {'last_login_at': ts, 'last_seen_at': ts, 'login_count': int(row.get('login_count') or 0) + 1})


def track_seen(user_id: int):
    ts = now_ms()
    if not _TRACK['ok'] or ts - _seen_cache.get(user_id, 0) < SEEN_EVERY_MS:
        return
    if len(_seen_cache) > 5000:
        _seen_cache.clear()
    _seen_cache[user_id] = ts
    _track(user_id, {'last_seen_at': ts})


SESSION_REPLACED_MSG = 'Akaunti hii imeingia kwenye kifaa kingine. Kwa usalama, akaunti inatumika kifaa kimoja tu kwa wakati mmoja. Ingia tena kama unataka kuitumia hapa.'


def session_replaced_response():
    return jsonify({'error': SESSION_REPLACED_MSG, 'code': 'session_replaced'}), 401


def generate_initial_password() -> str:
    alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    return ''.join(secrets.choice(alphabet) for _ in range(8))


def find_user_by_identifier(identifier: str):
    identifier = (identifier or '').strip().lower()[:254]
    if not identifier:
        return None
    if '@' in identifier:
        params = {'select': '*', 'email': f'eq.{identifier}', 'limit': '1'}
    else:
        pn = normalize_phone_tz(identifier)
        if not pn:
            return None
        params = {'select': '*', 'phone': f'in.({",".join(phone_variants(pn))})', 'limit': '1'}
    rows = sb_select('users', params)
    return rows[0] if rows else None


_PHONE_CHARS = set('0123456789+ -()')


def find_login_candidates(identifier: str):
    """Login id can be a phone number, an email or the full name. Returns up to 5 matching rows
    (several people can share a name; the password then decides which one it is)."""
    identifier = ' '.join((identifier or '').strip().split())[:254]
    if not identifier:
        return []
    low = identifier.lower()
    if '@' in low:
        return sb_select('users', {'select': '*', 'email': f'eq.{low}', 'limit': '1'})
    if all(ch in _PHONE_CHARS for ch in identifier):
        pn = normalize_phone_tz(identifier)
        if not pn:
            return []
        return sb_select('users', {'select': '*', 'phone': f'in.({",".join(phone_variants(pn))})', 'limit': '1'})
    # name: case-insensitive exact match. Characters that act as wildcards/separators in a
    # PostgREST pattern are matched with eq (case-sensitive) instead of ilike.
    if any(ch in identifier for ch in '%_*\\,()'):
        return sb_select('users', {'select': '*', 'full_name': f'eq.{identifier}', 'limit': '5'})
    return sb_select('users', {'select': '*', 'full_name': f'ilike.{identifier}', 'limit': '5'})


def sanitize_identifier(raw) -> str:
    if not isinstance(raw, str):
        return ''
    return ''.join(ch for ch in raw.strip() if ch.isalnum() or ch in ('_', '-'))[:128]


def _is_https() -> bool:
    return (
        request.is_secure
        or request.headers.get('X-Forwarded-Proto', '') == 'https'
        or os.environ.get('VERCEL') == '1'
    )


def _cookie_attrs() -> str:
    return 'HttpOnly; Secure; SameSite=None; Partitioned' if _is_https() else 'HttpOnly; SameSite=Lax'


def set_device_cookie(response, token: str):
    max_age = 60 * 60 * 24 * 365 * 2
    response.headers.add(
        'Set-Cookie',
        f'{DEVICE_COOKIE_NAME}={token}; Path=/; Max-Age={max_age}; {_cookie_attrs()}',
    )


def set_session_cookie(response, token: str):
    response.headers.add(
        'Set-Cookie',
        f'{SESSION_COOKIE_NAME}={token}; Path=/; Max-Age={SESSION_MAX_AGE_SEC}; {_cookie_attrs()}',
    )


def clear_session_cookie(response):
    response.headers.add(
        'Set-Cookie',
        f'{SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; {_cookie_attrs()}',
    )


def _allowed_origins() -> set:
    raw = get_setting('ALLOWED_ORIGINS')
    return {o.strip().rstrip('/').lower() for o in raw.split(',') if o.strip()}


def verify_same_origin():
    host = (request.headers.get('X-Forwarded-Host') or request.headers.get('Host') or '').split(',')[0].strip().lower()
    source = request.headers.get('Origin') or request.headers.get('Referer') or ''
    if not source:
        # Browsers always send Origin on cross-site POSTs; no header = non-browser client.
        return True
    try:
        parsed = urlparse(source)
    except Exception:
        return False
    if f'{parsed.scheme}://{parsed.netloc}'.lower() in _allowed_origins():
        return True
    return bool(host) and parsed.netloc.lower() == host


CSRF_EXEMPT_PATHS = {'/api/payments/dalipay/webhook', '/api/payments/dalipay/callback'}


@app.before_request
def csrf_guard():
    # The session cookie is SameSite=None, so EVERY state-changing API route
    # (not only login/register) must check where the request came from.
    if (
        request.method in ('POST', 'PUT', 'PATCH', 'DELETE')
        and request.path.startswith('/api/')
        and request.path not in CSRF_EXEMPT_PATHS
        and not verify_same_origin()
    ):
        return jsonify({'error': 'Invalid request origin.'}), 403


@app.after_request
def add_security_headers(resp):
    resp.headers.setdefault('X-Content-Type-Options', 'nosniff')
    resp.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    resp.headers.setdefault('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    # Set FRAME_ANCESTORS (e.g. "'self' https://your-site.com") if this app must be embedded in an iframe.
    frame_ancestors = get_setting('FRAME_ANCESTORS') or "'self'"
    resp.headers.setdefault(
        'Content-Security-Policy',
        f"frame-ancestors {frame_ancestors}; base-uri 'self'; object-src 'none'",
    )
    if _is_https():
        resp.headers.setdefault('Strict-Transport-Security', 'max-age=31536000')
    if request.path == '/api/ads' and request.method == 'GET':
        # Matangazo ni sawa kwa kila mtu: CDN iyahifadhi dakika 1 ili database isisomwe kila ziara.
        resp.headers['Cache-Control'] = 'public, max-age=30, s-maxage=60, stale-while-revalidate=300'
    elif (request.path == '/api/events' and request.method == 'GET' and resp.status_code == 200 and not request.headers.get('Authorization')
          and not request.cookies.get(SESSION_COOKIE_NAME) and 'Set-Cookie' not in resp.headers):
        resp.headers['Cache-Control'] = 'public, max-age=0, s-maxage=60'   # mgeni: jibu ni lilelile kwa wote
    elif request.path.startswith('/api/') and request.path != '/api/maintenance':
        resp.headers['Cache-Control'] = 'no-store'
    return resp


# Admin aliyethibitishwa hahitaji kuulizwa database kila ombi la paneli (sekunde 15 tu, kisha anakaguliwa tena).
_ADMIN_AUTH = {}
ADMIN_AUTH_TTL_MS = 15000


# Kila ombi la mtumiaji lilisoma jedwali la users kuthibitisha akaunti. Sasa jibu hukumbukwa sekunde 20 kwa kila mtumiaji
# (kuzuiwa/kuingia kifaa kingine kunatambuliwa ndani ya sekunde 20; kukataliwa kwa sid kunasomwa upya mara moja).
_AUTH_CACHE = {}
AUTH_CACHE_TTL_MS = 20000


def _auth_row(uid, fresh=False):
    c = _AUTH_CACHE.get(uid)
    if not fresh and c and now_ms() - c[0] < AUTH_CACHE_TTL_MS:
        return c[1]
    rows = sb_select('users', {'select': 'id,email,phone,is_blocked,session_id', 'id': f'eq.{uid}', 'limit': '1'})
    row = rows[0] if rows else None
    if len(_AUTH_CACHE) > 3000:
        _AUTH_CACHE.clear()
    if row:
        _AUTH_CACHE[uid] = (now_ms(), row)
    else:
        _AUTH_CACHE.pop(uid, None)
    return row


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        token = auth[7:].strip() if auth.startswith('Bearer ') else (request.cookies.get(SESSION_COOKIE_NAME, '') or '')
        if not token:
            return jsonify({'error': 'Tafadhali ingia kwenye akaunti yako kwanza.'}), 401
        verified = verify_token_full(token)
        if verified is None:
            return jsonify({'error': 'Session imeisha. Tafadhali ingia tena.'}), 401
        uid, token_sid = verified
        if request.path.startswith('/api/admin/') and now_ms() - _ADMIN_AUTH.get(uid, 0) < ADMIN_AUTH_TTL_MS:
            g.is_admin, g.user_id = True, uid
            return fn(*args, **kwargs)
        try:
            row = _auth_row(uid)
        except RuntimeError as e:
            return service_unavailable(e)
        if not row:
            return jsonify({'error': 'Session imeisha. Tafadhali ingia tena.'}), 401
        if row.get('is_blocked'):
            return jsonify({'error': 'Akaunti yako imezuiwa. Tafadhali wasiliana na msaada.'}), 403
        g.is_admin = is_admin_row(row)
        if g.is_admin:
            if len(_ADMIN_AUTH) > 50:
                _ADMIN_AUTH.clear()
            _ADMIN_AUTH[uid] = now_ms()
        # One device at a time (admins are exempt). Tokens from before this feature carry no sid and
        # stay valid only until the account's next login stores a session id.
        stored_sid = row.get('session_id') or ''
        if not g.is_admin and stored_sid and token_sid != stored_sid:
            # Rekodi ya kumbukumbu inaweza kuwa ya zamani (mtumiaji ameingia upya sasa hivi): soma upya kabla ya kukataa.
            try:
                row = _auth_row(uid, fresh=True)
            except RuntimeError as e:
                return service_unavailable(e)
            if not row:
                return jsonify({'error': 'Session imeisha. Tafadhali ingia tena.'}), 401
            if row.get('is_blocked'):
                return jsonify({'error': 'Akaunti yako imezuiwa. Tafadhali wasiliana na msaada.'}), 403
            stored_sid = row.get('session_id') or ''
            if stored_sid and token_sid != stored_sid:
                return session_replaced_response()
        g.user_id = uid
        track_seen(uid)
        return fn(*args, **kwargs)

    return wrapper


def verified_ids():
    """Orodha ya watumiaji waliothibitishwa na admin (app_settings.verified_users, JSON ya id)."""
    try:
        raw = json.loads(get_setting('verified_users', '[]') or '[]')
    except (ValueError, TypeError):
        raw = []
    return {int(x) for x in raw if str(x).isdigit()}


def sanitize_user(row: dict):
    unlimited_until = int(row.get('unlimited_until') or 0)
    return {
        'id': int(row['id']),
        'fullName': row['full_name'],
        'email': row.get('email') or '',
        'phone': row.get('phone') or '',
        'coins': int(row.get('coins') or 0),
        'unlimitedUntil': unlimited_until,
        'isUnlimited': unlimited_until > now_ms(),
        'freeBonusGranted': bool(row.get('free_bonus_granted')),
        'isAdmin': is_admin_row(row),
        'verified': bool(is_admin_row(row) or int(row['id']) in verified_ids()),
        'isInstant': bool(row.get('is_instant')),
        'createdAt': int(row.get('created_at') or 0),
        'avatar': row.get('avatar') or '',
        'isBlocked': bool(row.get('is_blocked')),
        'mustChangePassword': bool(row.get('must_change_password')),
    }


def normalize_phone_tz(raw: str):
    digits = ''.join(ch for ch in raw if ch.isdigit())
    if digits.startswith('255') and len(digits) == 12:
        return digits
    if digits.startswith('0') and len(digits) == 10:
        return '255' + digits[1:]
    if len(digits) == 9 and digits[0] in ('6', '7'):
        return '255' + digits
    return None


def to_local_tz_phone(normalized_phone: str) -> str:
    if normalized_phone.startswith('255') and len(normalized_phone) == 12:
        return '0' + normalized_phone[3:]
    return normalized_phone


VALID_DALIPAY_PROVIDERS = ('Tigo', 'Airtel', 'Halopesa', 'Azampesa', 'Mpesa')


def resolve_dalipay_provider(raw_provider: str, normalized_phone: str) -> str:
    cleaned = (raw_provider or '').strip().lower()
    for p in VALID_DALIPAY_PROVIDERS:
        if p.lower() == cleaned:
            return p
    local = to_local_tz_phone(normalized_phone)
    prefix = local[:3]
    if prefix in ('074', '075', '076', '079'):
        return 'Mpesa'
    if prefix in ('071', '065', '067', '077'):
        return 'Tigo'
    if prefix in ('078', '068', '069'):
        return 'Airtel'
    if prefix in ('061', '062'):
        return 'Halopesa'
    return 'Mpesa'


DALIPAY_FIELDS = (
    ('public_key', 'DALIPAY_PUBLIC_KEY'),
    ('secret_key', 'DALIPAY_SECRET_KEY'),
    ('callback_secret', 'DALIPAY_CALLBACK_SECRET'),
    ('base_url', 'DALIPAY_BASE_URL'),
)

VAPID_FIELDS = (
    ('vapid_public_key', 'VAPID_PUBLIC_KEY'),
    ('vapid_private_key', 'VAPID_PRIVATE_KEY'),
    ('vapid_subject', 'VAPID_SUBJECT'),
)

ADMIN_ENV_FIELDS = DALIPAY_FIELDS + VAPID_FIELDS


def _stored_dalipay():
    """Mipangilio ya zamani (app_settings.key = 'dalipay'). Bado inasomwa ili isipotee. Hairushi error."""
    try:
        rows = sb_select('app_settings', {'select': 'value', 'key': 'eq.dalipay', 'limit': '1'})
        v = rows[0].get('value') if rows else {}
        return v if isinstance(v, dict) else {}
    except Exception as e:
        print(f'[Dalipay settings] {e}', flush=True)
        return {}


# ----------------------------------------------------------------------------
# Env / Settings: Admin (database) -> Vercel Environment Variable -> default
# Kila kitu kinachohitajika baada ya database kufunguka kinasomwa kupitia get_setting().
# ----------------------------------------------------------------------------
_ENV_TTL_SEC = 30          # seva nyingine za Vercel zinaona mabadiliko ndani ya sekunde 30 (hii inaona papo hapo)
_ENV_CACHE = {'at': 0.0, 'data': {}}

# (id, kichwa, [(NAME, maelezo, siri?, mfano)])
ENV_GROUPS = (
    ('pay', 'Malipo (Dalipay)', (
        ('DALIPAY_PUBLIC_KEY', 'Public Key', True, 'Bandika hapa'),
        ('DALIPAY_SECRET_KEY', 'Secret Key', True, 'Bandika hapa'),
        ('DALIPAY_CALLBACK_SECRET', 'Callback / Webhook Secret', True, 'Bandika hapa'),
        ('DALIPAY_BASE_URL', 'Base URL', False, 'https://app.dalipay.co.tz'),
        ('DALIPAY_API_URL', 'API URL (hiari, inabadilisha collections URL)', False, 'https://.../api/v1/collections'),
    )),
    ('push', 'Arifa za Push (VAPID)', (
        ('VAPID_PUBLIC_KEY', 'VAPID Public Key', True, 'Bandika hapa'),
        ('VAPID_PRIVATE_KEY', 'VAPID Private Key', True, 'Bandika hapa'),
        ('VAPID_SUBJECT', 'VAPID Subject', False, 'mailto:admin@example.com'),
        ('PUSH_ALLOWED_HOSTS', 'Push hosts za ziada (tenganisha kwa koma)', False, 'push.example.com'),
    )),
    ('nida', 'NIDA Photo API', (
        ('NIDA_PHOTO_API_URL', 'API URL', False, 'https://nida-photo.up.railway.app/api/v1/nida-photo'),
        ('NIDA_PHOTO_API_KEY', 'API Key', True, 'Bandika hapa'),
        ('NIDA_PHOTO_SYSTEM_ID', 'System ID', False, 'Bandika hapa'),
    )),
    ('contact', 'Mawasiliano', (
        ('CONTACT_PHONE', 'Namba ya simu', False, '0754123456'),
        ('CONTACT_WHATSAPP', 'Namba ya WhatsApp', False, '255754123456'),
        ('CONTACT_WHATSAPP_GROUP', 'Link ya WhatsApp Group', False, 'https://chat.whatsapp.com/...'),
    )),
    ('security', 'Usalama na Msimamizi', (
        ('CRON_SECRET', 'Cron Secret (herufi 16 au zaidi)', True, 'Bandika hapa'),
        ('ADMIN_EMAILS', 'Barua pepe za admin (tenganisha kwa koma)', False, 'admin@example.com'),
        ('ALLOWED_ORIGINS', 'Origins zinazoruhusiwa (koma)', False, 'https://example.com'),
        ('FRAME_ANCESTORS', 'Frame ancestors (iframe)', False, "'self' https://example.com"),
        ('VERBOSE_ERRORS', 'Maelezo ya makosa ya developer (1 = washa)', False, '0'),
    )),
)
ENV_EDITABLE = {item[0]: item for _g, _t, items in ENV_GROUPS for item in items}

# Hizi lazima ziwe Vercel tu: app inazihitaji kabla database haijafunguka au wakati seva inaanza.
ENV_VERCEL_ONLY = (
    ('SUPABASE_URL', 'Anwani ya database'),
    ('SUPABASE_SERVICE_ROLE_KEY', 'Key ya database'),
    ('SESSION_SECRET', 'Siri ya session'),
    ('SESSION_MAX_AGE_DAYS', 'Siku za session'),
)


def _env_store_raw():
    """Inasoma mipangilio yote mara moja: ya zamani ('dalipay') kisha mpya ('env'); mpya inashinda."""
    url, key = get_supabase_config()
    resp = _http.get(f'{url}/rest/v1/app_settings', headers=sb_headers(key),
                     params={'select': 'key,value', 'key': 'in.(env,dalipay)'}, timeout=5)
    if not resp.ok:
        raise requests.HTTPError(f'env settings read failed ({resp.status_code})', response=resp)
    by = {r.get('key'): r.get('value') for r in resp.json()}
    legacy = by.get('dalipay') if isinstance(by.get('dalipay'), dict) else {}
    cur = by.get('env') if isinstance(by.get('env'), dict) else {}
    return legacy, cur


def _load_env_store(force=False):
    now = time.time()
    if not force and now - _ENV_CACHE['at'] < _ENV_TTL_SEC:
        return _ENV_CACHE['data']
    try:
        legacy, cur = _env_store_raw()
        data = {}
        for field, env_name in ADMIN_ENV_FIELDS:
            v = str(legacy.get(field) or '').strip()
            if v:
                data[env_name] = v
        for k, v in cur.items():
            v = str(v or '').strip()
            if k in ENV_EDITABLE and v:
                data[k] = v
    except RuntimeError:
        data = _ENV_CACHE['data']      # Supabase bado haijawekwa: tumia Vercel env tu
    except Exception as e:
        print(f'[Env settings] {e}', flush=True)
        data = _ENV_CACHE['data']      # database imekwama: tumia thamani ya mwisho inayojulikana
    _ENV_CACHE['at'] = now
    _ENV_CACHE['data'] = data
    return data


def get_setting(name, default=''):
    """Admin kwanza, kisha Vercel env, kisha default. Haitoi error."""
    v = _load_env_store().get(name)
    if v:
        return v
    v = os.environ.get(name, '').strip()
    return v or default


def setting_source(name):
    if _load_env_store().get(name):
        return 'admin'
    return 'env' if os.environ.get(name, '').strip() else 'none'


def get_dalipay_config():
    """Admin Panel ikiwa na thamani inashinda; vinginevyo inatumia Environment Variable."""
    return {field: get_setting(env_name) for field, env_name in DALIPAY_FIELDS}


def get_vapid_settings():
    """Thamani ghafi za VAPID kutoka Admin Panel au Environment Variable."""
    return {field: get_setting(env_name) for field, env_name in VAPID_FIELDS}


def resolve_dalipay_urls(cfg=None):
    cfg = cfg or get_dalipay_config()
    explicit_api = get_setting('DALIPAY_API_URL').rstrip('/')
    raw_base = (cfg.get('base_url') or 'https://app.dalipay.co.tz').strip().rstrip('/')
    if not raw_base.startswith(('http://', 'https://')):
        raw_base = f'https://{raw_base}'
    if raw_base.endswith('/api/v1/collections'):
        raw_base = raw_base[:-len('/api/v1/collections')]
    elif raw_base.endswith('/api/v1'):
        raw_base = raw_base[:-len('/api/v1')]
    collections_url = explicit_api or f'{raw_base}/api/v1/collections'
    return raw_base, collections_url


def get_contact_config():
    raw_wa = get_setting('CONTACT_WHATSAPP')
    raw_phone = get_setting('CONTACT_PHONE')
    wa_digits_raw = ''.join(ch for ch in raw_wa if ch.isdigit())
    wa_digits = normalize_phone_tz(raw_wa) or (wa_digits_raw if len(wa_digits_raw) >= 9 else '')
    phone_clean = ''.join(ch for ch in raw_phone if ch.isdigit() or ch == '+')
    phone_href = f'tel:{phone_clean}' if phone_clean else ''
    # Group la WhatsApp linatoka Vercel (CONTACT_WHATSAPP_GROUP). Linakubaliwa tu kama ni link halali ya WhatsApp.
    raw_group = get_setting('CONTACT_WHATSAPP_GROUP') or 'https://chat.whatsapp.com/KHQxXKYYv7K9CBm7vYCvqJ?s=cl&p=a&iam=2'
    if raw_group and '://' not in raw_group:
        raw_group = 'https://' + raw_group
    group_ok = raw_group.lower().startswith(('https://chat.whatsapp.com/', 'https://whatsapp.com/channel/', 'https://www.whatsapp.com/channel/'))
    return {
        'whatsappGroup': raw_group if group_ok else '',
        'whatsapp': raw_wa,
        'whatsappDigits': wa_digits,
        'phone': raw_phone,
        'phoneHref': phone_href,
    }



# ----------------------------------------------------------------------------
# Admin + settings (prices, offers)
# ----------------------------------------------------------------------------
def phone_variants(n):
    return [to_local_tz_phone(n), n, '+' + n]


def admin_emails():
    raw = get_setting('ADMIN_EMAILS').replace('"', '').replace("'", '')
    return {e.strip().lower() for e in re.split(r'[,;\s]+', raw) if e.strip()}


def is_admin_row(row):
    return bool(row) and (row.get('email') or '').strip().lower() in admin_emails()


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not getattr(g, 'is_admin', False):
            return jsonify({'error': 'Huna ruhusa ya admin.'}), 403
        return fn(*args, **kwargs)
    return wrapper


def sb_delete(table, params):
    url, key = get_supabase_config()
    resp = _http.delete(f'{url}/rest/v1/{table}', headers=sb_headers(key), params=params, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'Supabase delete {table} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    try:
        rows = resp.json()
        return rows if isinstance(rows, list) else []
    except ValueError:
        return []


_SETTINGS_CACHE = {'t': 0.0, 'v': None}
SETTINGS_TTL_SEC = 60


def get_settings(fresh=False):
    """Mipangilio ya app. Inakumbukwa sekunde 5 ili maombi mengi yasipige database kila mara.
    fresh=True: soma upya (kwa malipo, makato na kurasa za admin)."""
    now = time.time()
    if not fresh and _SETTINGS_CACHE['v'] is not None and now - _SETTINGS_CACHE['t'] < SETTINGS_TTL_SEC:
        return _SETTINGS_CACHE['v']
    try:
        rows = sb_select('app_settings', {'select': 'key,value', 'key': 'in.(packages,offer,offers,costs,maintenance,events,events_push)'})
        v = {r_['key']: r_['value'] for r_ in rows}
        _SETTINGS_CACHE['v'], _SETTINGS_CACHE['t'] = v, now
        return v
    except Exception as e:
        print(f'[Settings] {e}', flush=True)
        return {}


def save_setting(key, value):
    url, k = get_supabase_config()
    resp = requests.post(f'{url}/rest/v1/app_settings', params={'on_conflict': 'key'},
                         headers=sb_headers(k, 'resolution=merge-duplicates,return=minimal'),
                         json={'key': key, 'value': value, 'updated_at': now_ms()}, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'save setting failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    _SETTINGS_CACHE['v'] = None  # admin amebadilisha: soma upya ombi linalofuata


def base_costs(st):
    """Bei ya kila huduma (coins): ya admin ikiwepo, la sivyo ya kawaida."""
    stored = st.get('costs') if isinstance(st.get('costs'), dict) else {}
    return {k: int(stored.get(k) or GENERATION_COSTS.get(k, GENERATION_COIN_COST)) for k in MAINTENANCE_SERVICES}


MAINTENANCE_SERVICES = {
    'tin': 'TIN Certificate',
    'bl': 'Business License',
    'sticker': 'Sticker',
    'nida': 'Copy ya NIDA',
    'cardcopy': 'Nakala ya Kadi',
    'wakala': 'Bando la Wakala',
    'nauli': 'Stika ya Nauli',
    'tozo': 'Bango la Tozo',
    'passport': 'Passport Size',
    'sigstamp': 'Sahihi & Muhuri',
    'idcard': 'Kadi ya Kazi / VICOBA',
}


def maintenance_state(st):
    m = st.get('maintenance') if isinstance(st.get('maintenance'), dict) else {}
    return {k: bool(m.get(k)) for k in MAINTENANCE_SERVICES}


def maintenance_reply(service):
    name = MAINTENANCE_SERVICES[service]
    return jsonify({'ok': False, 'error': f'Huduma ya {name} ipo kwenye matengenezo. Tafadhali subiri.', 'maintenance': True}), 503


# ----------------------------------------------------------------------------
# MFUMO WA MATUKIO (Christmas, Mwaka Mpya, Boxing Day na sikukuu zote)
# Tukio lina: jina, tarehe, mandhari, zawadi, anayestahili na ujumbe. Admin analiwasha/kulizima
# kutoka Admin Panel (Otomatiki / Washa sasa / Zima). Zawadi inaamuliwa na SERVER pekee.
# Yanahifadhiwa kwenye app_settings (key 'events'), hakuna jedwali jipya.
# ----------------------------------------------------------------------------
import calendar as _cal
from datetime import date as _date

EAT_OFFSET_MS = 3 * 3600000          # saa za Tanzania (UTC+3, hakuna DST)
_EV_DAY = 86400000
EVENT_MODES = ('auto', 'on', 'off')
EVENT_GIFTS = ('free', 'discount', 'bonus', 'none')
EVENT_AUDIENCES = ('paid', 'all', 'today')   # waliowahi kununua / wote waliosajiliwa / wanunuzi wa leo
_GIFT_TIER = {'none': 0, 'bonus': 1, 'discount': 2, 'free': 3}

# rule: ('md', mwezi, siku, mwezi_wa_mwisho, siku_ya_mwisho) | ('easter',) | ('blackfriday',) | None (admin anaweka tarehe)
DEFAULT_EVENTS = [
    dict(id='christmas', teaserDays=7, name='Christmas', emoji='🎄', theme='christmas', mode='auto', rule=('md', 12, 25, 12, 25),
         gift={'type': 'free', 'value': 0}, audience='paid',
         message='Heri ya Krismasi! Leo huduma zote ni BURE kwako, kama zawadi yetu.'),
    dict(id='newyear', teaserDays=5, name='Mwaka Mpya', emoji='🎆', theme='newyear', mode='auto', rule=('md', 1, 1, 1, 1),
         gift={'type': 'free', 'value': 0}, audience='paid',
         message='Heri ya Mwaka Mpya! Leo huduma zote ni BURE kwako. Tunakushukuru kwa kuwa nasi.'),
    dict(id='boxing', teaserDays=2, name='Boxing Day', emoji='🎁', theme='boxing', mode='auto', rule=('md', 12, 26, 12, 26),
         gift={'type': 'discount', 'value': 50}, audience='all',
         message='Boxing Day! Punguzo la 50% kwenye huduma zote leo.'),
    dict(id='eid_fitr', teaserDays=3, name='Eid al-Fitr', emoji='🌙', theme='eid', mode='off', rule=None,
         gift={'type': 'discount', 'value': 30}, audience='all',
         message='Eid Mubarak! Punguzo la 30% kwenye huduma zote leo.'),
    dict(id='eid_adha', teaserDays=3, name='Eid al-Adha', emoji='🌙', theme='eid', mode='off', rule=None,
         gift={'type': 'discount', 'value': 30}, audience='all',
         message='Eid Mubarak! Punguzo la 30% kwenye huduma zote leo.'),
    dict(id='easter', teaserDays=3, name='Pasaka', emoji='🐣', theme='easter', mode='off', rule=('easter',),
         gift={'type': 'discount', 'value': 20}, audience='all',
         message='Heri ya Pasaka! Punguzo la 20% kwenye huduma zote leo.'),
    dict(id='sabasaba', teaserDays=2, name='Sabasaba', emoji='🇹🇿', theme='sabasaba', mode='off', rule=('md', 7, 7, 7, 7),
         gift={'type': 'bonus', 'value': 10}, audience='all',
         message='Heri ya Sabasaba! Ukinunua coin leo unaongezewa coin 10 za zawadi.'),
    dict(id='nanenane', teaserDays=2, name='Nane Nane', emoji='🌾', theme='nanenane', mode='off', rule=('md', 8, 8, 8, 8),
         gift={'type': 'discount', 'value': 20}, audience='all',
         message='Heri ya Nane Nane! Punguzo la 20% kwenye huduma zote leo.'),
    dict(id='uhuru', teaserDays=2, name='Siku ya Uhuru', emoji='🇹🇿', theme='uhuru', mode='off', rule=('md', 12, 9, 12, 9),
         gift={'type': 'discount', 'value': 30}, audience='all',
         message='Heri ya Siku ya Uhuru! Punguzo la 30% kwenye huduma zote leo.'),
    dict(id='mapinduzi', teaserDays=2, name='Mapinduzi', emoji='🌴', theme='mapinduzi', mode='off', rule=('md', 1, 12, 1, 12),
         gift={'type': 'discount', 'value': 20}, audience='all',
         message='Heri ya Siku ya Mapinduzi! Punguzo la 20% kwenye huduma zote leo.'),
    dict(id='muungano', teaserDays=2, name='Muungano', emoji='🤝', theme='muungano', mode='off', rule=('md', 4, 26, 4, 26),
         gift={'type': 'discount', 'value': 20}, audience='all',
         message='Heri ya Siku ya Muungano! Punguzo la 20% kwenye huduma zote leo.'),
    dict(id='wafanyakazi', teaserDays=2, name='Siku ya Wafanyakazi', emoji='⚒️', theme='wafanyakazi', mode='off', rule=('md', 5, 1, 5, 1),
         gift={'type': 'discount', 'value': 25}, audience='all',
         message='Heri ya Siku ya Wafanyakazi! Punguzo la 25% kwenye huduma zote leo.'),
    dict(id='blackfriday', teaserDays=3, name='Black Friday', emoji='🛍️', theme='blackfriday', mode='off', rule=('blackfriday',),
         gift={'type': 'discount', 'value': 40}, audience='all',
         message='Black Friday! Punguzo la 40% kwenye huduma zote leo.'),
]
_EVENT_DEFAULT_IDS = {e['id'] for e in DEFAULT_EVENTS}
_EVENT_FIELDS = ('mode', 'name', 'emoji', 'message', 'startDate', 'endDate', 'gift', 'audience', 'teaserDays', 'notify', 'fx', 'decor', 'musicUrl', 'volume', 'playlist', 'shuffle')


def _eat_ms(y, m, d):
    return _cal.timegm((y, m, d, 0, 0, 0)) * 1000 - EAT_OFFSET_MS


def _eat_date(ms):
    t = time.gmtime((ms + EAT_OFFSET_MS) / 1000)
    return '%04d-%02d-%02d' % (t.tm_year, t.tm_mon, t.tm_mday)


def _parse_ymd(raw):
    m = re.fullmatch(r'(\d{4})-(\d{2})-(\d{2})', str(raw or '').strip())
    if not m:
        raise ValueError('Tarehe si sahihi (tumia mwaka-mwezi-siku, mfano 2027-03-10).')
    y, mo, d = (int(x) for x in m.groups())
    _date(y, mo, d)
    return y, mo, d


def _easter_date(y):
    a, b, c = y % 19, y // 100, y % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g_ = (b - f + 1) // 3
    h = (19 * a + b - d - g_ + 15) % 30
    i, k = c // 4, c % 4
    l_ = (32 + 2 * e + 2 * i - h - k) % 7
    m_ = (a + 11 * h + 22 * l_) // 451
    month = (h + l_ - 7 * m_ + 114) // 31
    day = ((h + l_ - 7 * m_ + 114) % 31) + 1
    return month, day


def _rule_window(rule, year):
    kind = rule[0]
    if kind == 'md':
        return _eat_ms(year, rule[1], rule[2]), _eat_ms(year, rule[3], rule[4]) + _EV_DAY
    if kind == 'easter':
        mo, d = _easter_date(year)
        return _eat_ms(year, mo, d), _eat_ms(year, mo, d) + _EV_DAY
    if kind == 'blackfriday':   # Ijumaa ya 4 ya Novemba
        d = 1 + (4 - _date(year, 11, 1).weekday()) % 7 + 21
        return _eat_ms(year, 11, d), _eat_ms(year, 11, d) + _EV_DAY
    return 0, 0


def _event_window(ev, now):
    """(mwanzo, mwisho) kwa ms. Tarehe za admin zinashinda; vinginevyo sheria ya kila mwaka."""
    try:
        if ev.get('startDate') and ev.get('endDate'):
            y, m, d = _parse_ymd(ev['startDate'])
            y2, m2, d2 = _parse_ymd(ev['endDate'])
            return _eat_ms(y, m, d), _eat_ms(y2, m2, d2) + _EV_DAY
        rule = ev.get('rule')
        if not rule:
            return 0, 0
        year = time.gmtime((now + EAT_OFFSET_MS) / 1000).tm_year
        s_, e_ = _rule_window(rule, year)
        if now >= e_:
            s_, e_ = _rule_window(rule, year + 1)
        return s_, e_
    except (ValueError, TypeError):
        return 0, 0


def _event_state(ev, now):
    if ev['mode'] == 'off':
        return 'off'
    if ev['mode'] == 'on':
        return 'live'
    s_, e_ = ev['startMs'], ev['endMs']
    if not e_:
        return 'idle'
    if s_ <= now < e_:
        return 'live'
    if s_ - ev['teaserMs'] <= now < s_:
        return 'upcoming'
    return 'idle'


EVENT_FX_KEYS = ('fall', 'fire', 'top', 'side', 'pins')
EVENT_CARD_MODES = ('mini', 'big', 'off')


def _clean_playlist(raw, strict=False):
    if isinstance(raw, str):
        raw = [x for x in re.split(r'[\s,]+', raw) if x]
    out = []
    for x in (raw if isinstance(raw, list) else []):
        u = str(x).strip()
        if not u:
            continue
        if len(u) > 400 or not (u.startswith('https://') or u.startswith('/')):
            if strict:
                raise ValueError('Kila link ya muziki ianze na https:// au /music/ (mfano /music/wimbo.mp3).')
            continue
        if u not in out:
            out.append(u)
    return out[:20]


def _clean_decor(raw):
    if isinstance(raw, str):
        raw = raw.replace(',', ' ').split()
    out = []
    for x in (raw if isinstance(raw, list) else []):
        x = str(x).strip()[:12]
        if x and x not in out:
            out.append(x)
    return out[:8]


def _clean_fx(raw):
    raw = raw if isinstance(raw, dict) else {}
    out = {k: bool(raw.get(k, True)) for k in EVENT_FX_KEYS}
    out['music'] = bool(raw.get('music', False))
    out['card'] = raw.get('card') if raw.get('card') in EVENT_CARD_MODES else 'mini'
    return out


def _clean_gift(raw):
    raw = raw if isinstance(raw, dict) else {}
    t = raw.get('type')
    if t not in EVENT_GIFTS:
        raise ValueError('Aina ya zawadi si sahihi.')
    if t in ('free', 'none'):
        return {'type': t, 'value': 0}
    try:
        v = int(raw.get('value'))
    except (TypeError, ValueError):
        raise ValueError('Weka namba sahihi ya zawadi.')
    if t == 'discount' and not 1 <= v <= 90:
        raise ValueError('Punguzo liwe 1% hadi 90%.')
    if t == 'bonus' and not 1 <= v <= 1000:
        raise ValueError('Coin za ziada ziwe 1 hadi 1,000.')
    return {'type': t, 'value': v}


def _event_patch(d):
    """Inakagua kinachotumwa na admin na kurudisha sehemu salama tu."""
    p = {}
    if 'mode' in d:
        if d['mode'] not in EVENT_MODES:
            raise ValueError('Hali ya tukio si sahihi.')
        p['mode'] = d['mode']
    if 'name' in d:
        name = clean_text(d['name'], 40)
        if not name:
            raise ValueError('Jina la tukio linahitajika.')
        p['name'] = name
    if 'emoji' in d:
        p['emoji'] = clean_text(d['emoji'], 8) or '🎉'
    if 'message' in d:
        p['message'] = clean_text(d['message'], 200)
    if 'startDate' in d or 'endDate' in d:
        a, b = str(d.get('startDate') or '').strip(), str(d.get('endDate') or '').strip()
        if a or b:
            if not (a and b):
                raise ValueError('Weka tarehe ya kuanza na ya kuisha.')
            if _eat_ms(*_parse_ymd(b)) < _eat_ms(*_parse_ymd(a)):
                raise ValueError('Tarehe ya kuisha isitangulie ya kuanza.')
        p['startDate'], p['endDate'] = a, b      # tupu = rudi kwenye tarehe za kawaida
    if 'gift' in d:
        p['gift'] = _clean_gift(d['gift'])
    if 'notify' in d:
        p['notify'] = bool(d['notify'])
    if 'fx' in d:
        p['fx'] = _clean_fx(d['fx'])
    if 'playlist' in d:
        p['playlist'] = _clean_playlist(d['playlist'], strict=True)
    if 'shuffle' in d:
        p['shuffle'] = bool(d['shuffle'])
    if 'volume' in d:
        try:
            p['volume'] = max(0, min(100, int(d.get('volume'))))
        except (TypeError, ValueError):
            raise ValueError('Sauti iwe namba kati ya 0 na 100.')
    if 'musicUrl' in d:
        u = str(d.get('musicUrl') or '').strip()
        if u and not (u.startswith('https://') or u.startswith('/')) or len(u) > 400:
            raise ValueError('Link ya muziki ianze na https:// (au /).')
        p['musicUrl'] = u
    if 'decor' in d:
        p['decor'] = _clean_decor(d['decor'])
    if 'teaserDays' in d:
        try:
            td = int(d['teaserDays'])
        except (TypeError, ValueError):
            raise ValueError('Siku za mapambo ya mapema ziwe namba (0 hadi 30).')
        if not 0 <= td <= 30:
            raise ValueError('Siku za mapambo ya mapema ziwe 0 hadi 30.')
        p['teaserDays'] = td
    if 'audience' in d:
        if d['audience'] not in EVENT_AUDIENCES:
            raise ValueError('Anayestahili si sahihi.')
        p['audience'] = d['audience']
    return p


def events_all(st=None, now=None):
    """Matukio yote (ya kawaida + ya admin) yakiwa na tarehe na hali ya sasa."""
    st = get_settings() if st is None else st
    now = now_ms() if now is None else now
    cfg = st.get('events') if isinstance(st.get('events'), dict) else {}
    overrides = cfg.get('overrides') if isinstance(cfg.get('overrides'), dict) else {}
    custom = cfg.get('custom') if isinstance(cfg.get('custom'), list) else []
    items = []
    for base in DEFAULT_EVENTS:
        ev = dict(base, custom=False, startDate='', endDate='')
        ov = overrides.get(base['id'])
        if isinstance(ov, dict):
            ev.update({k: v for k, v in ov.items() if k in _EVENT_FIELDS})
        ev['hasOverride'] = isinstance(ov, dict) and bool(ov)
        items.append(ev)
    for c in custom:
        if isinstance(c, dict) and c.get('id') and c.get('name'):
            items.append(dict({'theme': 'custom', 'emoji': '🎉', 'message': '', 'mode': 'auto', 'rule': None,
                               'gift': {'type': 'none', 'value': 0}, 'audience': 'all', 'teaserDays': 2,
                               'startDate': '', 'endDate': ''}, **c, custom=True, hasOverride=False))
    off_env = str(get_setting('CHRISTMAS_OFF', '')).strip().lower() in ('1', 'true', 'yes', 'on')
    for ev in items:
        if ev['id'] == 'christmas' and off_env:      # kizima cha dharura cha zamani kinaendelea kufanya kazi
            ev['mode'] = 'off'
        if ev.get('mode') not in EVENT_MODES:
            ev['mode'] = 'off'
        if not isinstance(ev.get('gift'), dict) or ev['gift'].get('type') not in EVENT_GIFTS:
            ev['gift'] = {'type': 'none', 'value': 0}
        if ev.get('audience') not in EVENT_AUDIENCES:
            ev['audience'] = 'all'
        ev['notify'] = bool(ev.get('notify', True))
        ev['fx'] = _clean_fx(ev.get('fx'))
        ev['decor'] = _clean_decor(ev.get('decor'))
        ev['playlist'] = _clean_playlist(ev.get('playlist'))
        ev['shuffle'] = bool(ev.get('shuffle', False))
        try:
            ev['volume'] = max(0, min(100, int(ev.get('volume', 70))))
        except (TypeError, ValueError):
            ev['volume'] = 70
        _mu = str(ev.get('musicUrl') or '').strip()
        ev['musicUrl'] = _mu if (_mu.startswith('https://') or _mu.startswith('/')) and len(_mu) <= 400 else ''
        ev['startMs'], ev['endMs'] = _event_window(ev, now)
        try:
            td = int(ev.get('teaserDays', 2))
        except (TypeError, ValueError):
            td = 2
        ev['teaserDays'] = max(0, min(30, td))
        ev['teaserMs'] = ev['teaserDays'] * _EV_DAY    # mapambo ya "linakuja" huanza siku hizi kabla
        ev['state'] = _event_state(ev, now)
    return items


def _event_rank(ev):
    g_ = ev['gift']
    return _GIFT_TIER[g_['type']] * 100000 + int(g_.get('value') or 0)


def live_events(st=None, now=None):
    """Matukio yanayowaka sasa, la zawadi kubwa zaidi likiwa la kwanza."""
    evs = [e for e in events_all(st, now) if e['state'] == 'live']
    return sorted(evs, key=lambda e: (-_event_rank(e), e['endMs'] or 0))


_PAID_CACHE = {}


def user_ever_paid(uid):
    # Aliyewahi kulipa anabaki hivyo: "ndiyo" inakumbukwa kabisa, "hapana" dakika 2 tu.
    c = _PAID_CACHE.get(uid)
    if c and (c[1] or now_ms() - c[0] < 120000):
        return c[1]
    try:
        v = bool(sb_select('payments', {'select': 'id', 'user_id': f'eq.{uid}', 'status': 'eq.completed', 'limit': '1'}))
    except Exception as ex:
        print(f'[Events] {ex}', flush=True)
        return False
    if len(_PAID_CACHE) > 5000:
        _PAID_CACHE.clear()
    _PAID_CACHE[uid] = (now_ms(), v)
    return v


def user_paid_today(uid, now=None):
    now = now_ms() if now is None else now
    day_start = (now + EAT_OFFSET_MS) // _EV_DAY * _EV_DAY - EAT_OFFSET_MS
    try:
        return bool(sb_select('payments', {'select': 'id', 'user_id': f'eq.{uid}', 'status': 'eq.completed',
                                           'amount_tzs': 'gt.0', 'created_at': f'gte.{day_start}', 'limit': '1'}))
    except Exception as ex:
        print(f'[Events] {ex}', flush=True)
        return False


def event_user_eligible(ev, uid):
    """Server ndiyo inaamua nani anastahili. Asiyeingia hastahili kamwe."""
    if uid is None:
        return False
    if ev['audience'] == 'all':
        return True
    if ev['audience'] == 'today':
        return user_paid_today(uid)
    return user_ever_paid(uid)


def event_gift_for(uid, st=None, kinds=('free', 'discount', 'bonus')):
    """Tukio bora lenye zawadi ambalo mtumiaji huyu anastahili sasa, au None."""
    for ev in live_events(st):
        if ev['gift']['type'] in kinds and event_user_eligible(ev, uid):
            return ev
    return None


def event_cost(cost, gift):
    """Bei ya huduma baada ya zawadi ya tukio (BURE au punguzo)."""
    if gift['type'] == 'free':
        return 0
    if gift['type'] == 'discount':
        return min(cost, max(1, int(round(cost * (100 - int(gift['value'])) / 100))))
    return cost


def event_bonus_offer(uid, st=None):
    """Zawadi ya 'coin za ziada' inaingia kwenye mfumo uliopo wa offers, hivyo malipo hayabadiliki."""
    ev = event_gift_for(uid, st, kinds=('bonus',))
    if not ev:
        return None
    now = now_ms()
    end = ev['endMs'] if ev['endMs'] > now else now + _EV_DAY
    return {'id': 'ev_' + ev['id'], 'type': 'bonus', 'title': f"{ev['name']} {ev['emoji']}: coin za ziada",
            'description': ev['message'], 'percent': 0, 'bonus': int(ev['gift']['value']), 'packageId': None,
            'active': True, 'startsAt': 0, 'endsAt': end, 'liveEnd': end}


# ---- Christmas ya zamani: inabaki kufanya kazi (app ya sasa bado inaita /api/christmas) ----
def _christmas_event(st=None):
    return next((e for e in events_all(st) if e['id'] == 'christmas'), None)


def christmas_window():
    ev = _christmas_event()
    now = now_ms()
    if not ev or ev['mode'] == 'off':
        return {'enabled': False, 'start': ev['startMs'] if ev else 0, 'end': ev['endMs'] if ev else 0}
    s_, e_ = ev['startMs'], ev['endMs']
    if ev['mode'] == 'on':
        s_, e_ = min(s_ or now, now), max(e_, now + 3600000)
    return {'enabled': True, 'start': s_, 'end': e_}


def christmas_is_live():
    ev = _christmas_event()
    return bool(ev) and ev['state'] == 'live'


_MAINT_CACHE = {'t': 0.0, 'v': {'on': False, 'message': '', 'eta': 0}}
MAINT_OPEN_PATHS = {'/api/maintenance', '/api/auth/login', '/api/auth/logout',
                    '/api/payments/dalipay/webhook', '/api/payments/dalipay/callback'}


def _maint_from(m):
    m = m if isinstance(m, dict) else {}
    return {'on': bool(m.get('all')), 'message': str(m.get('message') or '')[:200], 'eta': int(m.get('eta') or 0)}


def maintenance_global(force=False):
    """Maintenance ya app nzima. Inakumbukwa sekunde 5 ili isiongeze ombi la database kwa kila API call."""
    import time as _t
    if not force and _t.time() - _MAINT_CACHE['t'] < 5:
        return _MAINT_CACHE['v']
    try:
        rows = sb_select('app_settings', {'select': 'key,value', 'key': 'eq.maintenance', 'limit': '1'})
        _MAINT_CACHE['v'] = _maint_from(rows[0]['value'] if rows else {})
    except Exception as e:
        print(f'[Maintenance] {e}', flush=True)  # database ikikatika, tunabaki na hali ya awali
    _MAINT_CACHE['t'] = _t.time()
    return _MAINT_CACHE['v']


def maintenance_all_reply(mt):
    return jsonify({'ok': False, 'error': mt['message'] or 'Tunaboresha KarataPro. Tutarudi hivi punde.',
                    'maintenance': True, 'all': True, 'eta': mt['eta']}), 503


def _request_is_admin():
    auth = request.headers.get('Authorization', '')
    token = auth[7:].strip() if auth.startswith('Bearer ') else (request.cookies.get(SESSION_COOKIE_NAME, '') or '')
    v = verify_token_full(token) if token else None
    if not v:
        return False
    if now_ms() - _ADMIN_AUTH.get(v[0], 0) < ADMIN_AUTH_TTL_MS:
        return True
    try:
        rows = sb_select('users', {'select': 'id,email,phone', 'id': f'eq.{v[0]}', 'limit': '1'})
    except Exception:
        return False
    return bool(rows) and bool(is_admin_row(rows[0]))


@app.before_request
def maintenance_gate():
    """Maintenance ya app nzima: watumiaji wa kawaida wanazuiwa, admin anaendelea."""
    if not request.path.startswith('/api/') or request.path in MAINT_OPEN_PATHS or request.method == 'OPTIONS':
        return None
    mt = maintenance_global()
    if mt['on'] and not _request_is_admin():
        return maintenance_all_reply(mt)
    return None


@app.route('/api/maintenance', methods=['GET'])
def api_maintenance():
    st = get_settings()
    resp = jsonify(dict(maintenance_state(st), **{'all': maintenance_global()['on'], 'message': _maint_from(st.get('maintenance'))['message'], 'eta': _maint_from(st.get('maintenance'))['eta']}))
    # Jibu ni la kila mtu (si la mtu mmoja): CDN ya Vercel iliweke sekunde 10 ili function isiitwe kila ombi
    resp.headers['Cache-Control'] = 'public, max-age=0, s-maxage=60'
    return resp


@app.route('/api/christmas', methods=['GET'])
def api_christmas():
    """Hali ya zawadi ya Christmas (inabaki kwa app ya zamani). 'eligible' inafuata anayestahili aliyewekwa na admin."""
    w = christmas_window()
    uid = None
    try:
        uid = optional_user_id()
    except Exception:
        uid = None
    ev = _christmas_event()
    elig = bool(w['enabled'] and ev and uid is not None and event_user_eligible(ev, uid))
    resp = jsonify({'enabled': w['enabled'], 'start': w['start'], 'end': w['end'], 'now': now_ms(),
                    'loggedIn': uid is not None, 'eligible': elig})
    resp.headers['Cache-Control'] = 'no-store'
    return resp


def _public_event(ev):
    return {'id': ev['id'], 'name': ev['name'], 'emoji': ev['emoji'], 'theme': ev['theme'], 'message': ev['message'],
            'state': ev['state'], 'startMs': ev['startMs'], 'endMs': ev['endMs'], 'gift': ev['gift'],
            'audience': ev['audience'], 'teaserDays': ev['teaserDays'], 'fx': ev['fx'], 'decor': ev['decor'], 'musicUrl': ev['musicUrl'], 'volume': ev['volume'], 'playlist': ev['playlist'] or ([ev['musicUrl']] if ev['musicUrl'] else []), 'shuffle': ev['shuffle']}


@app.route('/api/events', methods=['GET'])
def api_events():
    """Hali ya matukio kwa app: tukio linalowaka (mandhari), zawadi ya mtumiaji huyu, na tukio linalokuja."""
    try:
        st, now = get_settings(), now_ms()
        try:
            uid = optional_user_id()
        except Exception:
            uid = None
        evs = events_all(st, now)
        live = sorted([e for e in evs if e['state'] == 'live'], key=lambda e: (-_event_rank(e), e['endMs'] or 0))
        theme_ev = live[0] if live else None
        mine = event_gift_for(uid, st) if uid is not None and live else None
        upcoming = sorted([e for e in evs if e['mode'] == 'auto' and e['startMs'] > now], key=lambda e: e['startMs'])
        teasing = sorted([e for e in evs if e['state'] == 'upcoming'], key=lambda e: e['startMs'])   # mapambo kabla ya tukio
        # Matukio mengine (yanayowaka au yanayokuja karibu) kwa slaidi za Home, bila mzigo wa ziada kwa database
        _main = mine or theme_ev
        if not _main and upcoming and upcoming[0]['startMs'] - now <= max(10 * _EV_DAY, int(upcoming[0].get('teaserDays') or 0) * _EV_DAY):
            _main = upcoming[0]
        _memo = {}

        def _elig(e):
            if uid is None or e['gift']['type'] == 'none':
                return False
            if e['audience'] not in _memo:
                _memo[e['audience']] = event_user_eligible(e, uid)
            return _memo[e['audience']]
        _cand = [e for e in evs if e['id'] != (_main['id'] if _main else None) and (
            e['state'] == 'live' or (e.get('mode') == 'auto' and e['startMs'] > now
                                     and e['startMs'] - now <= max(10 * _EV_DAY, int(e.get('teaserDays') or 0) * _EV_DAY)))]
        _cand.sort(key=lambda e: (e['state'] != 'live', e['startMs'] or 0))
        others = [{'id': e['id'], 'name': e['name'], 'emoji': e['emoji'], 'theme': e['theme'], 'message': e['message'],
                   'state': e['state'], 'startMs': e['startMs'], 'endMs': e['endMs'], 'gift': e['gift'],
                   'audience': e['audience'], 'fx': e['fx'], 'eligible': _elig(e)} for e in _cand[:5]]
        costs = generation_costs(st)
        if mine and mine['gift']['type'] in ('free', 'discount'):
            costs = {k: event_cost(v, mine['gift']) for k, v in costs.items()}
        resp = jsonify({
            'now': now, 'loggedIn': uid is not None,
            'active': _public_event(theme_ev) if theme_ev else None,
            'myGift': dict(_public_event(mine), eligible=True) if mine else None,
            'next': _public_event(upcoming[0]) if upcoming else None,
            'teaser': _public_event(teasing[0]) if (teasing and not theme_ev) else None,
            'nextEligible': bool(upcoming and uid is not None and upcoming[0]['gift']['type'] != 'none' and event_user_eligible(upcoming[0], uid)),
            'myCosts': costs,
            'others': others,
        })
    except Exception as e:
        print(f'[Events] {e}', flush=True)
        resp = jsonify({'now': now_ms(), 'loggedIn': False, 'active': None, 'myGift': None, 'next': None, 'teaser': None, 'nextEligible': False, 'myCosts': None})
    resp.headers['Cache-Control'] = 'no-store'
    return resp


def _admin_event_view(ev):
    out = {k: ev[k] for k in ('id', 'name', 'emoji', 'theme', 'mode', 'message', 'gift', 'audience', 'state', 'custom', 'hasOverride', 'teaserDays', 'notify', 'fx', 'decor', 'musicUrl', 'volume', 'playlist', 'shuffle')}
    out['startMs'], out['endMs'] = ev['startMs'], ev['endMs']
    out['startDate'] = _eat_date(ev['startMs']) if ev['startMs'] else ''
    out['endDate'] = _eat_date(ev['endMs'] - 1) if ev['endMs'] else ''
    out['needsDates'] = ev['mode'] == 'auto' and not ev['endMs']     # mfano Eid: admin aweke tarehe
    return out


@app.route('/api/admin/events', methods=['GET', 'POST', 'PUT', 'DELETE'])
@require_auth
@require_admin
def admin_events():
    try:
        st = get_settings()
        cfg = st.get('events') if isinstance(st.get('events'), dict) else {}
        overrides = dict(cfg.get('overrides')) if isinstance(cfg.get('overrides'), dict) else {}
        custom = list(cfg.get('custom')) if isinstance(cfg.get('custom'), list) else []
        if request.method == 'GET':
            return jsonify({'events': [_admin_event_view(e) for e in events_all(st)], 'serverNow': now_ms(),
                            'push': {'ready': push_ready(), 'cron': bool(get_setting('CRON_SECRET'))},
                            'gifts': list(EVENT_GIFTS), 'audiences': list(EVENT_AUDIENCES), 'modes': list(EVENT_MODES)})
        d = get_json_dict()
        eid = str(d.get('id') or '')
        if request.method == 'POST':           # tukio jipya la admin
            if len(custom) >= 30:
                return jsonify({'error': 'Matukio ya admin yamefika kikomo (30).'}), 400
            patch = _event_patch(dict({'mode': 'auto', 'gift': {'type': 'none'}, 'audience': 'all'}, **d))
            if not patch.get('name') or not patch.get('startDate'):
                return jsonify({'error': 'Weka jina na tarehe za tukio.'}), 400
            custom.insert(0, dict(patch, id='c_' + secrets.token_hex(4), theme='custom'))
        elif request.method == 'PUT':
            patch = _event_patch(d)
            idx = next((i for i, c in enumerate(custom) if c.get('id') == eid), None)
            if idx is not None:
                custom[idx] = dict(custom[idx], **patch)
            elif eid in _EVENT_DEFAULT_IDS:
                overrides[eid] = dict(overrides.get(eid) or {}, **patch)
            else:
                return jsonify({'error': 'Tukio halipo.'}), 404
        else:                                   # DELETE: la admin linafutwa; la kawaida linarudishwa kwenye mipangilio ya awali
            idx = next((i for i, c in enumerate(custom) if c.get('id') == eid), None)
            if idx is not None:
                custom.pop(idx)
            elif eid in _EVENT_DEFAULT_IDS:
                overrides.pop(eid, None)
            else:
                return jsonify({'error': 'Tukio halipo.'}), 404
        save_setting('events', {'overrides': overrides, 'custom': custom})
        fresh = dict(st, events={'overrides': overrides, 'custom': custom})
        return jsonify({'ok': True, 'events': [_admin_event_view(e) for e in events_all(fresh)]})
    except ValueError as e:
        return jsonify({'error': str(e) or 'Taarifa si sahihi.'}), 400
    except (RuntimeError, requests.RequestException) as e:
        return service_unavailable(e)


@app.route('/api/admin/maintenance', methods=['PUT'])
@require_auth
@require_admin
def admin_maintenance():
    data = get_json_dict()
    try:
        cur = get_settings(fresh=True).get('maintenance')
        cur = dict(cur) if isinstance(cur, dict) else {}
        if 'all' in data:  # maintenance ya app nzima
            if not isinstance(data['all'], bool):
                return jsonify({'error': 'Thamani si sahihi.'}), 400
            try:
                eta = max(0, int(data.get('eta') or 0))
            except (TypeError, ValueError):
                eta = 0
            cur.update({'all': data['all'], 'message': clean_text(data.get('message', ''), 200), 'eta': eta})
        else:
            service, on = data.get('service'), data.get('on')
            if service not in MAINTENANCE_SERVICES or not isinstance(on, bool):
                return jsonify({'error': 'Thamani si sahihi.'}), 400
            cur[service] = on
        save_setting('maintenance', cur)
        maintenance_global(True)
        return jsonify({'ok': True, 'maintenance': dict(maintenance_state({'maintenance': cur}), **{'all': bool(cur.get('all'))})})
    except (RuntimeError, requests.RequestException) as e:
        return service_unavailable(e)


@app.route('/api/admin/costs', methods=['GET', 'PUT'])
@require_auth
@require_admin
def admin_costs():
    try:
        if request.method == 'GET':
            return jsonify({'costs': base_costs(get_settings(fresh=True))})
        data = get_json_dict()
        costs = {k: int(data.get(k, GENERATION_COSTS.get(k, GENERATION_COIN_COST))) for k in MAINTENANCE_SERVICES}
        if not all(1 <= v <= 1000 for v in costs.values()):
            return jsonify({'error': 'Coins ziwe 1 hadi 1,000.'}), 400
        save_setting('costs', costs)
        return jsonify({'ok': True, 'costs': costs})
    except (ValueError, TypeError):
        return jsonify({'error': 'Weka namba sahihi kwa kila huduma.'}), 400
    except RuntimeError as e:
        return service_unavailable(e)


def base_packages(st):
    stored = st.get('packages')
    return stored if isinstance(stored, list) and stored else list(PACKAGES.values())


OFFER_TYPES = ('bonus', 'special', 'discount', 'newbie', 'happy', 'service', 'comeback', 'gift')
DAY_MS = 86400000


def offers_list(st):
    out = list(st.get('offers')) if isinstance(st.get('offers'), list) else []
    old = st.get('offer')
    if isinstance(old, dict) and old.get('endsAt'):   # offer ya mfumo wa zamani
        out.append(dict(old, id='legacy', type='discount', percent=old.get('discountPercent'), startsAt=0, active=True))
    return out


def offer_end(o):
    """Muda ambao offer inaisha kama inaendelea sasa; 0 kama haiendelei."""
    now = now_ms()
    if not o.get('active', True) or not int(o.get('startsAt') or 0) <= now < int(o.get('endsAt') or 0):
        return 0
    if o.get('type') != 'happy':
        return int(o['endsAt'])
    local = now + 3 * 3600000                          # saa za Afrika Mashariki
    weekday, ms = (local // DAY_MS + 3) % 7, local % DAY_MS   # 0 = Jumatatu
    if weekday not in o.get('days', []) or not o['fromHour'] * 3600000 <= ms < o['toHour'] * 3600000:
        return 0
    return min(int(o['endsAt']), now + o['toHour'] * 3600000 - ms)


def _buyer_key(r):
    """Mnunuzi aliyefutwa (user_id = NULL) bado anahesabiwa kama mnunuzi mmoja mmoja."""
    return r.get('user_id') or ('deleted', r.get('deleted_user_id'))


def offer_rows():
    return sb_select_all('payments', {'select': 'package_id,user_id,deleted_user_id,amount_tzs,status,created_at', 'package_id': 'like.*@*'})


def _eligible_offers_core(st, user_id=None):
    live = [dict(o, liveEnd=offer_end(o)) for o in offers_list(st)]
    live = [o for o in live if o['liveEnd']]
    if not live:
        return []
    try:
        rows = offer_rows()
        paid = sb_select('payments', {'select': 'created_at', 'user_id': f'eq.{user_id}', 'status': 'eq.completed',
                                      'amount_tzs': 'gt.0', 'order': 'created_at.desc', 'limit': '1'}) if user_id else []
    except Exception as e:
        print(f'[Offers] {e}', flush=True)
        return []
    out, recent = [], now_ms() - 15 * 60000
    for o in live:
        if o.get('userId') and int(o['userId']) != int(user_id or 0):
            continue
        used = [r for r in rows if r['package_id'].endswith('@' + o['id'])
                and (r['status'] == 'completed' or (r['status'] == 'pending' and r['created_at'] > recent))]
        if o.get('maxBuyers') and len({_buyer_key(r) for r in used}) >= o['maxBuyers']:
            continue
        if user_id and o.get('perUser') and sum(r['user_id'] == user_id for r in used) >= o['perUser']:
            continue
        if o['type'] == 'newbie' and (not user_id or paid):
            continue
        if o['type'] == 'comeback' and (not paid or paid[0]['created_at'] > now_ms() - o['idleDays'] * DAY_MS):
            continue
        out.append(o)
    return out


def eligible_offers(st, user_id=None):
    out = _eligible_offers_core(st, user_id)
    try:
        ev_offer = event_bonus_offer(user_id, st)
        if ev_offer:
            out = out + [ev_offer]
    except Exception as e:
        print(f'[Events] {e}', flush=True)
    return out


def generation_costs(st):
    costs = base_costs(st)
    for o in offers_list(st):
        if o.get('type') == 'service' and offer_end(o):
            costs[o['docType']] = min(costs[o['docType']], int(o['cost']))
    return costs


def public_offer(st, offers):
    if not offers:
        return None
    first = min(offers, key=lambda o: o['liveEnd'])
    return {'title': first['title'], 'description': first.get('description', ''), 'endsAt': first['liveEnd'],
            'list': [dict({k: o.get(k) for k in ('id', 'type', 'title', 'description', 'coins', 'percent', 'bonus', 'days', 'amountTzs', 'docType', 'cost', 'packageId', 'packageIds')},
                          endsAt=o['liveEnd']) for o in offers]}


def effective_packages(st, user_id=None, offers=None):
    offers = eligible_offers(st, user_id) if offers is None else offers
    out = []
    for p in base_packages(st):
        if not p.get('active', True):
            continue
        base = dict(p, originalAmountTzs=p['amountTzs'], originalCoins=p['coins'], bonusCoins=0)
        best = base
        for o in offers:   # offer moja bora kwa kila kifurushi; hazijumlishwi
            if o['type'] not in ('bonus', 'discount', 'newbie', 'happy', 'comeback') or p['id'] not in (o.get('packageIds') or ([o['packageId']] if o.get('packageId') else [p['id']])):
                continue
            q = dict(base, offerId=o['id'], offerTitle=o['title'])
            q['amountTzs'] = max(100, round(p['amountTzs'] * (100 - int(o.get('percent') or 0)) / 100))
            if p['category'] != 'unlimited':
                q['bonusCoins'] = int(o.get('bonus') or 0)
                q['coins'] = p['coins'] + q['bonusCoins']
            if max(q['coins'], 1) / q['amountTzs'] > max(best['coins'], 1) / best['amountTzs']:
                best = q
        out.append(best)
    special = []
    for o in offers:
        if o['type'] == 'special':
            unl = o.get('days', 0) > 0
            coins, days = (0, o['days']) if unl else (o['coins'], 0)
            special.append({'id': 'of_' + o['id'], 'category': 'unlimited' if unl else 'coins', 'amountTzs': o['amountTzs'],
                            'originalAmountTzs': o['amountTzs'], 'coins': coins, 'originalCoins': coins, 'bonusCoins': 0,
                            'unlimitedDays': days, 'label': o['title'], 'active': True, 'offerId': o['id'], 'offerTitle': o['title']})
    return special + out


def norm_pkg(p):
    unl = p.get('category') == 'unlimited'
    amount, coins, days = int(p.get('amountTzs')), int(p.get('coins') or 0), int(p.get('unlimitedDays') or 0)
    if not 100 <= amount <= 10000000:
        raise ValueError('Bei lazima iwe kati ya TZS 100 na 10,000,000.')
    if unl and not 1 <= days <= 365:
        raise ValueError('Siku za Unlimited ziwe 1 hadi 365.')
    if not unl and not 1 <= coins <= 100000:
        raise ValueError('Coins ziwe 1 hadi 100,000.')
    pid = sanitize_identifier(p.get('id')) or f"{'u' if unl else 'c'}_{secrets.token_hex(3)}"
    return {'id': pid, 'category': 'unlimited' if unl else 'coins', 'amountTzs': amount,
            'coins': 0 if unl else coins, 'unlimitedDays': days if unl else 0,
            'label': f'Unlimited ({days} Days)' if unl else f'{coins:,} Coins', 'active': bool(p.get('active', True))}


def _q(name):
    return re.sub(r'[^A-Za-z0-9_\-+@. ]', '', request.args.get(name, '')).strip()[:40]


# Miamala ya "Yanasubiri" na "Yameshindwa" yakifika saa 3 toka yaanzishwe huhamia Trash.
# Hakuna mabadiliko ya database: Trash ni hesabu tu (status + muda). Yanakaa humo milele hadi admin ayafute.
TRASH_AFTER_MS = 3 * 60 * 60 * 1000


def _trash_cutoff():
    return now_ms() - TRASH_AFTER_MS


def _is_trashed(p, cut=None):
    cut = _trash_cutoff() if cut is None else cut
    return p.get('status') in ('pending', 'failed') and int(p.get('created_at') or 0) < cut


PENDING_PURGE_AFTER_MS = 7 * DAY_MS     # Pending iliyo Trash inafutika kabisa baada ya siku 7 (mteja anaweza kuwa bado analipa)
_pool = ThreadPoolExecutor(max_workers=8)


def _par(*fns):
    """Endesha maombi ya database yasiyotegemeana kwa pamoja (haraka kuliko moja baada ya jingine)."""
    futs = [_pool.submit(f) for f in fns]
    return [f.result() for f in futs]


def _sql_needed(e):
    s = str(e)
    return 'Could not find the function' in s or 'does not exist' in s or 'schema cache' in s


def _admin_db_error(e, what='Imeshindwa.'):
    if _sql_needed(e):
        return jsonify({'error': 'Endesha SQL mpya ya "Admin v3" kwenye Supabase (mwisho wa supabase_schema.sql) kisha jaribu tena.'}), 503
    print(f'[Admin] {e}', flush=True)
    return jsonify({'error': what}), 500


def _purgeable(p):
    """Trash inafutwa kabisa: failed wakati wowote; pending baada ya siku 7."""
    if not _is_trashed(p):
        return False
    if p.get('status') == 'failed':
        return True
    return int(p.get('created_at') or 0) < now_ms() - PENDING_PURGE_AFTER_MS


def _wd_input(b, cur=None):
    """Husoma na kuhakiki kiasi, ada, maelezo na tarehe ya uondoaji. cur = rekodi ya zamani (wakati wa kuhariri)."""
    cur = cur or {}

    def num(key, default):
        v = b.get(key)
        v = default if v in (None, '') else v
        try:
            return int(v)
        except (TypeError, ValueError):
            return None
    amt, fee, at = num('amount', cur.get('amount_tzs', 0)), num('fee', cur.get('fee_tzs', 0)), num('at', cur.get('at') or now_ms())
    if amt is None or amt <= 0 or amt > 1_000_000_000:
        return None, 'Weka kiasi sahihi.'
    if fee is None or fee < 0 or fee > amt:
        return None, 'Ada si sahihi (haiwezi kuzidi kiasi).'
    if at is None or at < 1_577_836_800_000 or at > now_ms() + DAY_MS:
        return None, 'Tarehe si sahihi.'
    note = clean_text(b.get('note'), 120) if 'note' in b else cur.get('note', '')
    return {'amount': amt, 'fee': fee, 'at': at, 'note': note}, None


@app.route('/api/admin/withdrawals', methods=['GET', 'POST'])
@require_auth
@require_admin
def admin_withdrawals():
    """Rekodi ya pesa zilizotolewa Dalipay. Salio lililopo = mapato yote - zilizotolewa."""
    try:
        if request.method == 'POST':
            v, err = _wd_input(get_json_dict())
            if err:
                return jsonify({'error': err}), 400
            res = sb_rpc('admin_add_withdrawal', {'p_amount': v['amount'], 'p_fee': v['fee'], 'p_note': v['note'],
                                                  'p_at': v['at'], 'p_now_ms': now_ms()})
            if not isinstance(res, dict) or not res.get('ok'):
                return jsonify({'error': (res or {}).get('error', 'Imeshindwa.')}), 400
            return jsonify({'ok': True, 'id': res.get('id')})
        rows = sb_select_all('withdrawals', {'select': 'id,amount_tzs,fee_tzs,note,created_at,withdrawn_at', 'order': 'id.desc'})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e)
    items = [{'id': int(r['id']), 'amount_tzs': int(r['amount_tzs']), 'fee_tzs': int(r.get('fee_tzs') or 0), 'note': r.get('note') or '',
              'created_at': int(r['created_at']), 'at': int(r.get('withdrawn_at') or r['created_at'])} for r in rows]
    items.sort(key=lambda x: (x['at'], x['id']), reverse=True)
    return jsonify({'items': items})


@app.route('/api/admin/withdrawals/<int:wid>', methods=['PATCH', 'DELETE'])
@require_auth
@require_admin
def admin_withdrawal_item(wid):
    """PATCH = hariri kiasi/ada/tarehe/maelezo; DELETE = futa rekodi iliyoingizwa kimakosa (salio linarudi)."""
    try:
        if request.method == 'DELETE':
            sb_delete('withdrawals', {'id': f'eq.{wid}'})
            return jsonify({'ok': True})
        rows = sb_select('withdrawals', {'select': 'id,amount_tzs,fee_tzs,note,created_at,withdrawn_at', 'id': f'eq.{wid}', 'limit': '1'})
        if not rows:
            return jsonify({'error': 'Rekodi haipatikani.'}), 404
        r = rows[0]
        cur = {'amount_tzs': int(r['amount_tzs']), 'fee_tzs': int(r.get('fee_tzs') or 0), 'note': r.get('note') or '',
               'at': int(r.get('withdrawn_at') or r['created_at'])}
        v, err = _wd_input(get_json_dict(), cur)
        if err:
            return jsonify({'error': err}), 400
        res = sb_rpc('admin_update_withdrawal', {'p_id': wid, 'p_amount': v['amount'], 'p_fee': v['fee'], 'p_note': v['note'], 'p_at': v['at']})
        if not isinstance(res, dict) or not res.get('ok'):
            return jsonify({'error': (res or {}).get('error', 'Imeshindwa.')}), 400
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kuhifadhi.')
    return jsonify({'ok': True})


@app.route('/api/admin/stats', methods=['GET'])
@require_auth
@require_admin
def admin_stats():
    """Hesabu zote zinafanyika ndani ya database (ombi moja), si kupakua mistari yote."""
    now = now_ms()
    try:
        d = sb_rpc('admin_dashboard_stats', {'p_now_ms': now, 'p_trash_ms': TRASH_AFTER_MS})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e)
    daily = [int(x or 0) for x in (d.get('daily') or [])] + [0] * 60
    daily = daily[:60]
    out = {k: d.get(k, 0) for k in ('users', 'blocked', 'newToday', 'newWeek', 'unlimitedActive', 'revenue', 'withdrawn', 'fees',
                                     'completed', 'pending', 'failed', 'trash', 'documents', 'docsToday')}
    out.update({'recent': d.get('recent') or [], 'services': d.get('services') or {},
                'today': daily[0], 'week': sum(daily[:7]), 'month': sum(daily[:30]),
                'daily': daily[:14][::-1], 'series': daily[::-1], 'today_day': int((now + 3 * 3600000) // DAY_MS)})
    return jsonify(out)


@app.route('/api/admin/payments', methods=['GET'])
@require_auth
@require_admin
def admin_payments():
    q, st = _q('q'), request.args.get('status', '')
    trash = request.args.get('view', '') == 'trash'
    cut = _trash_cutoff()
    params = {'select': '*', 'order': 'created_at.desc', 'limit': '100'}
    parts = []
    if trash:
        params['status'] = 'in.(pending,failed)'
        params['created_at'] = f'lt.{cut}'
    elif st == 'completed':
        params['status'] = 'eq.completed'
        params['order'] = 'completed_at.desc.nullslast,created_at.desc'
    elif st in ('pending', 'failed'):
        params['status'] = f'eq.{st}'
        params['created_at'] = f'gte.{cut}'
    else:
        parts.append(f'or(status.eq.completed,created_at.gte.{cut})')
    if q:
        conds = [f'reference.ilike.*{q}*', f'provider_ref.ilike.*{q}*', f'phone_number.ilike.*{q}*']
        if q.startswith('0') and q[1:].isdigit():
            conds.append(f'phone_number.ilike.*255{q[1:]}*')
        parts.append('or(' + ','.join(conds) + ')')
    # Kipindi: malipo yaliyokamilika yanahesabiwa kwa tarehe ya KUKAMILIKA; mengine kwa tarehe ya kuanzishwa.
    fr = int(request.args['from']) if request.args.get('from', '').isdigit() else None
    to = int(request.args['to']) if request.args.get('to', '').isdigit() else None
    if fr is not None or to is not None:
        comp = ['status.eq.completed'] + ([f'completed_at.gte.{fr}'] if fr is not None else []) + ([f'completed_at.lt.{to}'] if to is not None else [])
        oth = ['status.neq.completed'] + ([f'created_at.gte.{fr}'] if fr is not None else []) + ([f'created_at.lt.{to}'] if to is not None else [])
        parts.append(f'or(and({",".join(comp)}),and({",".join(oth)}))')
    offset = request.args.get('offset', '')
    params['offset'] = offset if offset.isdigit() else '0'
    if parts:
        params['and'] = '(' + ','.join(parts) + ')'
    try:
        rows, sales, tcount = _par(
            lambda: sb_select('payments', params),
            lambda: sb_rpc('admin_period_sales', {'p_from': fr, 'p_to': to}),
            lambda: sb_count('payments', {'status': 'in.(pending,failed)', 'created_at': f'lt.{cut}'}))
        ids = sorted({int(x['user_id']) for x in rows if x.get('user_id')})
        users = {}
        if ids:
            for u in sb_select('users', {'select': 'id,full_name,email,phone', 'id': f'in.({",".join(map(str, ids))})'}):
                users[int(u['id'])] = u
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e)
    for x in rows:
        u = users.get(int(x['user_id'])) if x.get('user_id') else None
        if u:
            x['user'] = {'name': u.get('full_name', ''), 'email': u.get('email') or '', 'phone': u.get('phone') or ''}
        else:   # mtumiaji amefutwa: rekodi ya pesa inabaki
            x['user'] = {'name': (x.get('user_name') or 'Mtumiaji') + ' (amefutwa)', 'email': '', 'phone': '', 'deleted': True}
    return jsonify({'payments': rows, 'trashCount': tcount, 'periodTotal': int((sales or {}).get('total') or 0),
                    'periodCount': int((sales or {}).get('count') or 0)})


@app.route('/api/admin/payments/<reference>', methods=['DELETE'])
@require_auth
@require_admin
def admin_trash_delete_one(reference):
    """Futa kabisa muamala mmoja ulio Trash tu (haifuti malipo yaliyokamilika wala yaliyo ndani ya saa 3)."""
    reference = sanitize_identifier(reference)
    try:
        rows = sb_select('payments', {'select': 'reference,status,created_at', 'reference': f'eq.{reference}', 'limit': '1'})
        if not rows:
            return jsonify({'error': 'Muamala haupatikani.'}), 404
        if not _is_trashed(rows[0]):
            return jsonify({'error': 'Muamala huu haupo Trash.'}), 400
        if not _purgeable(rows[0]):
            return jsonify({'error': 'Muamala huu bado unasubiri. Unaweza kuufuta baada ya siku 7, kwa sababu mteja anaweza kuwa amelipa na malipo yakachelewa. Ukiwa na uhakika amelipa, bonyeza Thibitisha.'}), 400
        sb_delete('payments', {'reference': f'eq.{reference}'})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kufuta.')
    return jsonify({'ok': True})


@app.route('/api/admin/trash', methods=['DELETE'])
@require_auth
@require_admin
def admin_trash_empty():
    """Mwaga Trash: Yameshindwa yote + Yanasubiri yaliyozidi siku 7. Yanasubiri vya karibuni vinabaki."""
    try:
        a = sb_delete('payments', {'status': 'eq.failed', 'created_at': f'lt.{_trash_cutoff()}'})
        b = sb_delete('payments', {'status': 'eq.pending', 'created_at': f'lt.{now_ms() - PENDING_PURGE_AFTER_MS}'})
        kept = sb_count('payments', {'status': 'eq.pending', 'created_at': f'lt.{_trash_cutoff()}'})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kufuta.')
    return jsonify({'ok': True, 'deleted': len(a) + len(b), 'kept': kept})


GEN_TYPES = tuple(MAINTENANCE_SERVICES)


@app.route('/api/admin/generations', methods=['GET'])
@require_auth
@require_admin
def admin_generations():
    """Orodha ya hati zilizotengenezwa: aina, nani aliyetengeneza, muda na coin. Hati yenyewe haihifadhiwi wala kuonyeshwa."""
    q, tp = _q('q'), request.args.get('type', '')
    params = {'select': '*', 'order': 'created_at.desc', 'limit': '150'}
    if tp in GEN_TYPES:
        params['doc_type'] = f'eq.{tp}'
    try:
        if q:
            # tafuta kwa jina/simu/barua pepe ya mtengenezaji au kwa maelezo ya hati
            uconds = [f'full_name.ilike.*{q}*', f'email.ilike.*{q}*', f'phone.ilike.*{q}*']
            if q.startswith('0') and q[1:].isdigit():
                uconds.append(f'phone.ilike.*255{q[1:]}*')
            uids = [int(u['id']) for u in sb_select('users', {'select': 'id', 'or': '(' + ','.join(uconds) + ')', 'limit': '200'})]
            gconds = [f'doc_label.ilike.*{q}*', f'user_name.ilike.*{q}*']
            if uids:
                gconds.append(f'user_id.in.({",".join(map(str, uids))})')
            params['or'] = '(' + ','.join(gconds) + ')'
        rows, raw = _par(lambda: sb_select('generations', params), lambda: sb_rpc('admin_gen_counts', {}))
        ids = sorted({int(x['user_id']) for x in rows if x.get('user_id')})
        users = {}
        if ids:
            for u in sb_select('users', {'select': 'id,full_name,email,phone,is_blocked', 'id': f'in.({",".join(map(str, ids))})'}):
                users[int(u['id'])] = u
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e)
    counts = {t: int((raw or {}).get(t) or 0) for t in GEN_TYPES}
    for x in rows:
        u = users.get(int(x['user_id'])) if x.get('user_id') else None
        if u:
            x['user'] = {'id': u.get('id'), 'name': u.get('full_name', ''), 'email': u.get('email') or '',
                         'phone': u.get('phone') or '', 'blocked': bool(u.get('is_blocked'))}
        else:
            x['user'] = {'id': None, 'name': (x.get('user_name') or 'Mtumiaji') + ' (amefutwa)', 'email': '', 'phone': '', 'blocked': False}
    return jsonify({'generations': rows, 'counts': counts, 'total': sum(counts.values())})


@app.route('/api/admin/payments/<reference>/settle', methods=['POST'])
@require_auth
@require_admin
def admin_settle(reference):
    reference = sanitize_identifier(reference)
    try:
        res = sb_rpc('settle_dalipay_payment', {'p_reference': reference, 'p_provider_ref': '', 'p_now_ms': now_ms()})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e)
    if not isinstance(res, dict) or not res.get('ok'):
        code = int((res or {}).get('status_code') or 400)
        return jsonify({'error': (res or {}).get('error', 'Imeshindwa.')}), (code if code in (400, 404, 409) else 400)
    return jsonify({'ok': True})


@app.route('/api/admin/users', methods=['GET'])
@require_auth
@require_admin
def admin_users():
    q = _q('q')
    params = {'select': 'id,full_name,email,phone,coins,unlimited_until,is_blocked,created_at', 'order': 'created_at.desc', 'limit': '100'}
    alt = '255' + q[1:] if q.startswith('0') and q[1:].isdigit() else ''
    if q:
        conds = [f'full_name.ilike.*{q}*', f'email.ilike.*{q}*', f'phone.ilike.*{q}*']
        if alt:
            conds.append(f'phone.ilike.*{alt}*')
        params['or'] = '(' + ','.join(conds) + ')'
    flt = request.args.get('filter', '')
    offset = int(request.args.get('offset')) if request.args.get('offset', '').isdigit() else 0
    if flt == 'unlimited':
        params['unlimited_until'] = f'gt.{now_ms()}'
    elif flt == 'blocked':
        params['is_blocked'] = 'eq.true'
    try:
        if flt == 'nobuy':   # hesabu ndani ya database, bila kupakua watumiaji na malipo yote
            rows = sb_rpc('admin_users_nobuy', {'p_q': q, 'p_alt': alt, 'p_offset': offset, 'p_limit': 100})
        else:
            rows = sb_select('users', dict(params, offset=str(offset)))
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e)
    _vids = verified_ids()
    for u in rows:
        u['isAdmin'] = is_admin_row(u)
        u['verified'] = bool(u['isAdmin'] or int(u['id']) in _vids)
        u['isUnlimited'] = int(u.get('unlimited_until') or 0) > now_ms()
    return jsonify({'users': rows})


def _pay_kind(p):
    """buy = ununuzi wa pesa, gift = zawadi, admin = marekebisho ya admin, other = mengineyo."""
    pid = str(p.get('package_id') or '')
    if pid == 'admin-adjust':
        return 'admin'
    if pid.startswith('gift@'):
        return 'gift'
    return 'buy' if int(p.get('amount_tzs') or 0) > 0 else 'other'


def _soft_select(table, params):
    """Soma jedwali la ziada bila kuvunja ukurasa mzima likikosekana au likishindwa."""
    try:
        return sb_select(table, params)
    except Exception as e:
        print(f'[Profile] {table}: {e}', flush=True)
        return []


@app.route('/api/admin/users/<int:uid>/profile', methods=['GET'])
@require_auth
@require_admin
def admin_user_profile(uid):
    """Kila kitu kuhusu mtumiaji mmoja: akaunti, miamala, hati, hesabu ya coins, shughuli, vifaa na usalama."""
    try:   # maombi yasiyotegemeana yanaendeshwa kwa pamoja
        rows, pays, gens, claims, subs = _par(
            lambda: sb_select('users', {'select': '*', 'id': f'eq.{uid}', 'limit': '1'}),
            lambda: sb_select_all('payments', {'select': 'reference,package_id,package_label,amount_tzs,coins_awarded,unlimited_days,phone_number,status,provider_ref,created_at,completed_at',
                                               'user_id': f'eq.{uid}', 'order': 'created_at.desc'}),
            lambda: sb_select_all('generations', {'select': 'id,doc_type,doc_label,coins_spent,created_at',
                                                  'user_id': f'eq.{uid}', 'order': 'created_at.desc'}),
            lambda: _soft_select('device_claims', {'select': 'device_id,cookie_token,created_at', 'user_id': f'eq.{uid}', 'order': 'created_at.desc', 'limit': '50'}),
            lambda: _soft_select('push_subscriptions', {'select': 'user_agent,created_at,updated_at', 'user_id': f'eq.{uid}', 'order': 'created_at.desc', 'limit': '20'}))
        if not rows:
            return jsonify({'error': 'Mtumiaji hapatikani.'}), 404
        u = rows[0]
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Profile] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kusoma taarifa za mtumiaji.'}), 500

    # ---- vifaa, arifa na akaunti zinazohusiana (zote ni za ziada: zikikosekana ukurasa unaendelea) ----
    my_tokens = sorted({c['cookie_token'] for c in claims if c.get('cookie_token')})
    my_devs = sorted({c['device_id'] for c in claims if c.get('device_id')})
    conds = ([f'cookie_token.in.({",".join(my_tokens)})'] if my_tokens else []) + ([f'device_id.in.({",".join(my_devs)})'] if my_devs else [])
    others = _soft_select('device_claims', {'select': 'user_id,device_id,cookie_token', 'user_id': f'neq.{uid}',
                                            'or': '(' + ','.join(conds) + ')', 'limit': '100'}) if conds else []
    rel_ids = sorted({int(o['user_id']) for o in others if o.get('user_id')})
    rel_users = {int(r['id']): r for r in _soft_select('users', {'select': 'id,full_name,phone,email,is_blocked,created_at', 'id': f'in.({",".join(map(str, rel_ids))})'})} if rel_ids else {}
    related = []
    for rid in rel_ids:
        ru = rel_users.get(rid)
        if not ru:
            continue
        via = set()
        for o in others:
            if o.get('user_id') != rid:
                continue
            if o.get('device_id') and o['device_id'] in my_devs:
                via.add('device')
            if o.get('cookie_token') and o['cookie_token'] in my_tokens:
                via.add('cookie')
        related.append({'id': rid, 'name': ru.get('full_name') or '', 'phone': ru.get('phone') or '', 'email': ru.get('email') or '',
                        'blocked': bool(ru.get('is_blocked')), 'createdAt': int(ru.get('created_at') or 0), 'via': sorted(via)})
    shared_devs = {o['device_id'] for o in others if o.get('device_id')}
    shared_toks = {o['cookie_token'] for o in others if o.get('cookie_token')}
    devices = [{'device': ('…' + c['device_id'][-6:]) if c.get('device_id') else '—', 'at': int(c.get('created_at') or 0),
                'shared': (c.get('device_id') in shared_devs) or (c.get('cookie_token') in shared_toks)} for c in claims]
    push = [{'ua': str(s.get('user_agent') or '')[:220], 'at': int(s.get('created_at') or 0), 'updated': int(s.get('updated_at') or 0)} for s in subs]

    # ---- miamala ----
    cut = _trash_cutoff()
    for p in pays:
        p['kind'] = _pay_kind(p)
        p['trashed'] = _is_trashed(p, cut)
        p['offer'] = p['kind'] == 'buy' and '@' in str(p.get('package_id') or '')
        p.pop('package_id', None)
        for k in ('amount_tzs', 'coins_awarded', 'unlimited_days', 'created_at', 'completed_at'):
            p[k] = int(p.get(k) or 0)
    done = [p for p in pays if p['status'] == 'completed']
    buys = [p for p in done if p['kind'] == 'buy']
    gifts = [p for p in done if p['kind'] == 'gift']
    adj = [p for p in done if p['kind'] == 'admin']
    for x in gens:
        x['coins_spent'] = int(x.get('coins_spent') or 0)
        x['created_at'] = int(x.get('created_at') or 0)

    # ---- hesabu ya coins: zilizoingia - zilizotumika = salio linalotarajiwa ----
    credited = sum(p['coins_awarded'] for p in done)
    used = sum(x['coins_spent'] for x in gens)
    balance = int(u.get('coins') or 0)
    coins = {'bought': sum(p['coins_awarded'] for p in buys), 'gifts': sum(p['coins_awarded'] for p in gifts),
             'adminAdded': sum(p['coins_awarded'] for p in adj if p['coins_awarded'] > 0),
             'adminRemoved': -sum(p['coins_awarded'] for p in adj if p['coins_awarded'] < 0),
             'credited': credited, 'used': used, 'expected': max(0, credited - used), 'balance': balance}
    coins['diff'] = balance - coins['expected']

    # ---- muhtasari, shughuli kwa siku/saa, huduma na vifurushi ----
    EAT = 3 * 3600000
    today = (now_ms() + EAT) // DAY_MS
    daily_docs, daily_tzs, hours = [0] * 30, [0] * 30, [0] * 24
    active_days = set()

    def bucket(ts, kind, tzs=0):
        if not ts:
            return
        local = ts + EAT
        active_days.add(local // DAY_MS)
        hours[(local % DAY_MS) // 3600000] += 1
        age = today - local // DAY_MS
        if 0 <= age < 30:
            if kind == 'doc':
                daily_docs[29 - age] += 1
            else:
                daily_tzs[29 - age] += tzs
    for x in gens:
        bucket(x['created_at'], 'doc')
    for p in buys:
        bucket(p['created_at'], 'pay', p['amount_tzs'])
    by_type = {}
    for x in gens:
        d = by_type.setdefault(x['doc_type'], {'count': 0, 'coins': 0, 'free': 0})
        d['count'] += 1
        d['coins'] += x['coins_spent']
        d['free'] += 0 if x['coins_spent'] else 1
    by_pkg = {}
    for p in buys:
        d = by_pkg.setdefault(p['package_label'] or '—', {'label': p['package_label'] or '—', 'count': 0, 'tzs': 0})
        d['count'] += 1
        d['tzs'] += p['amount_tzs']
    spent_tzs = sum(p['amount_tzs'] for p in buys)
    last_pay = max((p['created_at'] for p in buys), default=0)
    last_doc = max((x['created_at'] for x in gens), default=0)
    first_doc = min((x['created_at'] for x in gens), default=0)
    first_pay = min((p['created_at'] for p in buys), default=0)
    last_seen = int(u.get('last_seen_at') or 0)
    last_login = int(u.get('last_login_at') or 0)
    summary = {
        'spentTzs': spent_tzs, 'buyCount': len(buys), 'avgBuyTzs': round(spent_tzs / len(buys)) if buys else 0,
        'maxBuyTzs': max((p['amount_tzs'] for p in buys), default=0), 'unlimitedDaysBought': sum(p['unlimited_days'] for p in done),
        'pending': sum(1 for p in pays if p['status'] == 'pending' and not p['trashed']),
        'failed': sum(1 for p in pays if p['status'] == 'failed'),   # zote, hata zilizohamia Trash
        'trashed': sum(1 for p in pays if p['trashed']), 'offerBuys': sum(1 for p in buys if p['offer']),
        'docs': len(gens), 'docsFree': sum(1 for x in gens if not x['coins_spent']),
        'firstPay': first_pay, 'lastPay': last_pay, 'firstDoc': first_doc, 'lastDoc': last_doc,
        'activeDays': len(active_days), 'lastActivity': max(last_seen, last_login, last_pay, last_doc),
        'byType': by_type, 'topPackages': sorted(by_pkg.values(), key=lambda d: (-d['tzs'], -d['count']))[:5],
        'dailyDocs': daily_docs, 'dailyTzs': daily_tzs, 'hours': hours,
    }
    user = {'id': int(u['id']), 'fullName': u.get('full_name') or '', 'email': u.get('email') or '', 'phone': u.get('phone') or '',
            'coins': balance, 'unlimitedUntil': int(u.get('unlimited_until') or 0), 'isUnlimited': int(u.get('unlimited_until') or 0) > now_ms(),
            'isBlocked': bool(u.get('is_blocked')), 'isAdmin': is_admin_row(u), 'verified': bool(is_admin_row(u) or int(u['id']) in verified_ids()), 'createdAt': int(u.get('created_at') or 0),
            'freeBonusGranted': bool(u.get('free_bonus_granted')), 'mustChangePassword': bool(u.get('must_change_password')),
            'resetFails': int(u.get('reset_fails') or 0), 'resetLockedUntil': int(u.get('reset_locked_until') or 0),
            'hasSession': bool(u.get('session_id')), 'lastLoginAt': last_login, 'lastSeenAt': last_seen,
            'loginCount': int(u.get('login_count') or 0), 'adminNote': u.get('admin_note') or '',
            'trackingReady': 'last_seen_at' in u, 'noteReady': 'admin_note' in u}
    return jsonify({'user': user, 'summary': summary, 'coins': coins, 'payments': pays[:1000], 'documents': gens[:1000],
                    'devices': devices, 'push': push, 'related': related,
                    'truncated': len(pays) > 1000 or len(gens) > 1000, 'generatedAt': now_ms()})


@app.route('/api/admin/users/<int:uid>/verify', methods=['POST'])
@require_auth
@require_admin
def admin_user_verify(uid):
    on = bool((request.get_json(silent=True) or {}).get('verified'))
    ids = verified_ids()
    if on:
        ids.add(uid)
    else:
        ids.discard(uid)
    try:
        save_setting('verified_users', json.dumps(sorted(ids)))
        _load_env_store(force=True)
    except (RuntimeError, requests.HTTPError) as e:
        return service_unavailable(e)
    return jsonify({'ok': True, 'verified': on})


@app.route('/api/admin/users/<int:uid>/note', methods=['POST'])
@require_auth
@require_admin
def admin_user_note(uid):
    """Maelezo ya faragha ya admin kuhusu mtumiaji (mteja haoni)."""
    note = clean_text(get_json_dict().get('note'), 600)
    try:
        rows = sb_update('users', {'id': f'eq.{uid}'}, {'admin_note': note})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError:
        return jsonify({'error': 'Safu ya maelezo haipo bado. Endesha migration mpya ya supabase_schema.sql kwenye Supabase SQL Editor.'}), 400
    if not rows:
        return jsonify({'error': 'Mtumiaji hapatikani.'}), 404
    return jsonify({'ok': True, 'note': note})


@app.route('/api/admin/users/<int:uid>/logout', methods=['POST'])
@require_auth
@require_admin
def admin_force_logout(uid):
    """Mtoe mtumiaji kwenye vifaa vyote (token zake zote zinakufa); anaweza kuingia tena kwa nenosiri lake."""
    row, err = _target(uid)
    if err:
        return err
    sb_update('users', {'id': f'eq.{uid}'}, {'session_id': new_session_id()})
    return jsonify({'ok': True})


def _target(uid):
    rows = sb_select('users', {'select': 'id,email,coins', 'id': f'eq.{uid}', 'limit': '1'})
    if not rows:
        return None, (jsonify({'error': 'Mtumiaji hapatikani.'}), 404)
    if is_admin_row(rows[0]) or uid == g.user_id:
        return None, (jsonify({'error': 'Huwezi kufanya hivi kwa akaunti ya admin.'}), 400)
    return rows[0], None


@app.route('/api/admin/users/<int:uid>/block', methods=['POST'])
@require_auth
@require_admin
def admin_block(uid):
    row, err = _target(uid)
    if err:
        return err
    sb_update('users', {'id': f'eq.{uid}'}, {'is_blocked': bool(get_json_dict().get('blocked'))})
    return jsonify({'ok': True})


@app.route('/api/admin/users/<int:uid>/password', methods=['POST'])
@require_auth
@require_admin
def admin_set_password(uid):
    """Admin gives a customer who forgot their password a new initial password.
    Empty newPassword = generate one. The customer is asked to change it after login."""
    row, err = _target(uid)
    if err:
        return err
    pw = str(get_json_dict().get('newPassword') or '').strip() or generate_initial_password()
    perr = _validate_new_password(pw)
    if perr:
        return jsonify({'error': perr}), 400
    sb_update('users', {'id': f'eq.{uid}'}, {
        'password_hash': hash_password(pw),
        'must_change_password': True,
        'session_id': new_session_id(),   # signs the customer out everywhere
    })
    return jsonify({'ok': True, 'password': pw})


@app.route('/api/admin/users/<int:uid>', methods=['DELETE'])
@require_auth
@require_admin
def admin_delete_user(uid):
    """Futa akaunti. Malipo na hati zake zinabaki (user_id -> NULL) ili mapato na salio visibadilike."""
    try:
        row, err = _target(uid)
        if err:
            return err
        sb_delete('users', {'id': f'eq.{uid}'})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kufuta akaunti.')
    return jsonify({'ok': True})


@app.route('/api/admin/users/<int:uid>/coins', methods=['POST'])
@require_auth
@require_admin
def admin_coins(uid):
    body = get_json_dict()
    try:
        row, err = _target(uid)
        if err:
            return err
        try:
            delta = int(body.get('delta'))
        except (TypeError, ValueError):
            return jsonify({'error': 'Weka namba sahihi.'}), 400
        if not -100000 <= delta <= 100000:
            return jsonify({'error': 'Kiasi ni kikubwa mno.'}), 400
        reason = clean_text(body.get('reason'), 80) or 'Marekebisho ya admin'
        ts = now_ms()
        # salio na rekodi vinaandikwa pamoja ndani ya database (atomic): hakuna coins zinazopotea mteja akitumia wakati huo huo
        res = sb_rpc('admin_adjust_coins', {'p_user_id': uid, 'p_delta': delta, 'p_reason': reason, 'p_admin_id': g.user_id,
                                            'p_now_ms': ts, 'p_ref': f'ADJ-{ts}-{secrets.token_hex(3)}'})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kubadilisha coins.')
    if not isinstance(res, dict) or not res.get('ok'):
        return jsonify({'error': (res or {}).get('error', 'Imeshindwa.')}), int((res or {}).get('status_code') or 400)
    return jsonify({'ok': True, 'coins': int(res.get('coins') or 0)})


@app.route('/api/admin/packages', methods=['GET', 'PUT', 'DELETE'])
@require_auth
@require_admin
def admin_packages():
    try:
        if request.method == 'GET':
            return jsonify({'packages': base_packages(get_settings(fresh=True))})
        if request.method == 'DELETE':
            save_setting('packages', [])
            return jsonify({'ok': True})
        raw = get_json_dict().get('packages')
        if not isinstance(raw, list) or not raw or len(raw) > 30:
            return jsonify({'error': 'Weka vifurushi 1 hadi 30.'}), 400
        pk = [norm_pkg(x) for x in raw]
        if len({x['id'] for x in pk}) != len(pk):
            return jsonify({'error': 'Vifurushi vina ID zinazojirudia.'}), 400
        save_setting('packages', pk)
        return jsonify({'ok': True, 'packages': pk})
    except (ValueError, TypeError) as e:
        return jsonify({'error': str(e) or 'Taarifa si sahihi.'}), 400
    except RuntimeError as e:
        return service_unavailable(e)


def build_offer(d):
    kind = d.get('type')
    if kind not in OFFER_TYPES:
        raise ValueError('Chagua aina ya offer.')

    def num(key, low, high, label):
        v = int(d.get(key) or 0)
        if not low <= v <= high:
            raise ValueError(f'{label}: weka {low} hadi {high}.')
        return v

    o = {'id': secrets.token_hex(4), 'type': kind, 'active': True, 'title': clean_text(d.get('title'), 60),
         'description': clean_text(d.get('description'), 300), 'startsAt': int(d.get('startsAt') or now_ms()),
         'endsAt': int(d.get('endsAt') or 0), 'perUser': num('perUser', 0, 100, 'Mara kwa mtu'),
         'maxBuyers': num('maxBuyers', 0, 5000, 'Wanunuzi wa kwanza'),
         'userId': 0 if kind == 'service' else num('userId', 0, 2**53, 'ID ya mtumiaji'), 'packageId': sanitize_identifier(d.get('packageId')) or '',
         'packageIds': [x for x in (sanitize_identifier(i) for i in (d.get('packageIds') if isinstance(d.get('packageIds'), list) else [])[:20]) if x]}
    if not o['title'] or o['endsAt'] <= max(now_ms(), o['startsAt']):
        raise ValueError('Jaza kichwa na muda sahihi wa kuisha.')
    if kind in ('discount', 'happy'):
        o['percent'] = num('percent', 1, 90, 'Punguzo %')
    if kind in ('newbie', 'comeback'):
        o['percent'], o['bonus'] = num('percent', 0, 90, 'Punguzo %'), num('bonus', 0, 10000, 'Coin za bonus')
        if not o['percent'] and not o['bonus']:
            raise ValueError('Weka punguzo au bonus.')
    if kind == 'bonus':
        o['bonus'] = num('bonus', 1, 10000, 'Coin za bonus')
    if kind == 'comeback':
        o['idleDays'] = num('idleDays', 1, 365, 'Siku bila kununua')
    if kind == 'gift':
        o['coins'], o['perUser'] = num('coins', 1, 1000, 'Coin za zawadi'), 1
    if kind == 'special':
        o['coins'], o['days'] = num('coins', 0, 100000, 'Coins'), num('days', 0, 365, 'Siku za Unlimited')
        o['amountTzs'] = num('amountTzs', 100, 10000000, 'Bei')
        if bool(o['coins']) == bool(o['days']):
            raise ValueError('Jaza coins AU siku za Unlimited, si vyote.')
    if kind == 'service':
        if d.get('docType') not in MAINTENANCE_SERVICES:
            raise ValueError('Chagua huduma.')
        o['docType'], o['cost'] = d['docType'], num('cost', 1, 1000, 'Coins mpya')
    if kind == 'happy':
        o['days'] = [int(x) for x in d.get('days') or [] if 0 <= int(x) <= 6]
        o['fromHour'], o['toHour'] = num('fromHour', 0, 23, 'Saa ya kuanza'), num('toHour', 1, 24, 'Saa ya kuisha')
        if not o['days'] or o['fromHour'] >= o['toHour']:
            raise ValueError('Chagua siku na saa sahihi.')
    return o


@app.route('/api/admin/offer', methods=['GET', 'POST', 'PATCH', 'DELETE'])
@require_auth
@require_admin
def admin_offer():
    try:
        st = get_settings()
        items = offers_list(st)
        if request.method == 'GET':
            rows = offer_rows()
            for o in items:
                done = [r for r in rows if r['package_id'].endswith('@' + o['id']) and r['status'] == 'completed']
                o['buyers'], o['revenue'] = len({_buyer_key(r) for r in done}), sum(r['amount_tzs'] for r in done)
                o['live'] = bool(offer_end(o))
            return jsonify({'offers': items, 'packages': base_packages(st), 'serverNow': now_ms()})
        d = get_json_dict()
        if request.method == 'POST':
            new = build_offer(d)
            if d.get('id'):   # kuhariri: id ileile ili wanunuzi na mapato yabaki
                i = next((n for n, o in enumerate(items) if o['id'] == d['id']), None)
                if i is None:
                    return jsonify({'error': 'Offer haipo.'}), 404
                items[i] = dict(new, id=items[i]['id'], active=items[i].get('active', True))
            else:
                items.insert(0, new)
        else:
            target = next((o for o in items if o['id'] == d.get('id')), None)
            if not target:
                return jsonify({'error': 'Offer haipo.'}), 404
            if request.method == 'DELETE':
                items.remove(target)
            elif d.get('action') == 'extend':
                target['endsAt'] = max(int(target['endsAt']), now_ms()) + DAY_MS
            else:
                target['active'] = not target.get('active', True)
        save_setting('offers', items[:40])
        save_setting('offer', {})
        return jsonify({'ok': True})
    except (ValueError, TypeError) as e:
        return jsonify({'error': str(e) or 'Taarifa si sahihi.'}), 400
    except RuntimeError as e:
        return service_unavailable(e)


@app.route('/api/offers/claim', methods=['POST'])
@require_auth
def claim_gift():
    if rate_limited(f'gift:user:{g.user_id}', 5, 60):
        return too_many_requests()
    oid = get_json_dict().get('id')
    try:
        # reference ni ya kipekee kwa (offer, mtumiaji), hivyo zawadi haiwezi kuchukuliwa mara mbili
        reference = f'GIFT-{oid}-{g.user_id}'
        o = next((x for x in eligible_offers(get_settings(fresh=True), g.user_id) if x['id'] == oid and x['type'] == 'gift'), None)
        if not o:
            return jsonify({'error': 'Zawadi hii haipatikani au umeshaichukua.'}), 400
        try:
            sb_insert('payments', {'reference': reference, 'user_id': g.user_id, 'package_id': f'gift@{oid}',
                                   'package_label': o['title'], 'amount_tzs': 0, 'coins_awarded': o['coins'],
                                   'unlimited_days': 0, 'phone_number': '', 'status': 'pending', 'created_at': now_ms()})
        except requests.HTTPError:
            # rekodi ipo tayari (jaribio lililopita lilikwama kabla ya kuongeza coins): endelea kuikamilisha badala ya kukwama milele
            ex = sb_select('payments', {'select': 'status,user_id', 'reference': f'eq.{reference}', 'limit': '1'})
            if not ex or ex[0].get('user_id') != g.user_id:
                raise
            if ex[0].get('status') == 'completed':
                return jsonify({'error': 'Zawadi hii haipatikani au umeshaichukua.'}), 400
        res = sb_rpc('settle_dalipay_payment', {'p_reference': reference, 'p_provider_ref': 'gift', 'p_now_ms': now_ms()})
        if not isinstance(res, dict) or not res.get('ok'):
            return jsonify({'error': 'Imeshindwa kuchukua zawadi. Jaribu tena.'}), 400
        return jsonify({'ok': True, 'coins': o['coins']})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Gift] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kuchukua zawadi. Jaribu tena.'}), 500


# ===================== Matangazo (Ads) ya Home =====================
# Admin anaweka: picha, video (link), maandishi, button + link. Yanahifadhiwa kwenye app_settings:
#   key 'ads'         -> {'items': [ ... ]}   (metadata ndogo)
#   key 'adimg_<id>'  -> {'data': 'data:image/...;base64,...'}   (picha iliyopakiwa, imebanwa na browser)
AD_BG_KEYS = {'ocean', 'emerald', 'sunset', 'berry', 'night', 'gold'}
AD_TYPES = {'text', 'image'}
AD_MAX_ITEMS = 12
AD_IMG_RE = re.compile(r'^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$')
AD_LOCAL_IMG_RE = re.compile(r'^/media/ad/([a-z0-9]{4,24})(\?v=\d{1,16})?$')
AD_ID_RE = re.compile(r'^[a-z0-9]{4,24}$')


def _safe_link(raw, max_len=600):
    u = str(raw or '').strip()
    if not u or len(u) > max_len or any(ord(c) < 32 for c in u):
        return ''
    low = u.lower()
    if low.startswith(('https://', 'http://', 'tel:', 'mailto:')):
        return u
    if u.startswith('/') and not u.startswith('//'):
        return u
    return ''


def _legacy_ad(a):
    """Matangazo ya zamani ya video: geuza kuwa picha (kama ina picha) au maandishi; yasiyo na kitu yanaachwa."""
    if not isinstance(a, dict):
        return None
    a = dict(a)
    a.pop('video', None)
    if a.get('type') == 'video':
        a['type'] = 'image' if a.get('image') else 'text'
    if a.get('type') == 'text' and not (a.get('title') or a.get('text')):
        return None
    return a


def _get_ads_raw():
    try:
        rows = sb_select('app_settings', {'select': 'value', 'key': 'eq.ads', 'limit': '1'})
        v = rows[0]['value'] if rows else {}
        items = v.get('items') if isinstance(v, dict) else None
        if not isinstance(items, list):
            return []
        return [x for x in (_legacy_ad(i) for i in items) if x]
    except Exception as e:
        print(f'[Ads] {e}', flush=True)
        return []


def _clean_ad(raw):
    """Safisha tangazo moja. Inarudisha (ad, new_image_data_url_or_None)."""
    if not isinstance(raw, dict):
        raise ValueError('Tangazo si sahihi.')
    aid = str(raw.get('id') or '').strip().lower()
    if not AD_ID_RE.match(aid):
        aid = secrets.token_hex(4)
    typ = raw.get('type') if raw.get('type') in AD_TYPES else 'text'
    title = clean_text(raw.get('title'), 80)
    text = ''.join(c for c in str(raw.get('text') or '') if c.isprintable() or c == '\n').strip()[:300]
    button = clean_text(raw.get('button'), 24)
    link = _safe_link(raw.get('link'))
    bg = raw.get('bg') if raw.get('bg') in AD_BG_KEYS else 'ocean'
    image = str(raw.get('image') or '').strip()
    new_img = None
    if image.startswith('data:'):
        m = AD_IMG_RE.match(image)
        if not m or len(image) > 700 * 1024:
            raise ValueError('Picha haikubaliki (tumia JPG/PNG/WEBP, ndogo ya kutosha).')
        try:
            raw_bytes = base64.b64decode(m.group(2), validate=True)
        except Exception:
            raise ValueError('Picha imeharibika.')
        magic_ok = raw_bytes[:3] == b'\xff\xd8\xff' or raw_bytes[:8] == b'\x89PNG\r\n\x1a\n' or (raw_bytes[:4] == b'RIFF' and raw_bytes[8:12] == b'WEBP')
        if not magic_ok:
            raise ValueError('Faili hilo si picha halisi.')
        new_img = image
        image = f'/media/ad/{aid}?v={now_ms()}'
    elif AD_LOCAL_IMG_RE.match(image):
        pass
    else:
        image = _safe_link(image, 800)
        if image.startswith(('tel:', 'mailto:')):
            image = ''
    # Matangazo ni picha na maandishi tu: aina inatokana na kuwepo kwa picha
    typ = 'image' if image else 'text'
    if typ == 'text' and not (title or text):
        raise ValueError('Tangazo linahitaji picha, kichwa au maelezo.')
    ad = {'id': aid, 'type': typ, 'title': title, 'text': text, 'button': button, 'link': link,
          'image': image, 'bg': bg, 'active': bool(raw.get('active', True))}
    return ad, new_img


@app.route('/api/ads', methods=['GET'])
def api_ads():
    items = [a for a in _get_ads_raw() if isinstance(a, dict) and a.get('active', True)]
    return jsonify({'ads': items[:AD_MAX_ITEMS]})


@app.route('/api/admin/ads', methods=['GET', 'PUT', 'DELETE'])
@require_auth
@require_admin
def admin_ads():
    try:
        if request.method == 'GET':
            return jsonify({'ads': _get_ads_raw()})
        if request.method == 'DELETE':
            old = _get_ads_raw()
            save_setting('ads', {'items': []})
            for a in old:
                try:
                    sb_delete('app_settings', {'key': f"eq.adimg_{a.get('id')}"})
                except Exception:
                    pass
            return jsonify({'ok': True})
        d = get_json_dict()
        incoming = d.get('ads')
        if not isinstance(incoming, list) or len(incoming) > AD_MAX_ITEMS:
            return jsonify({'error': f'Matangazo yasizidi {AD_MAX_ITEMS}.'}), 400
        old_ids = {str(a.get('id')) for a in _get_ads_raw() if isinstance(a, dict)}
        cleaned, uploads, seen = [], [], set()
        for i, raw in enumerate(incoming, 1):
            try:
                ad, new_img = _clean_ad(raw)
            except ValueError as e:
                return jsonify({'error': f'Tangazo #{i}: {e}'}), 400
            if ad['id'] in seen:
                ad['id'] = secrets.token_hex(4)
            seen.add(ad['id'])
            cleaned.append(ad)
            if new_img:
                uploads.append((ad['id'], new_img))
        for aid, data_url in uploads:
            save_setting(f'adimg_{aid}', {'data': data_url})
        save_setting('ads', {'items': cleaned})
        for gone in old_ids - seen:
            try:
                sb_delete('app_settings', {'key': f'eq.adimg_{gone}'})
            except Exception:
                pass
        return jsonify({'ok': True, 'ads': cleaned})
    except (ValueError, TypeError):
        return jsonify({'error': 'Taarifa si sahihi.'}), 400
    except RuntimeError as e:
        return service_unavailable(e)


@app.route('/media/ad/<aid>', methods=['GET'])
def ad_media(aid):
    if not AD_ID_RE.match(aid or ''):
        abort(404)
    try:
        rows = sb_select('app_settings', {'select': 'value', 'key': f'eq.adimg_{aid}', 'limit': '1'})
    except Exception as e:
        print(f'[AdMedia] {e}', flush=True)
        abort(404)
    data_url = (rows[0].get('value') or {}).get('data') if rows else ''
    m = AD_IMG_RE.match(data_url or '')
    if not m:
        abort(404)
    resp = Response(base64.b64decode(m.group(2)), mimetype=f'image/{m.group(1)}')
    resp.headers['Cache-Control'] = 'public, max-age=31536000, immutable'
    return resp


def _mask_secret(v):
    v = str(v or '')
    if not v:
        return ''
    return ('•' * 8 + v[-4:]) if len(v) > 8 else '•' * len(v)


def _env_admin_view():
    store = _load_env_store(force=True)
    groups = []
    for gid, title, items in ENV_GROUPS:
        rows = []
        for name, label, secret, ph in items:
            sv = store.get(name, '')
            ev = os.environ.get(name, '').strip()
            val = sv or ev
            rows.append({
                'name': name, 'label': label, 'secret': secret, 'placeholder': ph,
                'set': bool(val), 'source': 'admin' if sv else ('env' if ev else 'none'),
                'preview': _mask_secret(val) if secret else val[:200],
            })
        groups.append({'id': gid, 'title': title, 'items': rows})
    locked = [{'name': n, 'label': lb,
               'set': bool(os.environ.get(n, '').strip()
                           or (n == 'SUPABASE_SERVICE_ROLE_KEY' and os.environ.get('SUPABASE_SECRET_KEY', '').strip()))}
              for n, lb in ENV_VERCEL_ONLY]
    return {'groups': groups, 'locked': locked}


def _validate_env_value(name, v, current_email):
    if len(v) > 2000 or any(ord(c) < 32 for c in v):
        return 'Thamani si sahihi.'
    if name in ('DALIPAY_BASE_URL', 'DALIPAY_API_URL', 'NIDA_PHOTO_API_URL') and not v.startswith(('http://', 'https://')):
        return f'{name} ianze na https://'
    if name == 'VAPID_SUBJECT' and not v.startswith(('mailto:', 'https://')) and '@' not in v:
        return 'VAPID_SUBJECT ianze na mailto: au https://'
    if name == 'FRAME_ANCESTORS' and any(c in v for c in ';,'):
        return 'FRAME_ANCESTORS isiwe na ; au , (tenganisha kwa nafasi).'
    if name == 'CRON_SECRET' and (len(v) < 16 or not v.isascii() or ' ' in v):
        return 'CRON_SECRET iwe herufi 16 au zaidi, bila nafasi.'
    if name == 'VERBOSE_ERRORS' and v not in ('0', '1'):
        return 'VERBOSE_ERRORS iwe 0 au 1.'
    if name == 'ADMIN_EMAILS':
        emails = {e.strip().lower() for e in re.split(r'[,;\s]+', v.replace('"', '').replace("'", '')) if e.strip()}
        if not emails or (current_email and current_email.lower() not in emails):
            return 'ADMIN_EMAILS lazima iwe na barua pepe yako mwenyewe, la sivyo utajifungia nje.'
    return ''


@app.route('/api/admin/env/reveal', methods=['POST'])
@require_auth
@require_admin
def admin_env_reveal():
    """Thamani kamili ya env moja, kwa admin tu, pale anapobonyeza jicho au kunakili."""
    name = get_json_dict().get('name')
    if name not in ENV_EDITABLE:
        return jsonify({'error': 'Jina si sahihi.'}), 400
    if rate_limited(f'envreveal:user:{g.user_id}', 20, 60):
        return too_many_requests()
    resp = jsonify({'value': get_setting(name)})
    resp.headers['Cache-Control'] = 'no-store'
    return resp


@app.route('/api/admin/env', methods=['GET', 'PUT', 'DELETE'])
@require_auth
@require_admin
def admin_env():
    try:
        if request.method == 'GET':
            return jsonify({**_env_admin_view(), 'webhookPath': '/api/payments/dalipay/webhook'})
        if request.method == 'DELETE':
            save_setting('env', {})
            save_setting('dalipay', {})    # inarudi kutumia Environment Variables za Vercel
            _ENV_CACHE['at'] = 0.0
            return jsonify({'ok': True, **_env_admin_view()})
        d = get_json_dict()
        values = d.get('values') if isinstance(d.get('values'), dict) else {}
        clear = [n for n in (d.get('clear') or []) if n in ENV_EDITABLE] if isinstance(d.get('clear'), list) else []
        legacy, cur = _env_store_raw()
        cur = dict(cur)
        email = ''
        if 'ADMIN_EMAILS' in values:
            rows = sb_select('users', {'select': 'email', 'id': f'eq.{g.user_id}', 'limit': '1'})
            email = str((rows[0].get('email') if rows else '') or '').strip()
        for name, raw in values.items():
            if name not in ENV_EDITABLE:
                continue
            v = str(raw or '').strip()
            if not v:
                continue                    # tupu = acha ilivyo (usifute)
            err = _validate_env_value(name, v, email)
            if err:
                return jsonify({'error': err}), 400
            cur[name] = v
        legacy_by_env = {env_name: field for field, env_name in ADMIN_ENV_FIELDS}
        legacy = dict(legacy)
        legacy_changed = False
        for name in clear:
            cur.pop(name, None)
            if name in legacy_by_env and legacy.pop(legacy_by_env[name], None) is not None:
                legacy_changed = True
        # Ikiwa imewekwa upya kupitia 'env', ya zamani isiwahi kurudi baadaye
        for name in values:
            f = legacy_by_env.get(name)
            if f and name in cur and f in legacy:
                legacy.pop(f, None)
                legacy_changed = True
        save_setting('env', cur)
        if legacy_changed:
            save_setting('dalipay', legacy)
        _ENV_CACHE['at'] = 0.0
        return jsonify({'ok': True, **_env_admin_view()})
    except (ValueError, TypeError):
        return jsonify({'error': 'Taarifa si sahihi.'}), 400
    except RuntimeError as e:
        return service_unavailable(e)


# ----------------------------------------------------------------------------
# Web Push (PWA notifications) + admin broadcast
# ----------------------------------------------------------------------------
PUSH_CHUNK = 100      # subscriptions handled per request (keeps each call well inside serverless time limits)
PUSH_WORKERS = 16
PUSH_TITLE_MAX, PUSH_BODY_MAX = 60, 180
B64URL_RE = re.compile(r'^[A-Za-z0-9_\-]+$')
# Subscription endpoints are supplied by browsers; only talk to real push services (blocks SSRF).
PUSH_HOST_SUFFIXES = ('fcm.googleapis.com', 'android.googleapis.com', 'push.services.mozilla.com',
                      'push.apple.com', 'notify.windows.com')


def vapid_config():
    cfg = get_vapid_settings()
    pub = cfg['vapid_public_key']
    priv = cfg['vapid_private_key']
    subject = cfg['vapid_subject']
    if not subject:
        first = next(iter(sorted(admin_emails())), '')
        subject = first or 'admin@example.com'
    if not subject.startswith(('mailto:', 'https://')):
        subject = f'mailto:{subject}'
    return pub, priv, subject


def push_ready() -> bool:
    pub, priv, _ = vapid_config()
    return bool(webpush and pub and priv)


def push_host_allowed(endpoint: str) -> bool:
    try:
        u = urlparse(endpoint)
    except Exception:
        return False
    host = (u.hostname or '').lower()
    if u.scheme != 'https' or not host:
        return False
    extra = tuple(h.strip().lower() for h in get_setting('PUSH_ALLOWED_HOSTS').split(',') if h.strip())
    return any(host == suf or host.endswith('.' + suf) for suf in PUSH_HOST_SUFFIXES + extra)


def safe_push_url(raw) -> str:
    """Only same-site relative paths (e.g. /?view=wallet) so a notification can never open another website."""
    url = str(raw or '').strip()
    if not url.startswith('/') or url.startswith('//') or '\\' in url or len(url) > 200:
        return '/'
    if any(ord(ch) < 32 for ch in url):
        return '/'
    return url


def sb_count(table: str, params: dict) -> int:
    url, key = get_supabase_config()
    headers = sb_headers(key, 'count=exact')
    headers['Range-Unit'] = 'items'
    headers['Range'] = '0-0'
    resp = _http.get(f'{url}/rest/v1/{table}', headers=headers, params={**params, 'select': 'id'}, timeout=15)
    if resp.status_code not in (200, 206):
        raise requests.HTTPError(f'Supabase count {table} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)
    try:
        return int(resp.headers.get('Content-Range', '').split('/')[-1])
    except ValueError:
        return 0


def sb_upsert(table: str, payload: dict, conflict: str):
    url, key = get_supabase_config()
    resp = _http.post(f'{url}/rest/v1/{table}', params={'on_conflict': conflict},
                         headers=sb_headers(key, 'resolution=merge-duplicates,return=minimal'), json=payload, timeout=15)
    if not resp.ok:
        raise requests.HTTPError(f'Supabase upsert {table} failed ({resp.status_code}): {_extract_sb_error(resp)}', response=resp)


def optional_user_id():
    auth = request.headers.get('Authorization', '')
    token = auth[7:].strip() if auth.startswith('Bearer ') else (request.cookies.get(SESSION_COOKIE_NAME, '') or '')
    return verify_token(token) if token else None


@app.route('/api/push/key', methods=['GET'])
def api_push_key():
    pub, priv, _ = vapid_config()
    ready = push_ready()
    return jsonify({'configured': ready, 'publicKey': pub if ready else ''})


@app.route('/api/push/subscribe', methods=['POST'])
def api_push_subscribe():
    if rate_limited(f'push_sub:{client_ip()}', 40, 3600):
        return too_many_requests()
    d = get_json_dict()
    endpoint = str(d.get('endpoint') or '').strip()
    keys = d.get('keys') if isinstance(d.get('keys'), dict) else {}
    p256dh, auth = str(keys.get('p256dh') or '').strip(), str(keys.get('auth') or '').strip()
    if (not endpoint or len(endpoint) > 1500 or not push_host_allowed(endpoint)
            or not (60 <= len(p256dh) <= 128 and B64URL_RE.match(p256dh))
            or not (16 <= len(auth) <= 40 and B64URL_RE.match(auth))):
        return jsonify({'error': 'Taarifa za arifa si sahihi.'}), 400
    try:
        uid = optional_user_id()
        if uid is not None and not sb_select('users', {'select': 'id', 'id': f'eq.{uid}', 'limit': '1'}):
            uid = None
        row = {
            'endpoint': endpoint, 'p256dh': p256dh, 'auth': auth,
            'user_agent': clean_text(request.headers.get('User-Agent', ''), 200), 'updated_at': now_ms(),
        }
        if uid is not None:  # a guest re-sync must not unlink a device that already belongs to a user
            row['user_id'] = uid
        sb_upsert('push_subscriptions', row, 'endpoint')
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Push Subscribe Error] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kuwasha arifa. Jaribu tena.'}), 500
    return jsonify({'ok': True})


@app.route('/api/push/unsubscribe', methods=['POST'])
def api_push_unsubscribe():
    endpoint = str(get_json_dict().get('endpoint') or '').strip()[:1500]
    if endpoint and not rate_limited(f'push_unsub:{client_ip()}', 40, 3600):
        try:
            sb_delete('push_subscriptions', {'endpoint': f'eq.{endpoint}'})
        except Exception as e:
            print(f'[Push Unsubscribe] {e}', flush=True)
    return jsonify({'ok': True})


# ===== Streak ya kuingia kila siku (ngao, zawadi, kurudisha, kalenda, viongozi) =====
STREAK_MILESTONES = [(3, 'Mgeni mwaminifu'), (7, 'Wiki nzima'), (14, 'Mtumiaji sugu'), (30, 'Bingwa wa mwezi'), (60, 'Gwiji wa KarataPro'), (100, 'Hadithi')]
# Zawadi za kila badge. Badilisha namba hapa; weka 'coins': 0 (au ondoa) kuzima coin za zawadi.
STREAK_REWARDS = {3: {'freeze': 1}, 7: {'freeze': 1, 'coins': 1}, 14: {'coins': 2}, 30: {'freeze': 1, 'coins': 5},
                  60: {'coins': 10}, 100: {'freeze': 2, 'coins': 20}}
STREAK_MAX_FREEZES = 2      # ngao nyingi zaidi mtu anazoweza kuwa nazo
STREAK_REPAIR_COST = 2      # coin za kurudisha streak iliyokatika
STREAK_REPAIR_MIN = 3       # streak lazima iwe angalau siku ngapi ili irudishwe
STREAK_COLS = 'streak_count,streak_best,streak_last,streak_badges,streak_freezes,streak_log,streak_lost,streak_lost_on'


def _eat_day(offset_days=0):
    """Tarehe ya Afrika Mashariki (UTC+3), YYYY-MM-DD."""
    import datetime as _dt
    t = _dt.datetime.utcfromtimestamp(now_ms() / 1000 + 10800) + _dt.timedelta(days=offset_days)
    return t.strftime('%Y-%m-%d')


def _day_add(day, n):
    import datetime as _dt
    return (_dt.date.fromisoformat(day) + _dt.timedelta(days=n)).isoformat()


def _day_gap(a, b):
    import datetime as _dt
    return (_dt.date.fromisoformat(b) - _dt.date.fromisoformat(a)).days


def _streak_state(r):
    return {
        'count': int(r.get('streak_count') or 0), 'best': int(r.get('streak_best') or 0), 'last': r.get('streak_last') or '',
        'badges': {int(x) for x in str(r.get('streak_badges') or '').split(',') if x.strip().isdigit()},
        'freezes': int(r.get('streak_freezes') or 0), 'log': [x for x in str(r.get('streak_log') or '').split(',') if x],
        'lost': int(r.get('streak_lost') or 0), 'lost_on': r.get('streak_lost_on') or '',
    }


def _streak_save(uid, st):
    log = sorted(set(st['log']), key=lambda x: x[:10])[-62:]
    st['log'] = log
    sb_update('users', {'id': f'eq.{uid}'}, {
        'streak_count': st['count'], 'streak_best': st['best'], 'streak_last': st['last'],
        'streak_badges': ','.join(str(x) for x in sorted(st['badges'])), 'streak_freezes': st['freezes'],
        'streak_log': ','.join(log), 'streak_lost': st['lost'], 'streak_lost_on': st['lost_on']})


def _streak_view(st, today, **extra):
    count = st['count']
    nxt = next(((d, n) for d, n in STREAK_MILESTONES if d > count), None)
    prv = max([d for d, _ in STREAK_MILESTONES if d <= count] or [0])
    can_fix = st['lost'] >= STREAK_REPAIR_MIN and st['lost_on'] == today and count == 1 and st['last'] == today
    v = {
        'enabled': True, 'count': count, 'best': st['best'], 'last': st['last'], 'today': today,
        'freezes': st['freezes'], 'maxFreezes': STREAK_MAX_FREEZES, 'log': st['log'][-62:],
        'next': {'days': nxt[0], 'name': nxt[1], 'left': nxt[0] - count, 'from': prv, 'reward': STREAK_REWARDS.get(nxt[0], {})} if nxt else None,
        'badges': [{'days': d, 'name': n, 'earned': d in st['badges'], 'reward': STREAK_REWARDS.get(d, {})} for d, n in STREAK_MILESTONES],
        'repair': {'lost': st['lost'], 'cost': STREAK_REPAIR_COST} if can_fix else None,
        'new': False, 'frozen': 0, 'broke': 0, 'newBadge': None, 'reward': None,
    }
    v.update(extra)
    return v


def _streak_coins(uid, delta, reason, ref):
    """Inatumia admin_adjust_coins iliyopo (atomic, na rekodi kwenye Miamala). Inarudisha salio jipya au None."""
    res = sb_rpc('admin_adjust_coins', {'p_user_id': uid, 'p_delta': delta, 'p_reason': reason, 'p_admin_id': 0,
                                        'p_now_ms': now_ms(), 'p_ref': ref})
    if isinstance(res, dict) and res.get('ok'):
        return int(res.get('coins') or 0)
    return None


@app.route('/api/streak/checkin', methods=['POST'])
@require_auth
def api_streak_checkin():
    """Mara moja kila siku mtu anapoingia: ongeza streak, tumia ngao au vunja, toa zawadi, rudisha hali yote."""
    if getattr(g, 'is_admin', False):
        return jsonify({'enabled': False})
    uid = g.user_id
    try:
        rows = sb_select('users', {'select': STREAK_COLS, 'id': f'eq.{uid}', 'limit': '1'})
        if not rows:
            return jsonify({'enabled': False})
        st = _streak_state(rows[0])
        today = _eat_day()
        if st['last'] == today:
            return jsonify(_streak_view(st, today))
        prev, frozen, broke = st['count'], 0, 0
        if not st['last']:
            st['count'] = 1
        else:
            gap = _day_gap(st['last'], today)
            if gap <= 1:
                st['count'] += 1
            elif gap - 1 <= st['freezes']:        # ngao zinalinda siku zilizokosekana
                frozen = gap - 1
                st['freezes'] -= frozen
                st['log'] += [_day_add(st['last'], k) + 'f' for k in range(1, frozen + 1)]
                st['count'] += 1
            else:                                  # streak imekatika
                broke = prev
                st['lost'], st['lost_on'], st['count'] = prev, today, 1
        st['last'] = today
        st['log'].append(today)
        st['best'] = max(st['best'], st['count'])
        new_badge = None
        for d, n in STREAK_MILESTONES:
            if st['count'] >= d and d not in st['badges']:
                st['badges'].add(d)
                new_badge = (d, n)
        reward = None
        if new_badge:
            rw = STREAK_REWARDS.get(new_badge[0], {})
            add_f = min(int(rw.get('freeze') or 0), max(0, STREAK_MAX_FREEZES - st['freezes']))
            st['freezes'] += add_f
            reward = {'freeze': add_f, 'coins': int(rw.get('coins') or 0)}
        _streak_save(uid, st)
        extra = {'new': True, 'frozen': frozen, 'broke': broke if broke >= 2 else 0,
                 'newBadge': {'days': new_badge[0], 'name': new_badge[1]} if new_badge else None, 'reward': reward}
        if reward and reward['coins'] > 0:
            try:
                bal = _streak_coins(uid, reward['coins'], f'Zawadi ya streak (siku {new_badge[0]})', f'STRK-{uid}-{new_badge[0]}-{today}')
                if bal is not None:
                    extra['coins'] = bal
            except Exception as ex:
                print(f'[Streak coins] {ex}', flush=True)
                reward['coins'] = 0
        return jsonify(_streak_view(st, today, **extra))
    except Exception as ex:   # safu hazijaongezwa kwenye database bado: kipengele kinabaki kimezimwa, hakuna kinachoharibika
        print(f'[Streak] {ex}', flush=True)
        return jsonify({'enabled': False})


@app.route('/api/streak/repair', methods=['POST'])
@require_auth
def api_streak_repair():
    """Kurudisha streak iliyokatika leo kwa coin chache."""
    if getattr(g, 'is_admin', False):
        return jsonify({'error': 'Haipatikani.'}), 400
    uid = g.user_id
    try:
        rows = sb_select('users', {'select': STREAK_COLS + ',coins', 'id': f'eq.{uid}', 'limit': '1'})
        if not rows:
            return jsonify({'error': 'Akaunti haipatikani.'}), 404
        st, today = _streak_state(rows[0]), _eat_day()
        coins = int(rows[0].get('coins') or 0)
        if not (st['lost'] >= STREAK_REPAIR_MIN and st['lost_on'] == today and st['count'] == 1 and st['last'] == today):
            return jsonify({'error': 'Huwezi kurudisha streak sasa.'}), 400
        if coins < STREAK_REPAIR_COST:
            return jsonify({'error': f'Unahitaji coin {STREAK_REPAIR_COST}, una coin {coins}.', 'needCoins': True}), 402
        bal = _streak_coins(uid, -STREAK_REPAIR_COST, f'Kurudisha streak ya siku {st["lost"]}', f'STRK-FIX-{uid}-{today}')
        if bal is None:
            return jsonify({'error': 'Imeshindwa kutoa coin. Jaribu tena.'}), 400
        lost = st['lost']
        st['count'] = lost + 1
        st['best'] = max(st['best'], st['count'])
        st['lost'], st['lost_on'] = 0, ''
        for d, _n in STREAK_MILESTONES:
            if st['count'] >= d:
                st['badges'].add(d)
        _streak_save(uid, st)
        return jsonify(_streak_view(st, today, repaired=True, coins=bal))
    except requests.HTTPError as ex:
        if getattr(getattr(ex, 'response', None), 'status_code', None) == 409:
            return jsonify({'error': 'Umeshairudisha leo.'}), 409
        print(f'[Streak repair] {ex}', flush=True)
        return jsonify({'error': 'Imeshindwa. Jaribu tena.'}), 400
    except Exception as ex:
        print(f'[Streak repair] {ex}', flush=True)
        return jsonify({'error': 'Imeshindwa. Jaribu tena.'}), 400


# ===== Mafanikio (badge za malipo, hati na maalum) =====
# tier: bronze | silver | gold | diamond | legend. metric: spent (Tsh), buys (ununuzi), docs (hati), types (huduma tofauti), age (siku)
ACH_CATALOG = [
    {'id': 'p_first', 'cat': 'malipo', 'tier': 'bronze', 'glyph': 'coin', 'name': 'Ununuzi wa kwanza', 'desc': 'Nunua coin au kifurushi mara ya kwanza.', 'metric': 'buys', 'target': 1},
    {'id': 'p_5k', 'cat': 'malipo', 'tier': 'bronze', 'glyph': 'coin', 'name': 'Mnunuzi', 'desc': 'Fikisha jumla ya malipo ya Tsh 5,000.', 'metric': 'spent', 'target': 5000},
    {'id': 'p_20k', 'cat': 'malipo', 'tier': 'silver', 'glyph': 'coin', 'name': 'Mteja thabiti', 'desc': 'Fikisha jumla ya malipo ya Tsh 20,000.', 'metric': 'spent', 'target': 20000},
    {'id': 'p_50k', 'cat': 'malipo', 'tier': 'gold', 'glyph': 'crown', 'name': 'Mteja wa Dhahabu', 'desc': 'Fikisha jumla ya malipo ya Tsh 50,000.', 'metric': 'spent', 'target': 50000},
    {'id': 'p_100k', 'cat': 'malipo', 'tier': 'diamond', 'glyph': 'gem', 'name': 'Mteja wa Almasi', 'desc': 'Fikisha jumla ya malipo ya Tsh 100,000.', 'metric': 'spent', 'target': 100000},
    {'id': 'p_250k', 'cat': 'malipo', 'tier': 'legend', 'glyph': 'gem', 'name': 'Mfalme wa KarataPro', 'desc': 'Fikisha jumla ya malipo ya Tsh 250,000.', 'metric': 'spent', 'target': 250000},
    {'id': 'd_1', 'cat': 'hati', 'tier': 'bronze', 'glyph': 'doc', 'name': 'Hati ya kwanza', 'desc': 'Tengeneza hati yako ya kwanza.', 'metric': 'docs', 'target': 1},
    {'id': 'd_10', 'cat': 'hati', 'tier': 'silver', 'glyph': 'doc', 'name': 'Mtengenezaji', 'desc': 'Tengeneza hati 10.', 'metric': 'docs', 'target': 10},
    {'id': 'd_50', 'cat': 'hati', 'tier': 'gold', 'glyph': 'doc', 'name': 'Mtaalamu', 'desc': 'Tengeneza hati 50.', 'metric': 'docs', 'target': 50},
    {'id': 'd_100', 'cat': 'hati', 'tier': 'diamond', 'glyph': 'doc', 'name': 'Bingwa wa hati', 'desc': 'Tengeneza hati 100.', 'metric': 'docs', 'target': 100},
    {'id': 'd_250', 'cat': 'hati', 'tier': 'legend', 'glyph': 'doc', 'name': 'Gwiji wa hati', 'desc': 'Tengeneza hati 250.', 'metric': 'docs', 'target': 250},
    {'id': 'x_types', 'cat': 'maalum', 'tier': 'gold', 'glyph': 'star', 'name': 'Mtaalamu wa huduma zote', 'desc': 'Tumia huduma zote 4: TIN, Business License, Sticker na NIDA.', 'metric': 'types', 'target': 4},
    {'id': 'x_age30', 'cat': 'maalum', 'tier': 'silver', 'glyph': 'cal', 'name': 'Rafiki wa KarataPro', 'desc': 'Kuwa mwanachama kwa siku 30.', 'metric': 'age', 'target': 30},
    {'id': 'x_age180', 'cat': 'maalum', 'tier': 'diamond', 'glyph': 'shield', 'name': 'Mwanachama sugu', 'desc': 'Kuwa mwanachama kwa siku 180.', 'metric': 'age', 'target': 180},
]
_ACH_CACHE = {}


def _ach_metrics(uid, created_at):
    gens = sb_select('generations', {'select': 'doc_type', 'user_id': f'eq.{uid}', 'limit': '5000'})
    pays = sb_select('payments', {'select': 'amount_tzs', 'user_id': f'eq.{uid}', 'status': 'eq.completed', 'amount_tzs': 'gt.0', 'limit': '5000'})
    kinds = {x.get('doc_type') for x in gens} & {'tin', 'bl', 'sticker', 'nida'}
    return {'spent': sum(int(x.get('amount_tzs') or 0) for x in pays), 'buys': len(pays), 'docs': len(gens), 'types': len(kinds),
            'age': max(0, int((now_ms() - int(created_at or now_ms())) / 86400000))}


@app.route('/api/achievements', methods=['GET'])
@require_auth
def api_achievements():
    """Badge za malipo/hati/maalum. Vipimo vinahifadhiwa sekunde 45; badge mpya zinatambuliwa na kuhifadhiwa mara moja."""
    if getattr(g, 'is_admin', False):
        return jsonify({'enabled': False})
    uid = g.user_id
    try:
        c = _ACH_CACHE.get(uid)
        if not c or now_ms() - c['at'] > 45000:
            persist = True
            try:
                u = sb_select('users', {'select': 'created_at,ach_earned', 'id': f'eq.{uid}', 'limit': '1'})
            except requests.HTTPError:      # safu ya ach_earned haijaongezwa bado: badge zinaonekana, bila kuhifadhi
                persist = False
                u = sb_select('users', {'select': 'created_at', 'id': f'eq.{uid}', 'limit': '1'})
            if not u:
                return jsonify({'enabled': False})
            c = {'at': now_ms(), 'm': _ach_metrics(uid, u[0].get('created_at')), 'persist': persist,
                 'stored': {x for x in str(u[0].get('ach_earned') or '').split(',') if x}}
            if len(_ACH_CACHE) > 3000:
                _ACH_CACHE.clear()
            _ACH_CACHE[uid] = c
        items, earned = [], set()
        for a in ACH_CATALOG:
            v, t = c['m'].get(a['metric'], 0), a['target']
            ok = v >= t
            if ok:
                earned.add(a['id'])
            items.append({**a, 'value': min(v, t) if ok else v, 'earned': ok, 'pct': min(100, int(v * 100 / t))})
        new = sorted(earned - c['stored'])
        if new:
            if c['persist']:
                try:
                    sb_update('users', {'id': f'eq.{uid}'}, {'ach_earned': ','.join(sorted(earned | c['stored']))})
                except Exception as ex:
                    print(f'[Ach save] {ex}', flush=True)
                    new = []
            c['stored'] |= earned
        return jsonify({'enabled': True, 'metrics': c['m'], 'items': items, 'new': new})
    except Exception as ex:
        print(f'[Ach] {ex}', flush=True)
        return jsonify({'enabled': False})


_STREAK_TOP = {'at': 0, 'rows': []}


def _mask_name(full):
    p = str(full or '').strip().split()
    if not p:
        return 'Mtumiaji'
    return p[0][:14].capitalize() + (f' {p[1][0].upper()}.' if len(p) > 1 else '')


@app.route('/api/streak/top', methods=['GET'])
@require_auth
def api_streak_top():
    """Wenye streak ndefu zaidi (wanaoendelea sasa). Majina yanafichwa nusu; orodha inahifadhiwa dakika 5."""
    try:
        if now_ms() - _STREAK_TOP['at'] > 300000:
            rows = sb_select('users', {'select': 'id,full_name,streak_count', 'streak_last': f'gte.{_eat_day(-1)}', 'streak_count': 'gt.0',
                                       'order': 'streak_count.desc,id.asc', 'limit': '10'})
            _STREAK_TOP['rows'] = [{'id': int(x['id']), 'name': _mask_name(x.get('full_name')), 'days': int(x.get('streak_count') or 0)} for x in rows]
            _STREAK_TOP['at'] = now_ms()
        return jsonify({'ok': True, 'top': [{'rank': i + 1, 'name': x['name'], 'days': x['days'], 'me': x['id'] == g.user_id}
                                            for i, x in enumerate(_STREAK_TOP['rows'])]})
    except Exception as ex:
        print(f'[Streak top] {ex}', flush=True)
        return jsonify({'ok': False, 'top': []})


_NOTIF_CACHE = {'at': 0, 'rows': []}
_NOTIF_USER_TS = {}


@app.route('/api/notifications', methods=['GET'])
def api_notifications():
    """In-app notification inbox: the latest broadcasts sent by admin (same list for everyone)."""
    if rate_limited(f'notif_list:{client_ip()}', 120, 60):
        return too_many_requests()
    uid = optional_user_id()
    if uid is None:  # arifa ni kwa walio-login tu
        return jsonify({'items': []})
    try:
        # Mtumiaji mpya haoni arifa zilizotumwa kabla hajajisajili: ni zile za baada ya akaunti yake kuundwa tu.
        since = _NOTIF_USER_TS.get(uid)
        if since is None:
            u = sb_select('users', {'select': 'created_at', 'id': f'eq.{uid}', 'limit': '1'})
            since = int((u[0].get('created_at') if u else 0) or 0)
            if len(_NOTIF_USER_TS) > 5000:
                _NOTIF_USER_TS.clear()
            _NOTIF_USER_TS[uid] = since
        # Orodha ya arifa ni ile ile kwa kila mtu: inasomwa mara moja kila sekunde 45, kisha kuchujwa kwenye server.
        if now_ms() - _NOTIF_CACHE['at'] > 45000:
            _NOTIF_CACHE['rows'] = sb_select('push_messages', {'select': 'id,title,body,url,created_at', 'order': 'id.desc', 'limit': '30'})
            _NOTIF_CACHE['at'] = now_ms()
        rows = [r for r in _NOTIF_CACHE['rows'] if not since or int(r.get('created_at') or 0) >= since]
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Notifications] {e}', flush=True)
        return jsonify({'items': []})
    return jsonify({'items': rows})


def _push_one(sub: dict, payload: str, priv: str, subject: str) -> str:
    try:
        webpush(
            subscription_info={'endpoint': sub['endpoint'], 'keys': {'p256dh': sub['p256dh'], 'auth': sub['auth']}},
            data=payload, vapid_private_key=priv, vapid_claims={'sub': subject}, ttl=60 * 60 * 24, timeout=8,
            headers={'Urgency': 'high'},
        )
        return 'ok'
    except WebPushException as e:
        code = getattr(getattr(e, 'response', None), 'status_code', None)
        return 'gone' if code in (404, 410) else 'fail'
    except Exception:
        return 'fail'


@app.route('/api/admin/push/stats', methods=['GET'])
@require_auth
@require_admin
def admin_push_stats():
    try:
        history = sb_select('push_messages', {'select': 'id,title,body,url,total,sent,failed,created_at',
                                              'order': 'id.desc', 'limit': '10'})
        return jsonify({
            'configured': push_ready(), 'libInstalled': webpush is not None,
            'subscribers': sb_count('push_subscriptions', {}),
            'mine': sb_count('push_subscriptions', {'user_id': f'eq.{g.user_id}'}),
            'history': history,
        })
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Push Stats] {e}', flush=True)
        return jsonify({'error': 'Jedwali la arifa halipo. Endesha supabase_schema.sql tena.'}), 500


_BUYERS = {'at': 0, 'rows': []}


def _buyer_rows():
    """Malipo yaliyokamilika (user_id, created_at). Yanakaa dakika 1 ili kila chunk ya arifa isipakue upya."""
    if now_ms() - _BUYERS['at'] > 60000:
        _BUYERS['rows'] = sb_select_all('payments', {'select': 'user_id,created_at', 'status': 'eq.completed', 'amount_tzs': 'gt.0'})
        _BUYERS['at'] = now_ms()
    return _BUYERS['rows']


def segment_filter(segment):
    """never = hawajawahi kununua; inactive = walinunua ila si siku 30 hizi; buyers = wamewahi kununua."""
    if segment not in ('never', 'inactive', 'buyers'):
        return lambda uid: True
    rows = _buyer_rows()
    ever = {x['user_id'] for x in rows if x.get('user_id')}
    recent = {x['user_id'] for x in rows if x.get('user_id') and x['created_at'] > now_ms() - 30 * DAY_MS}
    wanted = ever if segment == 'buyers' else ever - recent
    return (lambda uid: uid not in ever) if segment == 'never' else (lambda uid: uid in wanted)


@app.route('/api/admin/push/send', methods=['POST'])
@require_auth
@require_admin
def admin_push_send():
    """Broadcast in chunks. The client calls it repeatedly, passing messageId + afterId, until nextAfterId is null.
    test=true sends only to the admin's own devices and is not logged."""
    pub, priv, subject = vapid_config()
    if webpush is None:
        return jsonify({'error': 'Maktaba ya pywebpush haijasakinishwa. Angalia requirements.txt kisha ufanye deploy upya.'}), 503
    if not (pub and priv):
        return jsonify({'error': 'VAPID keys hazijawekwa kwenye Environment Variables.'}), 503
    d = get_json_dict()
    test = bool(d.get('test'))
    try:
        after = max(0, int(d.get('afterId') or 0))
        msg_id = int(d['messageId']) if d.get('messageId') else None
    except (TypeError, ValueError):
        return jsonify({'error': 'Taarifa si sahihi.'}), 400
    try:
        if msg_id:
            rows = sb_select('push_messages', {'select': '*', 'id': f'eq.{msg_id}', 'limit': '1'})
            if not rows:
                return jsonify({'error': 'Ujumbe haupatikani.'}), 404
            msg = rows[0]
        else:
            title = clean_text(d.get('title'), PUSH_TITLE_MAX)
            body = ''.join(c for c in str(d.get('body') or '') if c.isprintable() or c == '\n').strip()[:PUSH_BODY_MAX]
            url = safe_push_url(d.get('url'))
            if not title or not body:
                return jsonify({'error': 'Jaza kichwa na ujumbe.'}), 400
            msg = {'id': 0, 'title': title, 'body': body, 'url': url, 'sent': 0, 'failed': 0, 'total': 0}
            if not test:
                keep = segment_filter(d.get('segment'))
                msg['total'] = (sum(keep(x['user_id']) for x in sb_select_all('push_subscriptions', {'select': 'user_id'}))
                                if d.get('segment') else sb_count('push_subscriptions', {}))
                created = sb_insert('push_messages', {'title': title, 'body': body, 'url': url, 'total': msg['total'],
                                                      'sent': 0, 'failed': 0, 'created_at': now_ms()})
                msg['id'] = int(created['id'])

        q = {'select': 'id,user_id,endpoint,p256dh,auth', 'id': f'gt.{after}', 'order': 'id.asc', 'limit': str(PUSH_CHUNK)}
        if test:
            q['user_id'] = f'eq.{g.user_id}'
        page = sb_select('push_subscriptions', q)
        keep = segment_filter(None if test else d.get('segment'))
        subs = [x for x in page if keep(x.get('user_id'))]
        payload = json.dumps({'title': msg['title'], 'body': msg['body'], 'url': msg['url'],
                              'tag': f"msg-{msg['id']}" if msg['id'] else 'malimi-test'}, ensure_ascii=False)
        with ThreadPoolExecutor(max_workers=PUSH_WORKERS) as pool:
            results = list(pool.map(lambda sub: _push_one(sub, payload, priv, subject), subs))
        ok, gone = results.count('ok'), [s_['id'] for s_, r_ in zip(subs, results) if r_ == 'gone']
        failed = len(results) - ok - len(gone)
        if gone:
            sb_delete('push_subscriptions', {'id': f"in.({','.join(str(i) for i in gone)})"})
        sent_total, failed_total = int(msg.get('sent') or 0) + ok, int(msg.get('failed') or 0) + failed + len(gone)
        if not test and msg['id']:
            sb_update('push_messages', {'id': f"eq.{msg['id']}"}, {'sent': sent_total, 'failed': failed_total})
        done = test or len(page) < PUSH_CHUNK
        return jsonify({'ok': True, 'messageId': msg['id'] or None, 'test': test, 'total': msg.get('total') or len(subs),
                        'sent': sent_total, 'failed': failed_total, 'removed': len(gone),
                        'nextAfterId': None if done else int(page[-1]['id'])})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Push Send] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kutuma. Hakikisha umeendesha supabase_schema.sql tena.'}), 500


# ----------------------------------------------------------------------------
# Ukumbusho wa matukio kwa push (kiotomatiki kupitia cron ya Vercel + kitufe cha mkono kwenye Admin Panel)
# Kila ukumbusho unatumwa mara moja tu kwa tukio (dedup kwenye app_settings: 'events_push').
# ----------------------------------------------------------------------------
EVENT_PUSH_BUDGET_S = 20


def event_push_message(ev, kind):
    g_, nm, em = ev['gift'], ev['name'], ev['emoji']
    gl = {'free': 'huduma zote ni BURE siku nzima', 'discount': f"punguzo la {int(g_['value'])}% kwenye huduma zote",
          'bonus': f"ukinunua coin unaongezewa coin {int(g_['value'])}", 'none': ''}[g_['type']]
    who = {'paid': 'waliowahi kununua coin', 'all': 'wote waliosajiliwa', 'today': 'wanunuzi wa leo'}[ev['audience']]
    if kind == 'soon':
        title, body = f'{em} {nm} inakuja kesho!', f'Kesho {gl} kwa {who}. Fungua app upate zawadi yako.'
    else:
        title, body = f'{em} {nm}: zawadi yako iko tayari!', f'Leo {gl}. Gusa kuanza.'
    return clean_text(title, PUSH_TITLE_MAX), body[:PUSH_BODY_MAX]


def event_push_run(ev, kind, rec, budget_s=EVENT_PUSH_BUDGET_S, test_uid=None):
    """Inatuma kwa vipande (chunks) hadi 'done' au muda uishe. 'rec' ni maendeleo (after/sent/failed/total/msgId)."""
    pub, priv, subject = vapid_config()
    title, body = event_push_message(ev, kind)
    keep = (lambda uid_: True) if test_uid is not None else segment_filter('buyers' if ev['audience'] == 'paid' else None)
    if test_uid is None and not rec.get('msgId'):
        rec['total'] = (sum(keep(x['user_id']) for x in sb_select_all('push_subscriptions', {'select': 'user_id'}))
                        if ev['audience'] == 'paid' else sb_count('push_subscriptions', {}))
        created = sb_insert('push_messages', {'title': title, 'body': body, 'url': '/', 'total': rec['total'], 'sent': 0,
                                              'failed': 0, 'created_at': now_ms()})
        rec['msgId'] = int(created['id'])
    payload = json.dumps({'title': title, 'body': body, 'url': '/', 'tag': f"ev-{ev['id']}-{kind}"}, ensure_ascii=False)
    t0 = time.time()
    while True:
        q = {'select': 'id,user_id,endpoint,p256dh,auth', 'id': f"gt.{int(rec.get('after') or 0)}", 'order': 'id.asc', 'limit': str(PUSH_CHUNK)}
        if test_uid is not None:
            q['user_id'] = f'eq.{test_uid}'
        page = sb_select('push_subscriptions', q)
        subs = [x for x in page if keep(x.get('user_id'))]
        with ThreadPoolExecutor(max_workers=PUSH_WORKERS) as pool:
            results = list(pool.map(lambda sub: _push_one(sub, payload, priv, subject), subs))
        ok = results.count('ok')
        gone = [s_['id'] for s_, r_ in zip(subs, results) if r_ == 'gone']
        if gone:
            sb_delete('push_subscriptions', {'id': f"in.({','.join(str(i) for i in gone)})"})
        rec['sent'] = int(rec.get('sent') or 0) + ok
        rec['failed'] = int(rec.get('failed') or 0) + (len(results) - ok)
        if page:
            rec['after'] = int(page[-1]['id'])
        if test_uid is None and rec.get('msgId'):
            sb_update('push_messages', {'id': f"eq.{rec['msgId']}"}, {'sent': rec['sent'], 'failed': rec['failed']})
        if len(page) < PUSH_CHUNK or test_uid is not None:
            rec['done'] = True
            break
        if budget_s <= 0 or time.time() - t0 > budget_s:
            break
    return rec


def run_event_push_cycle(now=None):
    """Inaitwa na cron: tuma 'kesho inakuja' (ndani ya saa 24) na 'leo ni siku' (ilianza ndani ya saa 24)."""
    if not push_ready():
        return {'ok': False, 'reason': 'Push haijawekwa (VAPID au pywebpush).', 'results': []}
    now = now_ms() if now is None else now
    st = get_settings()
    ep = st.get('events_push') if isinstance(st.get('events_push'), dict) else {}
    sent = {k: v for k, v in (ep.get('sent') or {}).items() if isinstance(v, dict) and int(v.get('at') or 0) > now - 90 * _EV_DAY}
    results, t0 = [], time.time()
    for ev in events_all(st, now):
        if ev['mode'] != 'auto' or not ev['notify'] or ev['gift']['type'] == 'none' or not ev['endMs']:
            continue
        if ev['startMs'] <= now < ev['endMs'] and now - ev['startMs'] < _EV_DAY:
            kind = 'live'
        elif 0 < ev['startMs'] - now <= _EV_DAY:
            kind = 'soon'
        else:
            continue
        key = f"{ev['id']}:{ev['startMs']}:{kind}"
        rec = sent.get(key) or {'after': 0, 'sent': 0, 'failed': 0, 'total': None, 'done': False, 'at': now}
        if rec.get('done'):
            continue
        left = EVENT_PUSH_BUDGET_S - (time.time() - t0)
        if left <= 1:
            results.append({'event': ev['id'], 'kind': kind, 'status': 'pending'})
            continue
        try:
            rec = event_push_run(ev, kind, rec, budget_s=left)
        except Exception as e:
            print(f'[EventPush] {ev["id"]}: {e}', flush=True)
            results.append({'event': ev['id'], 'kind': kind, 'status': 'error'})
            continue
        sent[key] = rec
        save_setting('events_push', {'sent': sent})
        results.append({'event': ev['id'], 'kind': kind, 'status': 'done' if rec['done'] else 'partial', 'sent': rec['sent'], 'failed': rec['failed']})
    return {'ok': True, 'results': results}


@app.route('/api/cron/events', methods=['GET', 'POST'])
def cron_events():
    secret = get_setting('CRON_SECRET')
    if not secret:
        return jsonify({'error': 'CRON_SECRET haijawekwa kwenye Vercel Environment Variables.'}), 503
    # Cron ya Vercel hutuma thamani ya Environment Variable; cron ya nje inaweza kutumia ya Admin. Zote zinakubaliwa.
    sent = request.headers.get('Authorization', '').encode('utf-8')
    allowed = [s for s in (secret, os.environ.get('CRON_SECRET', '').strip()) if s]
    if not any(hmac.compare_digest(sent, f'Bearer {s}'.encode('utf-8')) for s in allowed):
        return jsonify({'error': 'Hairuhusiwi.'}), 401
    try:
        payments = reconcile_pending_payments()
    except Exception as ex:
        print(f'[Dalipay] cron reconcile failed: {ex}', flush=True)
        payments = None
    try:
        return jsonify(dict(run_event_push_cycle(), payments=payments))
    except (RuntimeError, requests.RequestException) as e:
        return service_unavailable(e)


@app.route('/api/admin/events/push', methods=['POST'])
@require_auth
@require_admin
def admin_events_push():
    """Tuma ukumbusho wa tukio kwa mkono, kipande kimoja kwa kila ombi. Client inarudia hadi nextAfterId iwe null.
    test=true inatuma kwenye vifaa vya admin pekee na haihifadhiwi kwenye historia."""
    if webpush is None:
        return jsonify({'error': 'Maktaba ya pywebpush haijasakinishwa.'}), 503
    if not push_ready():
        return jsonify({'error': 'VAPID keys hazijawekwa kwenye Environment Variables.'}), 503
    d = get_json_dict()
    kind = 'soon' if d.get('kind') == 'soon' else 'live'
    test = bool(d.get('test'))
    try:
        rec = {'after': max(0, int(d.get('after') or 0)), 'sent': max(0, int(d.get('sent') or 0)), 'failed': max(0, int(d.get('failed') or 0)),
               'total': int(d['total']) if d.get('total') is not None else None, 'msgId': int(d['msgId']) if d.get('msgId') else None, 'done': False}
    except (TypeError, ValueError):
        return jsonify({'error': 'Taarifa si sahihi.'}), 400
    try:
        ev = next((e for e in events_all() if e['id'] == str(d.get('id') or '')), None)
        if not ev:
            return jsonify({'error': 'Tukio halipo.'}), 404
        if ev['gift']['type'] == 'none':
            return jsonify({'error': 'Tukio hili halina zawadi, hakuna cha kukumbusha.'}), 400
        rec = event_push_run(ev, kind, rec, budget_s=0, test_uid=g.user_id if test else None)
        return jsonify({'ok': True, 'test': test, 'total': rec.get('total'), 'sent': rec['sent'], 'failed': rec['failed'],
                        'msgId': rec.get('msgId'), 'after': rec['after'], 'nextAfterId': None if rec['done'] else rec['after']})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Event Push] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kutuma. Jaribu tena.'}), 500


# ----------------------------------------------------------------------------
# Forgot password (security questions), change password, security questions, delete account
# ----------------------------------------------------------------------------
def _validate_new_password(pw: str):
    if len(pw) < MIN_PASSWORD_LEN or len(pw) > MAX_PASSWORD_LEN:
        return f'Nenosiri jipya liwe na herufi {MIN_PASSWORD_LEN} hadi {MAX_PASSWORD_LEN}.'
    return None


@app.route('/api/auth/change-password', methods=['POST'])
@require_auth
def api_change_password():
    data = get_json_dict()
    current_pw = str(data.get('currentPassword', ''))
    new_pw = str(data.get('newPassword', ''))
    key = f'chpw:{g.user_id}'
    if rl_count(key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL:
        return too_many_requests('Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.')
    err = _validate_new_password(new_pw)
    if err:
        return jsonify({'error': err}), 400
    try:
        rows = sb_select('users', {'select': 'id,password_hash', 'id': f'eq.{g.user_id}', 'limit': '1'})
        if not rows:
            return jsonify({'error': 'Akaunti haipatikani.'}), 404
        if len(current_pw) > MAX_PASSWORD_LEN or not verify_password(current_pw, rows[0]['password_hash']):
            rl_record(key)
            return jsonify({'error': 'Nenosiri la sasa si sahihi.'}), 401
        if current_pw == new_pw:
            return jsonify({'error': 'Nenosiri jipya lazima liwe tofauti na la sasa.'}), 400
        sb_update('users', {'id': f'eq.{g.user_id}'}, {'password_hash': hash_password(new_pw), 'must_change_password': False})
    except RuntimeError as e:
        return service_unavailable(e)
    rl_reset(key)
    return jsonify({'ok': True, 'message': 'Nenosiri limebadilishwa.'})


@app.route('/api/auth/update-profile', methods=['POST'])
@require_auth
def api_update_profile():
    """Mtumiaji anahariri jina, simu na barua pepe yake. Simu/barua pepe zikibadilika, nenosiri la sasa linahitajika."""
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    data = get_json_dict()
    if rate_limited(f'profile:user:{g.user_id}', 12, 10 * 60):
        return too_many_requests()

    full_name = clean_text(data.get('fullName', ''), 100)
    email = str(data.get('email', '')).strip().lower()
    phone_n = normalize_phone_tz(str(data.get('phone', ''))[:32])
    current_pw = str(data.get('currentPassword', ''))

    if len(full_name) < 2:
        return jsonify({'error': 'Jaza jina kamili.'}), 400
    if not phone_n:
        return jsonify({'error': 'Weka namba sahihi ya simu ya Tanzania (mfano 0754123456).'}), 400
    if email and (len(email) > 254 or not EMAIL_RE.match(email)):
        return jsonify({'error': 'Barua pepe si sahihi.'}), 400

    try:
        rows = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})
        if not rows:
            return jsonify({'error': 'Akaunti haipatikani.'}), 404
        row = rows[0]
        old_email = (row.get('email') or '').strip().lower()
        old_phone_n = normalize_phone_tz(str(row.get('phone') or ''))
        email_changed = email != old_email
        phone_changed = phone_n != old_phone_n

        if email_changed and is_admin_row(row):
            return jsonify({'error': 'Barua pepe ya admin haiwezi kubadilishwa hapa.'}), 403

        if email_changed or phone_changed:
            key = f'chpw:{g.user_id}'
            if rl_count(key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL:
                return too_many_requests('Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.')
            if not current_pw:
                return jsonify({'error': 'Weka nenosiri lako la sasa ili kubadilisha simu au barua pepe.'}), 400
            if len(current_pw) > MAX_PASSWORD_LEN or not verify_password(current_pw, row['password_hash']):
                rl_record(key)
                return jsonify({'error': 'Nenosiri la sasa si sahihi.'}), 401
            rl_reset(key)

        if phone_changed:
            taken = sb_select('users', {'select': 'id', 'phone': f'in.({",".join(phone_variants(phone_n))})', 'id': f'neq.{g.user_id}', 'limit': '1'})
            if taken:
                return jsonify({'error': 'Namba hii ya simu tayari inatumika na akaunti nyingine.'}), 409
        if email and email_changed:
            taken = sb_select('users', {'select': 'id', 'email': f'eq.{email}', 'id': f'neq.{g.user_id}', 'limit': '1'})
            if taken:
                return jsonify({'error': 'Barua pepe hii tayari inatumika na akaunti nyingine.'}), 409

        sb_update('users', {'id': f'eq.{g.user_id}'}, {'full_name': full_name, 'email': email or None, 'phone': to_local_tz_phone(phone_n)})
        fresh = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})
        return jsonify({'ok': True, 'message': 'Profile yako imehifadhiwa.', 'user': sanitize_user(fresh[0] if fresh else row)})
    except RuntimeError as e:
        return service_unavailable(e)
    except Exception:
        return jsonify({'error': 'Imeshindwa kuhifadhi. Jaribu tena.'}), 500


# ----------------------------------------------------------------------------
# Picha ya profile + Chat ya msaada (mtumiaji <-> admin) + takwimu za profile
# ----------------------------------------------------------------------------
IMG_DATAURL_RE = re.compile(r'^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$')
AVATAR_MAX_CHARS = 200_000
CHAT_IMG_MAX_CHARS = 1_100_000
CHAT_TEXT_MAX = 2000


def parse_image_dataurl(raw, max_chars):
    """Inarudisha (mime, bytes) kama ni picha halali ya jpeg/png/webp (inakagua na magic bytes), vinginevyo None."""
    text = str(raw or '')
    if not text or len(text) > max_chars:
        return None
    m = IMG_DATAURL_RE.match(text)
    if not m:
        return None
    try:
        data = base64.b64decode(m.group(2), validate=True)
    except Exception:
        return None
    mime = 'image/' + m.group(1)
    ok = ((mime == 'image/jpeg' and data[:3] == b'\xff\xd8\xff') or
          (mime == 'image/png' and data[:8] == b'\x89PNG\r\n\x1a\n') or
          (mime == 'image/webp' and data[:4] == b'RIFF' and data[8:12] == b'WEBP'))
    return (mime, data) if ok else None


@app.route('/api/auth/avatar', methods=['POST'])
@require_auth
def api_set_avatar():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'avatar:user:{g.user_id}', 12, 10 * 60):
        return too_many_requests()
    data = get_json_dict()
    value = ''
    if not data.get('remove'):
        parsed = parse_image_dataurl(data.get('image'), AVATAR_MAX_CHARS)
        if not parsed:
            return jsonify({'error': 'Picha si sahihi au ni kubwa mno. Jaribu picha nyingine.'}), 400
        value = f'data:{parsed[0]};base64,' + base64.b64encode(parsed[1]).decode('ascii')
    try:
        sb_update('users', {'id': f'eq.{g.user_id}'}, {'avatar': value or None})
        rows = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})
        return jsonify({'ok': True, 'message': 'Picha imeondolewa.' if not value else 'Picha ya profile imehifadhiwa.',
                        'user': sanitize_user(rows[0])})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Avatar] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kuhifadhi picha. Hakikisha umeendesha SQL ya supabase_schema.sql.'}), 500


@app.route('/api/auth/stats', methods=['GET'])
@require_auth
def api_profile_stats():
    """Takwimu za mtumiaji kwa ukurasa wa Profile (hati alizotengeneza, alichotumia, n.k.)."""
    try:
        gens = sb_select('generations', {'select': 'doc_type,created_at', 'user_id': f'eq.{g.user_id}', 'order': 'created_at.desc', 'limit': '5000'})
        pays = sb_select('payments', {'select': 'amount_tzs,created_at', 'user_id': f'eq.{g.user_id}', 'status': 'eq.completed', 'amount_tzs': 'gt.0', 'limit': '5000'})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Profile Stats] {e}', flush=True)
        return jsonify({'docs': 0, 'byType': {}, 'spent': 0, 'purchases': 0, 'lastDocAt': 0})
    by = {}
    for x in gens:
        by[x['doc_type']] = by.get(x['doc_type'], 0) + 1
    return jsonify({'docs': len(gens), 'byType': by, 'spent': sum(int(x['amount_tzs']) for x in pays), 'purchases': len(pays),
                    'lastDocAt': int(gens[0]['created_at']) if gens else 0})


def _admin_user_ids():
    emails = sorted(admin_emails())
    if not emails:
        return []
    quoted = ','.join('"' + e.replace('"', '') + '"' for e in emails)
    rows = sb_select('users', {'select': 'id', 'email': f'in.({quoted})', 'limit': '20'})
    return [int(r['id']) for r in rows]


def push_notify_user_ids(user_ids, title, body, url='/'):
    """Arifa ya push kwa watumiaji maalum. Haivunji chochote ikishindwa (best effort)."""
    try:
        if not user_ids or not push_ready():
            return
        _pub, priv, subject = vapid_config()
        ids = ','.join(str(int(i)) for i in user_ids)
        subs = sb_select('push_subscriptions', {'select': 'id,endpoint,p256dh,auth', 'user_id': f'in.({ids})', 'limit': '40'})
        if not subs:
            return
        payload = json.dumps({'title': title, 'body': body, 'url': safe_push_url(url), 'tag': 'karata-chat'}, ensure_ascii=False)
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(lambda sub: _push_one(sub, payload, priv, subject), subs))
        gone = [s_['id'] for s_, r_ in zip(subs, results) if r_ == 'gone']
        if gone:
            sb_delete('push_subscriptions', {'id': f"in.({','.join(str(i) for i in gone)})"})
    except Exception as e:
        print(f'[Chat Push] {e}', flush=True)


def _chat_preview(text, has_image):
    t = (text or '').strip().replace('\n', ' ')
    if has_image and not t:
        return '📷 Picha'
    return ('📷 ' if has_image else '') + t[:110]


# Safu za ziada za support_messages: tier 2 = zote (admin_name, edited_at, deleted_at, hidden_user, reply_to, updated_at),
# tier 1 = admin_name tu, tier 0 = msingi. SQL ikiwa haijaendeshwa, chat inaendelea kufanya kazi kwa tier ya chini.
_SM = {'tier': 2}
_SM_TIERS = ['', ',admin_name', ',admin_name,edited_at,deleted_at,hidden_user,reply_to,updated_at']


def _schema_err(e):
    code = getattr(getattr(e, 'response', None), 'status_code', None)
    return code in (400, 404)


def _sm_select(params, cols, full_params=None):
    for tier in range(_SM['tier'], -1, -1):
        p = dict(params, select=cols + _SM_TIERS[tier])
        if tier == 2 and full_params:
            p.update(full_params)
        try:
            rows = sb_select('support_messages', p)
            _SM['tier'] = tier
            return rows
        except requests.HTTPError as e:
            if tier == 0 or not _schema_err(e):
                raise
    return []


def _chat_json(r):
    deleted = bool(r.get('deleted_at'))
    return {'id': int(r['id']), 'sender': r['sender'], 'body': '' if deleted else (r.get('body') or ''),
            'img': False if deleted else bool(r.get('has_image')),
            'at': int(r['created_at']), 'read': bool(r.get('read')),
            'by': (r.get('admin_name') or '') if r.get('sender') == 'admin' else '',
            'ed': int(r.get('edited_at') or 0), 'del': deleted, 'rp': int(r.get('reply_to') or 0), 'up': int(r.get('updated_at') or 0)}


def _chat_ids(raw):
    out = []
    for x in (raw if isinstance(raw, list) else []):
        try:
            v = int(x)
        except (TypeError, ValueError):
            continue
        if v > 0 and v not in out:
            out.append(v)
    return out[:100]


def _chat_valid_reply(uid, raw):
    try:
        rid = int(raw or 0)
    except (TypeError, ValueError):
        return 0
    if rid <= 0:
        return 0
    try:
        return rid if sb_select('support_messages', {'select': 'id', 'id': f'eq.{rid}', 'user_id': f'eq.{uid}', 'limit': '1'}) else 0
    except Exception:
        return 0


def _chat_insert(rec, extras):
    """Jaribu kuingiza na safu za ziada (extras: orodha ya dict, kutoka nyingi hadi chache); safu zikikosekana, endelea na chache."""
    variants = [dict(rec, **x) for x in extras] + [rec]
    last = None
    for v in variants:
        try:
            return sb_insert('support_messages', v)
        except requests.HTTPError as e:
            last = e
            if not _schema_err(e):
                raise
    raise last


def _chat_payload(body_raw, image_raw):
    """Inakagua ujumbe/picha kutoka kwa client. Inarudisha (body, image_dataurl|None, error|None)."""
    body = ''.join(c for c in str(body_raw or '') if c.isprintable() or c == '\n').strip()[:CHAT_TEXT_MAX]
    image = None
    if image_raw:
        parsed = parse_image_dataurl(image_raw, CHAT_IMG_MAX_CHARS)
        if not parsed:
            return '', None, 'Picha si sahihi au ni kubwa mno (kikomo ni takriban 800KB).'
        image = f'data:{parsed[0]};base64,' + base64.b64encode(parsed[1]).decode('ascii')
    if not body and not image:
        return '', None, 'Andika ujumbe au chagua picha.'
    return body, image, None


def _chat_fetch(uid, after, viewer, since=0):
    """Ujumbe wa mazungumzo ya mtumiaji `uid`. viewer = 'user' | 'admin' (anayesoma). Anaweka alama ya 'imesomwa' kwa ujumbe wa upande wa pili.
    Ukipewa after > 0 inarudisha pia ujumbe wa zamani uliohaririwa/kufutwa tangu `since` (ili pande zote zibaki sawa)."""
    cols = 'id,sender,body,has_image,read,created_at'
    hid = {'hidden_user': 'eq.false'} if viewer == 'user' else None
    changes = []
    if after > 0:
        rows = _sm_select({'user_id': f'eq.{uid}', 'id': f'gt.{after}', 'order': 'id.asc', 'limit': '300'}, cols, hid)
        if _SM['tier'] == 2:
            try:
                changes = sb_select('support_messages', {'select': cols + _SM_TIERS[2], 'user_id': f'eq.{uid}', 'id': f'lte.{after}',
                                                         'updated_at': f'gt.{since}', 'order': 'id.asc', 'limit': '100'})
            except requests.HTTPError:
                changes = []
    else:
        rows = list(reversed(_sm_select({'user_id': f'eq.{uid}', 'order': 'id.desc', 'limit': '200'}, cols, hid)))
    other = 'admin' if viewer == 'user' else 'user'
    if any(r['sender'] == other and not r.get('read') for r in rows):
        sb_update('support_messages', {'user_id': f'eq.{uid}', 'sender': f'eq.{other}', 'read': 'eq.false'}, {'read': True})
        for r in rows:
            if r['sender'] == other:
                r['read'] = True
    mine = 'user' if viewer == 'user' else 'admin'
    seen = sb_select('support_messages', {'select': 'id', 'user_id': f'eq.{uid}', 'sender': f'eq.{mine}', 'read': 'eq.true', 'order': 'id.desc', 'limit': '1'})
    out = []
    for r in changes:
        if viewer == 'user' and r.get('hidden_user'):
            out.append({'id': int(r['id']), 'gone': True})
        else:
            out.append(_chat_json(r))
    out += [_chat_json(r) for r in rows]
    return out, (int(seen[0]['id']) if seen else 0)


def _chat_since():
    try:
        return max(0, int(request.args.get('since') or 0))
    except ValueError:
        return 0


def _chat_after():
    try:
        return max(0, int(request.args.get('after') or 0))
    except ValueError:
        return 0


@app.route('/api/support/messages', methods=['GET'])
@require_auth
def api_support_messages():
    if rate_limited(f'support_list:{g.user_id}', 90, 60):
        return too_many_requests()
    try:
        msgs, seen = _chat_fetch(g.user_id, _chat_after(), 'user', _chat_since())
        return jsonify({'messages': msgs, 'readUpTo': seen})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Support List] {e}', flush=True)
        return jsonify({'error': 'Chat haijawashwa bado. Admin aendeshe SQL ya supabase_schema.sql.'}), 500


@app.route('/api/support/send', methods=['POST'])
@require_auth
def api_support_send():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'support_send:{g.user_id}', 40, 60 * 60) or rate_limited(f'support_send_min:{g.user_id}', 12, 60):
        return too_many_requests('Unatuma ujumbe haraka mno. Subiri kidogo kisha ujaribu tena.')
    d = get_json_dict()
    body, image, err = _chat_payload(d.get('body'), d.get('image'))
    if err:
        return jsonify({'error': err}), 400
    try:
        rp = _chat_valid_reply(g.user_id, d.get('replyTo'))
        row = _chat_insert({'user_id': g.user_id, 'sender': 'user', 'body': body, 'image': image,
                            'has_image': bool(image), 'read': False, 'created_at': now_ms()},
                           [{'reply_to': rp}] if rp else [])
        name = (sb_select('users', {'select': 'full_name', 'id': f'eq.{g.user_id}', 'limit': '1'}) or [{}])[0].get('full_name') or 'Mteja'
        push_notify_user_ids(_admin_user_ids(), f'💬 {name}', _chat_preview(body, bool(image)), '/')
        return jsonify({'ok': True, 'message': _chat_json(row)})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Support Send] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kutuma. Admin aendeshe SQL ya supabase_schema.sql.'}), 500


@app.route('/api/support/messages/delete', methods=['POST'])
@require_auth
def api_support_delete():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'support_del:{g.user_id}', 30, 60):
        return too_many_requests()
    d = get_json_dict()
    ids = _chat_ids(d.get('ids'))
    if not ids:
        return jsonify({'error': 'Chagua ujumbe wa kufuta.'}), 400
    scope = 'all' if d.get('scope') == 'all' else 'me'
    ts = now_ms()
    cond = {'user_id': f'eq.{g.user_id}', 'id': 'in.(' + ','.join(str(i) for i in ids) + ')'}
    try:
        if scope == 'all':   # kwa wote: ujumbe wako mwenyewe tu
            sb_update('support_messages', dict(cond, sender='eq.user'), {'body': '', 'image': None, 'has_image': False, 'deleted_at': ts, 'updated_at': ts})
        else:                # kwangu tu: ujumbe wowote kwenye chat yako
            sb_update('support_messages', cond, {'hidden_user': True, 'updated_at': ts})
        return jsonify({'ok': True, 'scope': scope})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Support Delete] {e}', flush=True)
        return jsonify({'error': 'Kufuta bado hakujawashwa. Admin aendeshe SQL ya chat (supabase_schema.sql).'}), 500


@app.route('/api/support/messages/<int:mid>/edit', methods=['POST'])
@require_auth
def api_support_edit(mid):
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'support_edit:{g.user_id}', 30, 60):
        return too_many_requests()
    body = ''.join(c for c in str((get_json_dict()).get('body') or '') if c.isprintable() or c == '\n').strip()[:CHAT_TEXT_MAX]
    return _chat_edit(g.user_id, mid, body, 'user')


def _chat_edit(uid, mid, body, sender):
    try:
        rows = sb_select('support_messages', {'select': 'id,sender,has_image,created_at,deleted_at', 'id': f'eq.{mid}', 'user_id': f'eq.{uid}', 'limit': '1'})
        if not rows or rows[0]['sender'] != sender:
            return jsonify({'error': 'Ujumbe huu huwezi kuuhariri.'}), 403
        r = rows[0]
        if r.get('deleted_at'):
            return jsonify({'error': 'Ujumbe huu umefutwa.'}), 400
        if now_ms() - int(r['created_at']) > 24 * 3600 * 1000:
            return jsonify({'error': 'Ujumbe unahaririwa ndani ya saa 24 tu tangu kutumwa.'}), 400
        if not body and not r.get('has_image'):
            return jsonify({'error': 'Ujumbe hauwezi kuwa tupu.'}), 400
        ts = now_ms()
        sb_update('support_messages', {'id': f'eq.{mid}', 'user_id': f'eq.{uid}'}, {'body': body, 'edited_at': ts, 'updated_at': ts})
        row = _sm_select({'id': f'eq.{mid}', 'limit': '1'}, 'id,sender,body,has_image,read,created_at')
        return jsonify({'ok': True, 'message': _chat_json(row[0]) if row else None})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Support Edit] {e}', flush=True)
        return jsonify({'error': 'Kuhariri bado hakujawashwa. Admin aendeshe SQL ya chat (supabase_schema.sql).'}), 500


@app.route('/api/support/clear', methods=['POST'])
@require_auth
def api_support_clear():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'support_clear:{g.user_id}', 6, 60):
        return too_many_requests()
    try:
        ts = now_ms()
        sb_update('support_messages', {'user_id': f'eq.{g.user_id}', 'hidden_user': 'eq.false'}, {'hidden_user': True, 'updated_at': ts})
        return jsonify({'ok': True})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Support Clear] {e}', flush=True)
        return jsonify({'error': 'Kufuta chat bado hakujawashwa. Admin aendeshe SQL ya chat (supabase_schema.sql).'}), 500


@app.route('/api/support/unread', methods=['GET'])
@require_auth
def api_support_unread():
    if rate_limited(f'support_unread:{g.user_id}', 120, 60):
        return too_many_requests()
    try:
        return jsonify({'unread': sb_count('support_messages', {'user_id': f'eq.{g.user_id}', 'sender': 'eq.admin', 'read': 'eq.false'})})
    except (RuntimeError, requests.HTTPError):
        return jsonify({'unread': 0})


@app.route('/api/support/image/<int:mid>', methods=['GET'])
@require_auth
def api_support_image(mid):
    try:
        rows = sb_select('support_messages', {'select': 'user_id,image', 'id': f'eq.{mid}', 'limit': '1'})
    except (RuntimeError, requests.HTTPError):
        abort(404)
    if not rows or not rows[0].get('image'):
        abort(404)
    if not g.is_admin and int(rows[0]['user_id']) != int(g.user_id):
        abort(403)
    parsed = parse_image_dataurl(rows[0]['image'], CHAT_IMG_MAX_CHARS * 2)
    if not parsed:
        abort(404)
    resp = Response(parsed[1], mimetype=parsed[0])
    resp.headers['Cache-Control'] = 'private, max-age=86400'
    resp.headers['X-Content-Type-Options'] = 'nosniff'
    return resp


@app.route('/api/admin/support/threads', methods=['GET'])
@require_auth
@require_admin
def admin_support_threads():
    q = _q('q').lower()
    try:
        rows = sb_select('support_messages', {'select': 'id,user_id,sender,body,has_image,read,created_at', 'order': 'id.desc', 'limit': '600'})
        threads = {}
        for r in rows:
            t = threads.setdefault(int(r['user_id']), {'userId': int(r['user_id']), 'last': r, 'unread': 0})
            if r['sender'] == 'user' and not r.get('read'):
                t['unread'] += 1
        ids = list(threads)[:150]
        users = {}
        if ids:
            for u in sb_select('users', {'select': 'id,full_name,phone,email,is_blocked', 'id': f"in.({','.join(str(i) for i in ids)})", 'limit': '150'}):
                users[int(u['id'])] = u
        # Picha za profile: tuma zile tu ambazo simu bado haina (hadi 30 kwa ombi moja).
        have = set(_q('have').split(','))
        need = [str(i) for i in ids if str(i) not in have][:30]
        avatars = {}
        if need:
            for u in sb_select('users', {'select': 'id,avatar', 'id': f"in.({','.join(need)})", 'limit': '30'}):
                avatars[int(u['id'])] = u.get('avatar') or ''
        out = []
        for uid in ids:
            u = users.get(uid)
            if not u:
                continue
            if q and q not in (u.get('full_name') or '').lower() and q not in (u.get('phone') or '') and q not in (u.get('email') or '').lower():
                continue
            t = threads[uid]
            extra = {'avatar': avatars[uid]} if uid in avatars else {}
            out.append({**extra, 'userId': uid, 'name': u.get('full_name') or '', 'phone': u.get('phone') or '', 'blocked': bool(u.get('is_blocked')),
                        'unread': t['unread'], 'lastId': int(t['last']['id']), 'lastSender': t['last']['sender'],
                        'preview': _chat_preview(t['last'].get('body'), bool(t['last'].get('has_image'))), 'at': int(t['last']['created_at'])})
        out.sort(key=lambda x: (x['unread'] == 0, -x['lastId']))
        return jsonify({'threads': out, 'totalUnread': sum(x['unread'] for x in out)})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Admin Threads] {e}', flush=True)
        return jsonify({'error': 'Jedwali la chat halipo. Endesha SQL ya supabase_schema.sql kwenye Supabase.'}), 500


@app.route('/api/admin/support/unread', methods=['GET'])
@require_auth
@require_admin
def admin_support_unread():
    try:
        return jsonify({'unread': sb_count('support_messages', {'sender': 'eq.user', 'read': 'eq.false'})})
    except (RuntimeError, requests.HTTPError):
        return jsonify({'unread': 0})


@app.route('/api/admin/support/thread/<int:uid>', methods=['GET'])
@require_auth
@require_admin
def admin_support_thread(uid):
    try:
        after = _chat_after()
        msgs, seen = _chat_fetch(uid, after, 'admin', _chat_since())
        out = {'messages': msgs, 'readUpTo': seen}
        if after == 0:
            rows = sb_select('users', {'select': 'id,full_name,phone,email,avatar,coins,unlimited_until,is_blocked,created_at', 'id': f'eq.{uid}', 'limit': '1'})
            if not rows:
                return jsonify({'error': 'Mtumiaji hapatikani.'}), 404
            u = rows[0]
            out['user'] = {'id': uid, 'name': u.get('full_name') or '', 'phone': u.get('phone') or '', 'email': u.get('email') or '', 'avatar': u.get('avatar') or '',
                           'coins': int(u.get('coins') or 0), 'isUnlimited': int(u.get('unlimited_until') or 0) > now_ms(),
                           'blocked': bool(u.get('is_blocked')), 'createdAt': int(u.get('created_at') or 0)}
        return jsonify(out)
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Admin Thread] {e}', flush=True)
        return jsonify({'error': 'Jedwali la chat halipo. Endesha SQL ya supabase_schema.sql kwenye Supabase.'}), 500


@app.route('/api/admin/support/thread/<int:uid>/messages/delete', methods=['POST'])
@require_auth
@require_admin
def admin_support_delete(uid):
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    ids = _chat_ids(get_json_dict().get('ids'))
    if not ids:
        return jsonify({'error': 'Chagua ujumbe wa kufuta.'}), 400
    ts = now_ms()
    try:   # admin anafuta kwa wote ujumbe wa admin tu (rekodi za wateja hubaki)
        sb_update('support_messages', {'user_id': f'eq.{uid}', 'sender': 'eq.admin', 'id': 'in.(' + ','.join(str(i) for i in ids) + ')'},
                  {'body': '', 'image': None, 'has_image': False, 'deleted_at': ts, 'updated_at': ts})
        return jsonify({'ok': True})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Admin Chat Delete] {e}', flush=True)
        return jsonify({'error': 'Endesha SQL ya chat (supabase_schema.sql) kwanza.'}), 500


@app.route('/api/admin/support/thread/<int:uid>/messages/<int:mid>/edit', methods=['POST'])
@require_auth
@require_admin
def admin_support_edit(uid, mid):
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    body = ''.join(c for c in str((get_json_dict()).get('body') or '') if c.isprintable() or c == '\n').strip()[:CHAT_TEXT_MAX]
    return _chat_edit(uid, mid, body, 'admin')


@app.route('/api/admin/support/thread/<int:uid>/send', methods=['POST'])
@require_auth
@require_admin
def admin_support_reply(uid):
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'support_admin_send:{g.user_id}', 60, 60):
        return too_many_requests()
    d = get_json_dict()
    body, image, err = _chat_payload(d.get('body'), d.get('image'))
    if err:
        return jsonify({'error': err}), 400
    try:
        if not sb_select('users', {'select': 'id', 'id': f'eq.{uid}', 'limit': '1'}):
            return jsonify({'error': 'Mtumiaji hapatikani.'}), 404
        rec = {'user_id': uid, 'sender': 'admin', 'body': body, 'image': image,
               'has_image': bool(image), 'read': False, 'created_at': now_ms()}
        aname = ''
        try:
            ar = sb_select('users', {'select': 'full_name', 'id': f'eq.{g.user_id}', 'limit': '1'})
            aname = (str(ar[0].get('full_name') or '').strip().split() or [''])[0][:30] if ar else ''
        except Exception:
            aname = ''
        rp = _chat_valid_reply(uid, d.get('replyTo'))
        ex = []
        if aname and rp:
            ex.append({'admin_name': aname, 'reply_to': rp})
        if aname:
            ex.append({'admin_name': aname})
        row = _chat_insert(rec, ex)
        push_notify_user_ids([uid], '💬 Jibu kutoka KarataPro', _chat_preview(body, bool(image)), '/?view=chat')
        return jsonify({'ok': True, 'message': _chat_json(row)})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Admin Reply] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kutuma. Endesha SQL ya supabase_schema.sql.'}), 500


# ----------------------------------------------------------------------------
# Tuma kwa wengi: ujumbe wa chat na/au zawadi ya coins (wote / kundi / watu waliochaguliwa)
# Inatumia chat ya msaada na admin_adjust_coins zilizopo: hakuna SQL mpya.
# Client inaiita mara kwa mara (kipande kimoja kila mara) hadi `done`; batchId inazuia zawadi mara mbili.
# ----------------------------------------------------------------------------
SEND_CHUNK = 20
SEND_MAX_PICKED = 500
SEND_GIFT_MAX = 100000
SEND_SEGMENTS = ('all', 'buyers', 'never', 'inactive', 'new7')
SEND_HISTORY_KEY = 'send_history'


def _send_audience_cfg(d):
    """Inahakiki walengwa. Inarudisha (mode, segment, ids) au inatoa ValueError yenye ujumbe wa Kiswahili."""
    mode = d.get('mode')
    if mode == 'users':
        raw = d.get('ids')
        if not isinstance(raw, list):
            raise ValueError('Chagua watu.')
        ids = set()
        for x in raw[:SEND_MAX_PICKED * 2]:
            try:
                i = int(x)
            except (TypeError, ValueError):
                continue
            if i > 0:
                ids.add(i)
        if not ids:
            raise ValueError('Chagua angalau mtu mmoja.')
        if len(ids) > SEND_MAX_PICKED:
            raise ValueError(f'Chagua watu wasiozidi {SEND_MAX_PICKED}.')
        return 'users', '', sorted(ids)
    if mode == 'segment':
        seg = d.get('segment')
        if seg not in SEND_SEGMENTS:
            raise ValueError('Kundi si sahihi.')
        return 'segment', seg, []
    raise ValueError('Chagua walengwa.')


def _send_keep(segment):
    if segment == 'new7':
        cut = now_ms() - 7 * DAY_MS
        return lambda u: int(u.get('created_at') or 0) > cut
    keep = segment_filter(segment if segment in ('buyers', 'never', 'inactive') else None)
    return lambda u: keep(u['id'])


def _send_next_chunk(mode, segment, ids, after, limit, me):
    """Watu wanaofuata (id kubwa kuliko `after`). Inarudisha (rows, nextAfter, done). Waliozuiwa hawapati."""
    cols = 'id,full_name,created_at,is_blocked'
    if mode == 'users':
        left = [i for i in ids if i > after]
        take = left[:limit]
        rows = sb_select('users', {'select': cols, 'id': f"in.({','.join(str(i) for i in take)})", 'order': 'id.asc'}) if take else []
        return [u for u in rows if not u.get('is_blocked')], (take[-1] if take else after), len(left) <= limit
    keep = _send_keep(segment)
    out, cursor = [], after
    while True:
        page = sb_select('users', {'select': cols, 'is_blocked': 'eq.false', 'id': f'gt.{cursor}', 'order': 'id.asc', 'limit': '200'})
        for u in page:
            cursor = u['id']
            if u['id'] != me and keep(u):
                out.append(u)
                if len(out) >= limit:
                    return out, cursor, False
        if len(page) < 200:
            return out, cursor, True


def _send_to_user(u, body, coins, reason, batch, admin_id):
    """'ok' | 'dup' (zawadi ya batch hii ilishatolewa) | 'fail'. Inakimbia kwenye thread: isitumie `g`."""
    uid = int(u['id'])
    try:
        if coins:
            res = sb_rpc('admin_adjust_coins', {'p_user_id': uid, 'p_delta': coins, 'p_reason': reason, 'p_admin_id': admin_id,
                                                'p_now_ms': now_ms(), 'p_ref': f'GIFT-{batch}-{uid}'})
            if not isinstance(res, dict) or not res.get('ok'):
                return 'fail'
        name = (str(u.get('full_name') or '').strip().split() or [''])[0][:30] or 'rafiki'
        lines = []
        if coins:
            lines.append(f'🎁 Umepewa zawadi ya coins {coins}.')
        if body:
            lines.append(body.replace('{jina}', name))
        sb_insert('support_messages', {'user_id': uid, 'sender': 'admin', 'body': '\n'.join(lines), 'image': None,
                                       'has_image': False, 'read': False, 'created_at': now_ms()})
        return 'ok'
    except requests.HTTPError as e:
        code = getattr(getattr(e, 'response', None), 'status_code', None)
        if coins and code == 409:
            return 'dup'
        print(f'[Admin Send] {e}', flush=True)
        return 'fail'
    except Exception as e:
        print(f'[Admin Send] {e}', flush=True)
        return 'fail'


def _send_history_read():
    rows = sb_select('app_settings', {'select': 'value', 'key': f'eq.{SEND_HISTORY_KEY}', 'limit': '1'})
    v = rows[0].get('value') if rows else []
    return v if isinstance(v, list) else []


def _send_history_apply(batch, create, stat, done):
    """Best effort: isivunje kutuma ikishindwa."""
    try:
        items = _send_history_read()
        cur = next((x for x in items if x.get('id') == batch), None)
        if cur is None:
            if not create:
                return
            cur = dict(create, id=batch, at=now_ms(), sent=0, failed=0, dup=0, done=False)
            items.insert(0, cur)
        for k in ('sent', 'failed', 'dup'):
            cur[k] = int(cur.get(k) or 0) + int(stat.get(k) or 0)
        if done:
            cur['done'] = True
        save_setting(SEND_HISTORY_KEY, items[:40])
    except Exception as e:
        print(f'[Send history] {e}', flush=True)


@app.route('/api/admin/send/count', methods=['POST'])
@require_auth
@require_admin
def admin_send_count():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'admin_send_count:{g.user_id}', 120, 60):
        return too_many_requests()
    try:
        mode, segment, ids = _send_audience_cfg(get_json_dict())
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    try:
        if mode == 'users':
            return jsonify({'count': len(ids)})
        keep = _send_keep(segment)
        rows = sb_select_all('users', {'select': 'id,created_at', 'is_blocked': 'eq.false'})
        return jsonify({'count': sum(1 for u in rows if u['id'] != g.user_id and keep(u))})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kuhesabu walengwa.')


@app.route('/api/admin/send/history', methods=['GET'])
@require_auth
@require_admin
def admin_send_history():
    try:
        return jsonify({'items': _send_history_read()[:40]})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kusoma historia.')


@app.route('/api/admin/send', methods=['POST'])
@require_auth
@require_admin
def admin_send():
    """Kipande kimoja cha kutuma. Client inarudia na afterId = nextAfterId hadi done=true."""
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    if rate_limited(f'admin_send:{g.user_id}', 1500, 3600):
        return too_many_requests()
    d = get_json_dict()
    try:
        mode, segment, ids = _send_audience_cfg(d)
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    try:
        after = max(0, int(d.get('afterId') or 0))
        coins = int(d.get('coins') or 0)
        total = max(0, int(d.get('total') or 0))
    except (TypeError, ValueError):
        return jsonify({'error': 'Taarifa si sahihi.'}), 400
    if not 0 <= coins <= SEND_GIFT_MAX:
        return jsonify({'error': f'Coins ziwe 0 hadi {SEND_GIFT_MAX}.'}), 400
    body, _img, err = _chat_payload(d.get('body'), None)
    if err:
        return jsonify({'error': err}), 400
    if not body and not coins:
        return jsonify({'error': 'Andika ujumbe au weka coins.'}), 400
    if d.get('confirm') is not True:
        return jsonify({'error': 'Thibitisha kwanza.'}), 400
    batch = re.sub(r'[^a-z0-9]', '', str(d.get('batchId') or '').lower())[:24]
    if len(batch) < 8:
        return jsonify({'error': 'batchId si sahihi.'}), 400
    reason = ('Zawadi: ' + (clean_text(d.get('reason'), 60) or 'kutoka KarataPro'))[:80]
    try:
        admin_id = g.user_id
        rows, nxt, done = _send_next_chunk(mode, segment, ids, after, SEND_CHUNK, admin_id)
        results = []
        if rows:
            with ThreadPoolExecutor(max_workers=8) as pool:
                results = list(pool.map(lambda u: _send_to_user(u, body, coins, reason, batch, admin_id), rows))
        okids = [int(u['id']) for u, r in zip(rows, results) if r == 'ok']
        title = f'🎁 Umepewa coins {coins}' if coins else '💬 Ujumbe kutoka KarataPro'
        preview = _chat_preview(body.replace('{jina}', 'rafiki'), False) or 'Fungua app uone zawadi yako.'
        for i in range(0, len(okids), 10):
            push_notify_user_ids(okids[i:i + 10], title, preview, '/?view=chat')
        stat = {'sent': results.count('ok'), 'dup': results.count('dup'), 'failed': results.count('fail')}
        _send_history_apply(batch, {
            'kind': 'both' if (coins and body) else ('gift' if coins else 'message'),
            'audience': clean_text(d.get('audienceLabel'), 60) or 'Walengwa', 'total': total, 'coins': coins,
            'text': body[:140],
        } if after == 0 else None, stat, done)
        return jsonify({'ok': True, 'processed': len(rows), **stat, 'done': done, 'nextAfterId': None if done else nxt})
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        return _admin_db_error(e, 'Imeshindwa kutuma. Bonyeza Endelea kujaribu tena.')


@app.route('/api/auth/delete-account', methods=['POST'])
def api_delete_account():
    """Permanent account + data deletion. Works logged in (in-app) or logged out (public
    /delete-account page required by Google Play): identifier + password prove ownership."""
    data = get_json_dict()
    identifier = str(data.get('identifier') or '').strip().lower()[:254]
    password = str(data.get('password', ''))
    if data.get('confirm') is not True:
        return jsonify({'error': 'Thibitisha kwanza kuwa unataka kufuta akaunti.'}), 400
    if len(password) > MAX_PASSWORD_LEN:
        password = ''
    id_key, ip_key = f'delete:id:{identifier}', f'delete:ip:{client_ip()}'
    if rl_count(id_key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL or rl_count(ip_key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_IP:
        return too_many_requests('Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.')
    try:
        row = find_user_by_identifier(identifier)
        ok = verify_password(password, row['password_hash'] if row else DUMMY_PASSWORD_HASH)
        if not row or not ok:
            rl_record(id_key)
            rl_record(ip_key)
            return jsonify({'error': 'Namba/barua pepe au nenosiri si sahihi.'}), 401
        if is_admin_row(row):
            return jsonify({'error': 'Akaunti ya admin haiwezi kufutwa hapa.'}), 403
        # payments/generations zinabaki (user_id -> NULL) kwa hesabu za biashara; hapa tunafuta jina na namba ya simu kwenye rekodi hizo.
        # device_claims keep only an anonymous record (user_id -> NULL) to stop free-coin abuse.
        did = int(row["id"])
        sb_delete('users', {'id': f'eq.{did}'})
        for tbl, blank in (('payments', {'user_name': '', 'phone_number': ''}), ('generations', {'user_name': ''})):
            try:
                sb_update(tbl, {'deleted_user_id': f'eq.{did}'}, blank)
            except Exception as e:
                print(f'[Delete Account] anonymize {tbl} user {did}: {e}', flush=True)
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Delete Account Error] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kufuta akaunti. Tafadhali jaribu tena au wasiliana na msaada.'}), 500
    rl_reset(id_key)
    resp = jsonify({'ok': True, 'message': 'Akaunti yako na data zimefutwa.'})
    clear_session_cookie(resp)
    return resp


def _page_cached(resp):
    # HTML ya app haibadiliki kwa kila mtumiaji: CDN ya Vercel iihifadhi dakika 10 (na ioneshe ya zamani wakati inasasisha).
    # Hii inazuia kila ziara kupita kwenye function ya Python (ndiyo inayojaza "Fast Origin Transfer").
    resp.headers['Cache-Control'] = 'public, max-age=0, must-revalidate, s-maxage=600, stale-while-revalidate=86400'
    return resp


@app.route('/delete-account')
@app.route('/futa-akaunti')
def delete_account_page():
    # Public URL for Google Play "Data safety -> account deletion" (same app, opens the deletion form).
    return _page_cached(send_from_directory('.', 'index.html'))


@app.route('/sw.js')
def service_worker():
    # Must be served from the site root (scope "/") and must never be cached by the browser/CDN,
    # otherwise users would not receive service-worker updates.
    resp = send_from_directory('.', 'sw.js', mimetype='application/javascript')
    resp.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    resp.headers['Service-Worker-Allowed'] = '/'
    return resp


@app.route('/manifest.webmanifest')
def web_manifest():
    resp = send_from_directory('.', 'manifest.webmanifest', mimetype='application/manifest+json')
    resp.headers['Cache-Control'] = 'public, max-age=3600'
    return resp


@app.route('/')
def index():
    return _page_cached(send_from_directory('.', 'index.html'))


@app.route('/api/packages', methods=['GET'])
def api_packages():
    st = get_settings()
    auth = request.headers.get('Authorization', '')
    token = auth[7:].strip() if auth.startswith('Bearer ') else (request.cookies.get(SESSION_COOKIE_NAME, '') or '')
    verified = verify_token_full(token) if token else None
    uid = int(verified[0]) if verified else None
    offers = eligible_offers(st, uid)
    eff = effective_packages(st, uid, offers)
    supabase_ready = bool(
        os.environ.get('SUPABASE_URL', '').strip()
        and (
            os.environ.get('SUPABASE_SERVICE_ROLE_KEY', '').strip()
            or os.environ.get('SUPABASE_SECRET_KEY', '').strip()
        )
    )
    return jsonify(
        {
            'generationCost': GENERATION_COIN_COST,
            'costs': generation_costs(st),
            'freeSignupCoins': FREE_SIGNUP_COINS,
            'packages': eff,
            'offer': public_offer(st, offers),
            'serverNow': now_ms(),
            'contact': get_contact_config(),
            'dalipayConfigured': bool(
                get_dalipay_config()['secret_key']
                and get_dalipay_config()['public_key']
            ),
            'supabaseConfigured': supabase_ready,
        }
    )


@app.route('/api/auth/register', methods=['POST'])
def api_register():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403

    data = get_json_dict()
    if rate_limited(f'register:ip:{client_ip()}', 10, 60 * 60):
        return too_many_requests('Usajili mwingi mno kutoka mtandao huu. Jaribu tena baadaye.')

    full_name = clean_text(data.get('fullName', ''), 100)
    email = str(data.get('email', '')).strip().lower()
    phone_n = normalize_phone_tz(str(data.get('phone', ''))[:32])
    phone = to_local_tz_phone(phone_n) if phone_n else ''
    password = str(data.get('password', ''))
    device_id = sanitize_identifier(data.get('deviceId') or data.get('device_id') or '')

    if not phone_n:
        return jsonify({'error': 'Weka namba sahihi ya simu ya Tanzania (mfano 0754123456).'}), 400
    if len(full_name) < 2:   # jina si lazima: tunatumia tarakimu za mwisho za simu
        full_name = 'Mteja ' + phone_n[-4:]
    if email and (len(email) > 254 or not EMAIL_RE.match(email)):
        return jsonify({'error': 'Barua pepe si sahihi.'}), 400
    if len(password) < MIN_PASSWORD_LEN or len(password) > MAX_PASSWORD_LEN:
        return jsonify({'error': f'Nenosiri liwe na herufi {MIN_PASSWORD_LEN} hadi {MAX_PASSWORD_LEN}.'}), 400

    try:
        if sb_select('users', {'select': 'id', 'phone': f'in.({",".join(phone_variants(phone_n))})', 'limit': '1'}):
            return jsonify({'error': 'Namba hii ya simu tayari imesajiliwa. Tafadhali ingia.'}), 409
        existing_users = bool(email) and sb_select('users', {'select': 'id', 'email': f'eq.{email}', 'limit': '1'})
        if existing_users:
            return jsonify({'error': 'Barua pepe hii tayari imesajiliwa. Tafadhali ingia.'}), 409

        existing_cookie = sanitize_identifier(request.cookies.get(DEVICE_COOKIE_NAME, ''))

        # Check Supabase device_claims for both device_id and persistent browser cookie
        already_claimed = False
        if device_id:
            if sb_select('device_claims', {'select': 'id', 'device_id': f'eq.{device_id}', 'limit': '1'}):
                already_claimed = True
        if not already_claimed and existing_cookie:
            if sb_select('device_claims', {'select': 'id', 'cookie_token': f'eq.{existing_cookie}', 'limit': '1'}):
                already_claimed = True

        inst, inst_token = _current_instant_row()
        if inst:  # alikuwa ameingia na akaunti ya papo hapo: ibaki ile ile (coins, hati na historia vinabaki)
            upd = {'full_name': full_name, 'email': email or None, 'phone': phone, 'password_hash': hash_password(password), 'is_instant': False}
            sb_update('users', {'id': f'eq.{int(inst["id"])}'}, upd)
            inst.update(upd)
            resp = jsonify({'token': inst_token, 'user': sanitize_user(inst), 'bonusAwarded': False,
                            'message': 'Akaunti yako imeboreshwa. Coins na hati zako zote zimebaki.'})
            set_session_cookie(resp, inst_token)
            return resp

        cookie_token = existing_cookie or secrets.token_hex(24)
        starting_coins = 0
        ts = now_ms()
        sid = new_session_id()

        user_row = sb_insert(
            'users',
            {
                'full_name': full_name,
                'email': email or None,
                'phone': phone,
                'password_hash': hash_password(password),
                'coins': starting_coins,
                'unlimited_until': 0,
                'free_bonus_granted': False,
                'session_id': sid,
                'created_at': ts,
            },
        )
        user_id = int(user_row['id'])

        sb_insert(
            'device_claims',
            {
                'device_id': device_id or None,
                'cookie_token': cookie_token,
                'user_id': user_id,
                'created_at': ts,
            },
        )
    except RuntimeError as e:
        return service_unavailable(e)
    except requests.HTTPError as e:
        print(f'[Supabase Register Error] {e}', flush=True)
        detail = str(e)
        if '23505' in detail or 'duplicate key' in detail:
            return jsonify({'error': 'Barua pepe hii tayari imesajiliwa. Tafadhali ingia.'}), 409
        if verbose_errors():  # developer hints: only shown when VERBOSE_ERRORS=1
            if '42501' in detail or 'permission denied' in detail:
                return jsonify({'error': 'Ruhusa ya Supabase (42501) imekataliwa kwa service_role. Endesha supabase_schema.sql mpya (yenye GRANT ... TO service_role) kwenye SQL Editor.'}), 500
            if '42P01' in detail or 'Could not find the table' in detail:
                return jsonify({'error': 'Majedwali ya Supabase hayajaundwa. Endesha supabase_schema.sql kwenye Supabase SQL Editor.'}), 500
            if '401' in detail or 'Invalid API key' in detail:
                return jsonify({'error': 'SUPABASE_SERVICE_ROLE_KEY si sahihi. Tumia Secret key (sb_secret_...).'}), 500
            return jsonify({'error': f'Tatizo la Supabase: {detail}'}), 500
        return jsonify({'error': 'Imeshindwa kusajili akaunti. Tafadhali jaribu tena baadaye.'}), 500
    except Exception as e:
        print(f'[Register Error] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kusajili akaunti kwenye Supabase.'}), 500

    session_token = sign_token(user_id, sid)
    resp = jsonify(
        {
            'token': session_token,
            'user': sanitize_user(user_row),
            'bonusAwarded': False,
            'message': 'Karibu! Akaunti yako imeundwa. Nunua coins ili uanze kutengeneza hati.',
        }
    )
    resp.status_code = 201
    set_device_cookie(resp, cookie_token)
    set_session_cookie(resp, session_token)
    return resp


_INSTANT_WORDS = ['Simba', 'Tai', 'Chui', 'Twiga', 'Pundamilia', 'Kifaru', 'Tembo', 'Duma', 'Nyati', 'Kiboko', 'Swala', 'Fisi', 'Kobe', 'Mamba',
                  'Ngamia', 'Kuro', 'Korongo', 'Mbuni', 'Pweza', 'Papa', 'Nyangumi', 'Kasuku', 'Bundi', 'Mwewe', 'Sungura', 'Kenge', 'Nyoka', 'Digidigi', 'Kongoni', 'Kipepeo']
_INSTANT_TAGS = ['black', 'big', 'boss', 'king', 'star', 'gold', 'blue', 'red', 'fire', 'cool', 'pro', 'max', 'fast', 'smart', 'hero', 'chief', 'don', 'jr']


def _instant_name() -> str:
    """Mfano: Nyokablack au Dumabig245."""
    name = secrets.choice(_INSTANT_WORDS) + secrets.choice(_INSTANT_TAGS)
    return name + str(10 + secrets.randbelow(990)) if secrets.randbelow(2) else name


def _instant_password() -> str:
    """Mfano: Dutoza17 (silabi tatu zinazotamkika + namba mbili)."""
    word = ''.join(secrets.choice('bdfghjkmnprstvwz') + secrets.choice('aeiou') for _ in range(3))
    return word.capitalize() + str(10 + secrets.randbelow(90))


def _current_instant_row():
    """(mstari, token) wa akaunti ya papo hapo iliyoingia sasa; vinginevyo (None, '')."""
    auth = request.headers.get('Authorization', '')
    token = auth[7:].strip() if auth.startswith('Bearer ') else (request.cookies.get(SESSION_COOKIE_NAME, '') or '')
    v = verify_token_full(token) if token else None
    if not v:
        return None, ''
    rows = sb_select('users', {'select': '*', 'id': f'eq.{v[0]}', 'limit': '1'})
    r = rows[0] if rows else None
    if not r or not r.get('is_instant') or r.get('is_blocked'):
        return None, ''
    if (r.get('session_id') or '') and r['session_id'] != v[1]:
        return None, ''
    return r, token


@app.route('/api/auth/instant', methods=['POST'])
def api_instant():
    """Akaunti ya papo hapo: jina la kuingia (Dumabig245) na nenosiri vinatengenezwa na server."""
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    data = get_json_dict()
    if rate_limited(f'instant:ip:{client_ip()}', 5, 60 * 60):
        return too_many_requests('Akaunti nyingi mno zimefunguliwa kutoka mtandao huu. Jaribu tena baadaye.')
    device_id = sanitize_identifier(data.get('deviceId') or data.get('device_id') or '')
    cookie_token = sanitize_identifier(request.cookies.get(DEVICE_COOKIE_NAME, '')) or secrets.token_hex(24)
    if rate_limited(f'instant:dev:{cookie_token}', 3, 24 * 60 * 60):
        return too_many_requests('Umeshafungua akaunti nyingi leo kwenye kifaa hiki. Ingia kwa ile uliyonayo.')
    raw_pw, ts, sid, user_row, name = _instant_password(), now_ms(), new_session_id(), None, ''
    try:
        for _ in range(8):  # jina likigongana (nadra sana), linajaribiwa tena
            name = _instant_name()
            try:
                user_row = sb_insert('users', {'full_name': name, 'email': None, 'phone': '', 'password_hash': hash_password(raw_pw), 'coins': 0,
                                               'unlimited_until': 0, 'free_bonus_granted': False, 'is_instant': True, 'session_id': sid, 'created_at': ts})
                break
            except requests.HTTPError as e:
                if '23505' in str(e) or 'duplicate key' in str(e):
                    continue
                raise
        if not user_row:
            return jsonify({'error': 'Imeshindwa kutengeneza akaunti. Jaribu tena.'}), 500
        sb_insert('device_claims', {'device_id': device_id or None, 'cookie_token': cookie_token, 'user_id': int(user_row['id']), 'created_at': ts})
    except RuntimeError as e:
        return service_unavailable(e)
    except Exception as e:
        print(f'[Instant Account Error] {e}', flush=True)
        return jsonify({'error': 'Imeshindwa kufungua akaunti ya haraka. Jaribu tena baadaye.'}), 500
    token = sign_token(int(user_row['id']), sid)
    resp = jsonify({'token': token, 'user': sanitize_user(user_row),
                    'credentials': {'username': name, 'password': raw_pw}})
    resp.status_code = 201
    set_device_cookie(resp, cookie_token)
    set_session_cookie(resp, token)
    return resp


@app.route('/api/auth/instant/rename', methods=['POST'])
def api_instant_rename():
    """Jina lingine kwa akaunti mpya ya papo hapo (ndani ya dakika 30 tangu ifunguliwe)."""
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    try:
        row, _ = _current_instant_row()
        if not row or now_ms() - int(row.get('created_at') or 0) > 30 * 60 * 1000:
            return jsonify({'error': 'Huwezi kubadilisha jina kwa sasa.'}), 403
        if rate_limited(f"instant:rename:{row['id']}", 20, 60 * 60):
            return too_many_requests('Umebadilisha jina mara nyingi. Tumia ulilonalo.')
        for _ in range(8):
            name = _instant_name()
            try:
                updated = sb_update('users', {'id': f"eq.{int(row['id'])}", 'is_instant': 'eq.true'}, {'full_name': name})
            except requests.HTTPError as e:
                if '23505' in str(e) or 'duplicate key' in str(e):
                    continue
                raise
            if updated:
                return jsonify({'username': name, 'user': sanitize_user(updated[0])})
            break
    except RuntimeError as e:
        return service_unavailable(e)
    except Exception as e:
        print(f'[Instant Rename Error] {e}', flush=True)
    return jsonify({'error': 'Imeshindwa kubadilisha jina. Jaribu tena.'}), 500


@app.route('/api/auth/login', methods=['POST'])
def api_login():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403

    data = get_json_dict()
    email = str(data.get('identifier') or data.get('email') or '').strip().lower()[:254]
    password = str(data.get('password', ''))
    if len(password) > MAX_PASSWORD_LEN:
        password = ''  # can never match; avoids hashing giant inputs
    device_id = sanitize_identifier(data.get('deviceId') or data.get('device_id') or '')

    email_key = f'login:id:{email}'
    ip_key = f'login:ip:{client_ip()}'
    if (
        rl_count(email_key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL
        or rl_count(ip_key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_IP
    ):
        return too_many_requests('Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.')

    try:
        candidates = find_login_candidates(email)
    except RuntimeError as e:
        return service_unavailable(e)

    # Always run scrypt, even for unknown ids, so response time doesn't reveal which accounts exist.
    if not candidates:
        verify_password(password, DUMMY_PASSWORD_HASH)
    # akaunti ya papo hapo: herufi ndogo/kubwa zisimsumbue (nenosiri la zamani XXXXX-XXXXX bado linakubaliwa)
    bare = re.sub(r'[\s-]', '', password)
    alts = {bare.upper(), bare.capitalize()} - {password}
    matches = [row for row in candidates if verify_password(password, row['password_hash']) or (row.get('is_instant') and any(verify_password(p, row['password_hash']) for p in alts))]
    if not matches:
        rl_record(email_key)
        rl_record(ip_key)
        return jsonify({'error': 'Jina/namba ya simu/barua pepe au nenosiri si sahihi.'}), 401
    if len(matches) > 1:
        return jsonify({'error': 'Majina yanafanana na nenosiri ni lile lile. Tafadhali ingia kwa namba ya simu au barua pepe.'}), 409
    user_row = matches[0]
    rl_reset(email_key)
    if user_row.get('is_blocked'):
        return jsonify({'error': 'Akaunti yako imezuiwa. Tafadhali wasiliana na msaada.'}), 403

    mt = maintenance_global()
    if mt['on'] and not is_admin_row(user_row):
        return maintenance_all_reply(mt)

    cookie_token = sanitize_identifier(request.cookies.get(DEVICE_COOKIE_NAME, '')) or secrets.token_hex(24)
    if device_id:
        existing_dev = sb_select('device_claims', {'select': 'id', 'device_id': f'eq.{device_id}', 'limit': '1'})
        if not existing_dev:
            sb_insert(
                'device_claims',
                {
                    'device_id': device_id,
                    'cookie_token': cookie_token,
                    'user_id': int(user_row['id']),
                    'created_at': now_ms(),
                },
            )

    sid = new_session_id()
    try:
        set_user_session(int(user_row['id']), sid)   # kicks any other device off this account
    except RuntimeError as e:
        return service_unavailable(e)
    track_login(user_row)
    session_token = sign_token(int(user_row['id']), sid)
    resp = jsonify({'token': session_token, 'user': sanitize_user(user_row)})
    set_device_cookie(resp, cookie_token)
    set_session_cookie(resp, session_token)
    return resp


@app.route('/api/auth/logout', methods=['POST'])
def api_logout():
    if not verify_same_origin():
        return jsonify({'error': 'Invalid request origin.'}), 403
    resp = jsonify({'ok': True})
    clear_session_cookie(resp)
    return resp


@app.route('/api/auth/ping', methods=['GET'])
@require_auth
def api_ping():
    """Cheap check used by the app to notice quickly that the account was opened on another device."""
    return jsonify({'ok': True})


@app.route('/api/auth/me', methods=['GET'])
@require_auth
def api_me():
    try:
        rows = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})
        if not rows:
            return jsonify({'error': 'Akaunti haipatikani.'}), 404
        user_row = rows[0]

        payments = sb_select(
            'payments',
            {
                'select': 'reference,package_label,amount_tzs,coins_awarded,unlimited_days,phone_number,status,created_at,completed_at',
                'user_id': f'eq.{g.user_id}',
                'order': 'created_at.desc',
                'limit': '20',
            },
        )
        generations = sb_select(
            'generations',
            {
                'select': 'id,doc_type,doc_label,coins_spent,created_at',
                'user_id': f'eq.{g.user_id}',
                'order': 'created_at.desc',
                'limit': '20',
            },
        )
        return jsonify({'user': sanitize_user(user_row), 'payments': payments, 'generations': generations})
    except RuntimeError as e:
        return service_unavailable(e)


@app.route('/api/documents/generate', methods=['POST'])
@require_auth
def api_generate_document():
    data = get_json_dict()
    doc_type = data.get('docType')
    if doc_type not in MAINTENANCE_SERVICES:
        return jsonify({'error': 'Aina ya hati si sahihi.'}), 400

    if rate_limited(f'generate:user:{g.user_id}', 30, 60):
        return too_many_requests()

    default_label = 'NIDA Copy' if doc_type == 'nida' else MAINTENANCE_SERVICES[doc_type]
    doc_label = clean_text(data.get('docLabel') or default_label, 120) or default_label
    if g.is_admin:
        # Admin anatumia huduma zote BURE: hakuna coin zinazokatwa, wala hati haihesabiwi kwenye takwimu za watumiaji.
        try:
            rows = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})
        except RuntimeError as e:
            return service_unavailable(e)
        if not rows:
            return jsonify({'error': 'Akaunti haipatikani.'}), 404
        return jsonify({'ok': True, 'coinsSpent': 0, 'user': sanitize_user(rows[0]),
                        'message': 'Admin: huduma hii ni BURE (coin 0 zimekatwa).'})
    if maintenance_state(get_settings(fresh=True))[doc_type]:
        return maintenance_reply(doc_type)
    try:
        st_now = get_settings(fresh=True)
        base_cost = generation_costs(st_now)[doc_type]
        try:
            ev = event_gift_for(g.user_id, st_now, kinds=('free', 'discount'))   # Zawadi ya tukio (Christmas, Mwaka Mpya...)
        except Exception as ex:                                                  # tukio likikwama, kata bei ya kawaida
            print(f'[Events] {ex}', flush=True)
            ev = None
        cost = event_cost(base_cost, ev['gift']) if ev else base_cost
        result = sb_rpc(
            'deduct_generation_coins',
            {
                'p_user_id': g.user_id,
                'p_doc_type': doc_type,
                'p_doc_label': doc_label,
                'p_cost': cost,
                'p_now_ms': now_ms(),
            },
        )
        if not result.get('ok'):
            return jsonify({'error': result.get('error', 'Salio halitoshi.')}), int(result.get('status_code', 402))

        spent = int(result.get('coins_spent', 0))
        is_unlimited = bool(result.get('is_unlimited', False))
        event_message = ''
        if ev and ev['gift']['type'] == 'free':
            event_message = f"Zawadi ya {ev['name']} {ev['emoji']}: huduma hii ni BURE leo (coin 0 zimekatwa)."
        elif ev and cost < base_cost:
            event_message = f"Zawadi ya {ev['name']} {ev['emoji']}: punguzo la {int(ev['gift']['value'])}% (coin {spent} zimekatwa)."
        return jsonify(
            {
                'ok': True,
                'coinsSpent': spent,
                'user': sanitize_user(result['user']),
                'message': event_message if event_message else ('Unlimited inafanya kazi (coin 0 zimekatwa).' if is_unlimited else f'Coin {spent} zimekatwa kwa mafanikio.'),
            }
        )
    except RuntimeError as e:
        return service_unavailable(e)
    except Exception:
        return jsonify({'error': 'Hitilafu imetokea wakati wa kukata coin.'}), 500



@app.route('/api/nida-photo', methods=['POST'])
@require_auth
def api_nida_photo():
    """Proxy salama kwenda NIDA Photo API. Funguo zinabaki kwenye server."""
    if not g.is_admin and maintenance_state(get_settings(fresh=True))['nida']:
        return maintenance_reply('nida')

    data = get_json_dict()
    nida = str(data.get('nida') or data.get('nidaNumber') or '').strip()
    # Ruhusu herufi na dash kisha toa non-digits
    nida_digits = ''.join(ch for ch in nida if ch.isdigit())
    if len(nida_digits) != 20:
        return jsonify({'ok': False, 'error': 'Namba ya NIDA si sahihi. Lazima iwe tarakimu 20.'}), 400

    if rate_limited(f'nida-photo:user:{g.user_id}', 8, 60):
        return too_many_requests('Umefanya maombi mengi ya picha. Subiri kidogo.')

    api_url = get_setting('NIDA_PHOTO_API_URL') or 'https://nida-photo.up.railway.app/api/v1/nida-photo'
    api_key = get_setting('NIDA_PHOTO_API_KEY')
    system_id = get_setting('NIDA_PHOTO_SYSTEM_ID')

    if not api_key:
        return jsonify({'ok': False, 'error': 'NIDA Photo API haijasanidiwa kwenye server (NIDA_PHOTO_API_KEY).'}), 503

    req_headers = {
        'Content-Type': 'application/json',
        'X-API-Key': api_key,
    }
    if system_id:
        req_headers['X-System-Id'] = system_id

    try:
        r = requests.post(
            api_url,
            headers=req_headers,
            json={'nida': nida_digits},
            timeout=180,
        )
    except requests.Timeout:
        return jsonify({'ok': False, 'error': 'Muda umeisha. Jaribu tena (picha inaweza kuchukua dakika 2–3).'}), 504
    except requests.RequestException:
        return jsonify({'ok': False, 'error': 'Imeshindikana kuwasiliana na NIDA Photo API.'}), 502

    try:
        payload = r.json()
    except Exception:
        return jsonify({'ok': False, 'error': 'Jibu la API si sahihi.'}), 502

    if r.status_code == 200 and payload.get('ok'):
        photo = payload.get('photo') or {}
        b64 = (
            photo.get('rawBase64')
            or photo.get('base64Png')
            or photo.get('base64')
            or photo.get('data')
            or payload.get('rawBase64')
            or payload.get('base64Png')
            or ''
        )
        if isinstance(b64, (bytes, bytearray)):
            import base64 as _b64
            b64 = _b64.b64encode(b64).decode('ascii')
        b64 = str(b64 or '').strip()
        # Strip data-URL prefix if upstream included it
        if b64.lower().startswith('data:') and ',' in b64:
            b64 = b64.split(',', 1)[1].strip()
        b64 = ''.join(b64.split())  # remove whitespace/newlines
        if not b64:
            return jsonify({'ok': False, 'error': 'API haikurudisha data ya picha.'}), 502
        out = {
            'ok': True,
            'nida': payload.get('nida', nida_digits),
            'photo': {
                'filename': photo.get('filename') or (nida_digits + '.png'),
                'base64Png': b64,
                'dataUrl': 'data:image/png;base64,' + b64,
            },
        }
        if payload.get('quota') is not None:
            out['quota'] = payload.get('quota')
        return jsonify(out)

    error_map = {
        400: 'Namba ya NIDA haipo au si sahihi.',
        401: 'Funguo ya API si sahihi (wasiliana na admin).',
        403: 'System ID si sahihi au funguo inatumika mahali pengine.' if system_id else 'Ruhusa imekataliwa au kikomo kimefikiwa.',
        422: 'Hakuna picha kwa namba hiyo ya NIDA.',
        429: 'Maombi mengi mno au kikomo cha leo kimefikiwa. Subiri kidogo.',
    }
    msg = error_map.get(r.status_code) or payload.get('error') or ('Hitilafu %s' % r.status_code)
    status = r.status_code if r.status_code >= 400 else 502
    return jsonify({'ok': False, 'error': msg}), status


@app.route('/api/payments/dalipay/initiate', methods=['POST'])
@require_auth
def api_dalipay_initiate():
    data = get_json_dict()
    package_id = str(data.get('packageId', ''))[:50]
    phone_clean = normalize_phone_tz(str(data.get('phoneNumber', ''))[:32])
    if not phone_clean:
        return jsonify({'error': 'Weka namba sahihi ya simu ya Tanzania (mfano 0754123456).'}), 400

    pkg = next((x for x in effective_packages(get_settings(fresh=True), int(g.user_id)) if x['id'] == package_id), None)
    if not pkg:
        return jsonify({'error': 'Kifurushi kilichochaguliwa hakipo.'}), 400

    # Zuia malipo mawili kwa wakati mmoja: kama kuna ombi linalosubiri la sekunde 60 zilizopita, usitume jipya.
    PENDING_WINDOW_MS = 60000
    try:
        live = sb_select('payments', {'select': 'reference,created_at', 'user_id': f'eq.{g.user_id}',
                                      'status': 'eq.pending', 'created_at': f'gt.{now_ms() - PENDING_WINDOW_MS}',
                                      'order': 'created_at.desc', 'limit': '1'})
    except Exception:
        live = []
    if live:
        left = max(5000, PENDING_WINDOW_MS - (now_ms() - int(live[0].get('created_at') or 0)))
        return jsonify({'error': 'Una ombi la malipo linalosubiri. Angalia simu yako na uweke PIN, usibonyeze tena.',
                        'reference': live[0]['reference'], 'retryAfterMs': left}), 409
    # Each request sends a USSD push to a phone: limit per user and per phone number.
    if rate_limited(f'pay:user:{g.user_id}', 5, 10 * 60) or rate_limited(f'pay:phone:{phone_clean}', 3, 10 * 60):
        return too_many_requests('Umejaribu malipo mara nyingi. Subiri dakika chache kisha ujaribu tena.')

    amount_tzs = pkg['amountTzs']
    coins_awarded = pkg['coins']
    unlimited_days = pkg['unlimitedDays']
    package_label = pkg['label']

    dp = get_dalipay_config()
    public_key, secret_key = dp['public_key'], dp['secret_key']
    _, collections_url = resolve_dalipay_urls(dp)

    if not public_key or not secret_key:
        print('[Config] DALIPAY_PUBLIC_KEY / DALIPAY_SECRET_KEY hazijawekwa.', flush=True)
        return (
            jsonify(
                {
                    'error': 'Malipo hayapatikani kwa sasa. Tafadhali jaribu tena baadaye.'
                }
            ),
            503,
        )

    # Dalipay external_id max length is 30 chars
    reference = f'DP-{now_ms()}-{secrets.token_hex(4).upper()}'[:30]
    provider = resolve_dalipay_provider(str(data.get('provider') or ''), phone_clean)
    local_account = to_local_tz_phone(phone_clean)

    customer_name = ''
    try:
        u_rows = sb_select('users', {'select': 'full_name', 'id': f'eq.{g.user_id}', 'limit': '1'})
        if u_rows:
            customer_name = str(u_rows[0].get('full_name') or '').strip()[:100]
    except Exception:
        customer_name = ''

    try:
        sb_insert(
            'payments',
            {
                'reference': reference,
                'user_id': g.user_id,
                'package_id': f"{package_id}@{pkg['offerId']}" if pkg.get('offerId') else package_id,
                'package_label': package_label,
                'amount_tzs': amount_tzs,
                'coins_awarded': coins_awarded,
                'unlimited_days': unlimited_days,
                'phone_number': phone_clean,
                'status': 'pending',
                'created_at': now_ms(),
            },
        )
    except RuntimeError as e:
        return service_unavailable(e)

    payload_body = {
        'account_number': local_account,
        'amount': amount_tzs,
        'currency': 'TZS',
        'provider': provider,
        'external_id': reference,
    }
    if customer_name:
        payload_body['customer_name'] = customer_name

    try:
        resp = requests.post(
            collections_url,
            headers={
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-Public-Key': public_key,
                'X-Secret-Key': secret_key,
            },
            json=payload_body,
            timeout=20,
        )
        res_json = resp.json() if resp.content else {}
        nested_data = res_json.get('data') if isinstance(res_json.get('data'), dict) else {}

        if not resp.ok or res_json.get('success') is False:
            sb_update('payments', {'reference': f'eq.{reference}', 'status': 'eq.pending'}, {'status': 'failed'})
            print(f'[Dalipay] request rejected ({resp.status_code}): {str(res_json.get("message") or "")[:200]}', flush=True)
            return jsonify({'error': 'Ombi la malipo limekataliwa. Tafadhali jaribu tena.', 'reference': reference}), 502

        provider_ref = str(
            nested_data.get('uuid')
            or nested_data.get('reference')
            or res_json.get('uuid')
            or res_json.get('transaction_id')
            or res_json.get('id')
            or ''
        )
        provider_ref = sanitize_identifier(provider_ref)
        if provider_ref:
            sb_update('payments', {'reference': f'eq.{reference}'}, {'provider_ref': provider_ref})

        upstream_status = str(nested_data.get('status') or res_json.get('status') or '').lower()
        if upstream_status in ('success', 'succeeded', 'completed', 'paid'):
            sb_rpc(
                'settle_dalipay_payment',
                {'p_reference': reference, 'p_provider_ref': provider_ref, 'p_now_ms': now_ms()},
            )
            user_rows = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})
            return jsonify(
                {
                    'ok': True,
                    'reference': reference,
                    'status': 'completed',
                    'amountTzs': amount_tzs,
                    'packageLabel': package_label,
                    'user': sanitize_user(user_rows[0]) if user_rows else None,
                    'message': 'Malipo yamethibitishwa! Salio lako limesasishwa.',
                }
            )

        return jsonify(
            {
                'ok': True,
                'reference': reference,
                'status': 'pending',
                'amountTzs': amount_tzs,
                'packageLabel': package_label,
                'message': 'Ombi la malipo limetumwa kwenye simu yako. Weka PIN kukamilisha.',
            }
        )
    except Exception:
        app.logger.exception('Dalipay initiate failed')
        sb_update('payments', {'reference': f'eq.{reference}', 'status': 'eq.pending'}, {'status': 'failed'})
        return jsonify({'error': 'Imeshindwa kuwasiliana na mfumo wa malipo.', 'reference': reference}), 502


PAY_OK_STATES = ('success', 'succeeded', 'completed', 'paid')
PAY_FAIL_STATES = ('failed', 'cancelled', 'canceled', 'expired', 'rejected', 'declined', 'timeout', 'timed_out')


def sync_dalipay_payment(payment, dp, timeout=8):
    """Uliza Dalipay hali ya muamala unaosubiri. Inarudisha 'completed', 'failed', 'pending' au 'error'."""
    reference = payment.get('reference')
    provider_ref = sanitize_identifier(str(payment.get('provider_ref') or ''))  # goes into a URL path
    if not (provider_ref and dp['public_key'] and dp['secret_key']):
        return 'pending'
    try:
        base_url, _ = resolve_dalipay_urls(dp)
        resp = requests.get(
            f'{base_url}/api/v1/collections/{provider_ref}/status',
            headers={'Accept': 'application/json', 'X-Public-Key': dp['public_key'], 'X-Secret-Key': dp['secret_key']},
            timeout=timeout,
        )
        if not resp.ok or not resp.content:
            return 'error'
        body = resp.json()
        nested = body.get('data') if isinstance(body.get('data'), dict) else {}
        state = str(nested.get('status') or body.get('status') or '').lower()
        if state in PAY_OK_STATES:
            res = sb_rpc('settle_dalipay_payment', {'p_reference': reference, 'p_provider_ref': provider_ref, 'p_now_ms': now_ms()})
            return 'completed' if isinstance(res, dict) and res.get('ok') else 'error'
        if state in PAY_FAIL_STATES:
            sb_update('payments', {'reference': f'eq.{reference}', 'status': 'eq.pending'}, {'status': 'failed'})
            return 'failed'
        return 'pending'
    except Exception as ex:
        print(f'[Dalipay] status check failed: {ex}', flush=True)
        return 'error'


def reconcile_pending_payments(user_id=None, limit=16):
    """Hakiki miamala inayosubiri ya siku 7 zilizopita (kwa makundi, ili isizidi muda wa serverless)."""
    params = {'select': 'reference,provider_ref', 'status': 'eq.pending',
              'created_at': f'gt.{now_ms() - 7 * DAY_MS}', 'order': 'created_at.desc', 'limit': str(limit)}
    if user_id is not None:
        params['user_id'] = f'eq.{user_id}'
    rows = sb_select('payments', params)
    out = {'checked': 0, 'completed': 0, 'failed': 0, 'pending': 0, 'error': 0, 'noRef': 0}
    todo = [r for r in rows if r.get('provider_ref')]
    out['noRef'] = len(rows) - len(todo)
    dp = get_dalipay_config()
    for state in _pool.map(lambda r: sync_dalipay_payment(r, dp, timeout=6), todo):
        out['checked'] += 1
        out[state] += 1
    return out


@app.route('/api/payments/reconcile', methods=['POST'])
@require_auth
def api_reconcile_mine():
    if rate_limited(f'reconcile:user:{g.user_id}', 6, 10 * 60):
        return too_many_requests()
    try:
        return jsonify(reconcile_pending_payments(int(g.user_id), limit=5))
    except (RuntimeError, requests.RequestException) as e:
        return service_unavailable(e)


@app.route('/api/admin/payments/reconcile', methods=['POST'])
@require_auth
@require_admin
def admin_reconcile():
    try:
        return jsonify(reconcile_pending_payments())
    except (RuntimeError, requests.RequestException) as e:
        return service_unavailable(e)


@app.route('/api/payments/status/<reference>', methods=['GET'])
@require_auth
def api_payment_status(reference):
    reference = sanitize_identifier(reference)
    if not reference:
        return jsonify({'error': 'Muamala haupatikani.'}), 404
    try:
        payments = sb_select(
            'payments',
            {'select': '*', 'reference': f'eq.{reference}', 'user_id': f'eq.{g.user_id}', 'limit': '1'},
        )
        if not payments:
            return jsonify({'error': 'Muamala haupatikani.'}), 404
        payment = payments[0]

        if payment.get('status') == 'pending':
            state = sync_dalipay_payment(payment, get_dalipay_config())
            if state in ('completed', 'failed'):
                payment['status'] = state

        user_row = sb_select('users', {'select': '*', 'id': f'eq.{g.user_id}', 'limit': '1'})[0]
        return jsonify(
            {
                'reference': payment['reference'],
                'status': payment['status'],
                'packageLabel': payment['package_label'],
                'amountTzs': int(payment['amount_tzs']),
                'user': sanitize_user(user_row),
            }
        )
    except RuntimeError as e:
        return service_unavailable(e)


def _handle_dalipay_webhook():
    callback_secret = get_dalipay_config()['callback_secret']
    if not callback_secret:
        print('[Config] DALIPAY_CALLBACK_SECRET haijawekwa; webhook imekataliwa.', flush=True)
        return jsonify({'error': 'Webhook not available.'}), 503

    raw_body = request.get_data()
    sig_header = (
        request.headers.get('X-Dalipay-Signature')
        or request.headers.get('X-Webhook-Signature')
        or request.headers.get('X-Signature')
        or ''
    ).strip()

    if not raw_body or not sig_header:
        return jsonify({'error': 'Missing webhook signature.'}), 401

    cleaned_sig = sig_header[7:] if sig_header.lower().startswith('sha256=') else sig_header
    expected_hex = hmac.new(callback_secret.encode('utf-8'), raw_body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(cleaned_sig.lower().encode('utf-8'), expected_hex.encode('utf-8')):
        return jsonify({'error': 'Invalid webhook signature.'}), 401

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        payload = {}
    event_data = payload.get('data') if isinstance(payload.get('data'), dict) else {}
    reference = sanitize_identifier(
        event_data.get('external_id')
        or payload.get('external_id')
        or payload.get('reference')
        or payload.get('order_id')
        or payload.get('merchant_reference')
        or ''
    )
    status_raw = str(event_data.get('status') or payload.get('status') or payload.get('event') or '').lower()
    provider_ref = str(
        event_data.get('uuid')
        or event_data.get('reference')
        or payload.get('transaction_id')
        or payload.get('id')
        or ''
    )
    provider_ref = sanitize_identifier(provider_ref)

    if not reference:
        return jsonify({'error': 'Missing payment reference.'}), 400

    if status_raw in PAY_OK_STATES + ('payment.success', 'collection.success'):
        res = sb_rpc(
            'settle_dalipay_payment',
            {'p_reference': reference, 'p_provider_ref': provider_ref, 'p_now_ms': now_ms()},
        )
        if not isinstance(res, dict) or not res.get('ok'):
            err = res.get('error', 'Settlement failed') if isinstance(res, dict) else 'Settlement failed'
            code = int(res.get('status_code', 404)) if isinstance(res, dict) else 500
            return jsonify({'error': err}), code
        return jsonify({'received': True, 'status': 'completed'})

    if status_raw in PAY_FAIL_STATES + ('payment.failed', 'collection.failed', 'payment.rejected', 'collection.rejected'):
        sb_update('payments', {'reference': f'eq.{reference}', 'status': 'eq.pending'}, {'status': 'failed'})
        return jsonify({'received': True, 'status': 'failed'})

    return jsonify({'received': True, 'status': status_raw or 'ignored'})


@app.route('/api/payments/dalipay/webhook', methods=['POST'])
@app.route('/api/payments/dalipay/callback', methods=['POST'])
def api_dalipay_webhook():
    try:
        return _handle_dalipay_webhook()
    except Exception:
        app.logger.exception('Dalipay webhook failed')
        return jsonify({'error': 'Webhook processing failed.'}), 500


ALLOWED_STATIC_EXT = {
    '.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.txt',
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico',
    '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.mp4', '.webm', '.wav', '.ogg',
    '.wasm', '.tflite', '.onnx',
}
mimetypes.add_type('application/wasm', '.wasm')
mimetypes.add_type('application/octet-stream', '.tflite')
mimetypes.add_type('application/octet-stream', '.onnx')


@app.route('/nida')
@app.route('/nida/')
def nida_app():
    return _page_cached(send_from_directory('nida', 'index.html'))

BLOCKED_STATIC_NAMES = {
    'app.py', 'server.js', 'vercel.json', 'package.json', 'package-lock.json',
    'bun.lock', 'metadata.json', 'requirements.txt', 'node_modules', '__pycache__',
    'venv', '.venv', 'api', 'pages',
}


@app.route('/logos/<filename>')
def logo_alias(filename):
    if not filename or '/' in filename or '\\' in filename or filename.startswith('.') or filename == '..':
        abort(404)
    logo_dir = os.path.join(app.root_path, 'Logo')
    full_path = os.path.realpath(os.path.join(logo_dir, filename))
    if not full_path.startswith(os.path.realpath(logo_dir) + os.sep) or not os.path.isfile(full_path):
        abort(404)
    resp = send_from_directory(logo_dir, filename)
    resp.headers['Cache-Control'] = 'public, max-age=86400, s-maxage=31536000'
    return resp


APK_FILE = 'karatapro.apk'


@app.route('/app/karatapro.apk')
@app.route('/app/malimi-copy.apk')
@app.route('/download-app')
def download_apk():
    # APK ya app: inatolewa kama attachment ili simu ipakue moja kwa moja (si kuifungua kwenye tab)
    if not os.path.isfile(os.path.join(app.root_path, 'downloads', APK_FILE)):
        abort(404)
    resp = send_from_directory(
        'downloads', APK_FILE,
        mimetype='application/vnd.android.package-archive',
        as_attachment=True, download_name='KarataPro.apk',
    )
    resp.headers['Cache-Control'] = 'public, max-age=300, s-maxage=86400'
    return resp


@app.route('/pakua')
@app.route('/download')
@app.route('/app')
def download_page():
    # Ukurasa wa kupakua app (link ya kushare): https://your-domain/pakua
    # Button ya "PAKUA" inaita /download-app ambayo inatoa APK moja kwa moja.
    try:
        with open(os.path.join(app.root_path, 'pages', 'download.html'), encoding='utf-8') as f:
            html = f.read()
    except OSError:
        abort(404)
    apk_path = os.path.join(app.root_path, 'downloads', APK_FILE)
    size = '%.1f MB' % (os.path.getsize(apk_path) / 1048576.0) if os.path.isfile(apk_path) else ''
    if size == '0.4 MB':
        size = '%d KB' % round(os.path.getsize(apk_path) / 1024.0)
    apk_url = '/app/karatapro.apk' if os.path.isfile(apk_path) else ''
    html = html.replace('{{BASE}}', request.url_root).replace('{{SIZE}}', size or 'Android').replace('{{APK}}', apk_url)
    resp = Response(html, mimetype='text/html')
    resp.headers['Cache-Control'] = 'public, max-age=300'
    return resp


@app.route('/<path:path>')
def static_files(path):
    # Only serve public front-end assets. Never source code, .env, .sql, dotfiles or config.
    parts = [seg for seg in path.replace('\\', '/').split('/') if seg]
    if not parts or any(seg.startswith('.') or seg.lower() in BLOCKED_STATIC_NAMES for seg in parts):
        abort(404)
    if os.path.splitext(parts[-1])[1].lower() not in ALLOWED_STATIC_EXT:
        abort(404)
    ext = os.path.splitext(parts[-1])[1].lower()
    resp = send_from_directory('.', path)
    if parts[0] in ('css', 'js') or ext in ('.js', '.css', '.html'):
        # css/js zina ?v=<toleo> kwenye index.html: zikibadilika link inabadilika.
        resp.headers['Cache-Control'] = ('public, max-age=31536000, immutable'
                                         if request.args.get('v')
                                         else 'public, max-age=0, must-revalidate, s-maxage=3600')
    elif ext in ('.mp3', '.mp4', '.webm', '.wav', '.ogg', '.onnx', '.wasm', '.tflite',
                 '.woff', '.woff2', '.ttf', '.otf'):
        resp.headers['Cache-Control'] = 'public, max-age=2592000, s-maxage=31536000'
    else:   # picha (png/jpg/svg/ico...)
        resp.headers['Cache-Control'] = 'public, max-age=86400, s-maxage=31536000'
    return resp


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=False)

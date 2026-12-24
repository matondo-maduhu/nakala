import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ----------------------------------------------------------------------------
// Load .env if present (never overrides already-set environment variables)
// ----------------------------------------------------------------------------
function loadLocalEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf-8');
    for (const lineRaw of raw.split(/\r?\n/)) {
      const line = lineRaw.trim();
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      const idx = line.indexOf('=');
      const k = line.slice(0, idx).trim();
      let v = line.slice(idx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (k && !(k in process.env)) {
        process.env[k] = v;
      }
    }
  } catch {
    // ignore malformed .env
  }
}

loadLocalEnv();

function resolveSessionSecret() {
  const explicit = (process.env.SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const seed =
    (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim() ||
    (process.env.DALIPAY_SECRET_KEY || '').trim() ||
    (process.env.SUPABASE_SECRET_KEY || '').trim();
  if (seed) {
    return crypto.createHash('sha256').update(`malimi:${seed}`).digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

const envPort = Number(process.env.PORT);
const PORT = envPort && envPort !== 8080 ? envPort : 3000;
const HOST = '0.0.0.0';
const SESSION_SECRET = resolveSessionSecret();
const DEVICE_COOKIE_NAME = 'tra_device_token';
const SESSION_COOKIE_NAME = 'malimi_session';
const parsedDays = Number.parseInt(process.env.SESSION_MAX_AGE_DAYS || '30', 10);
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * Math.max(1, Math.min(365, Number.isFinite(parsedDays) ? parsedDays : 30));

const GENERATION_COIN_COST = 1;
const GENERATION_COSTS = { tin: 1, bl: 2, sticker: 1, nida: 3, cardcopy: 1, wakala: 2, nauli: 1, tozo: 1, passport: 2, sigstamp: 1, idcard: 2 };
const FREE_SIGNUP_COINS = 0;

const DEFAULT_PACKAGES = [
  { id: 'coins_22', label: '22 Coins', amountTzs: 2000, coins: 22, unlimitedDays: 0, category: 'coins', active: true },
  { id: 'coins_55', label: '55 Coins', amountTzs: 5000, coins: 55, unlimitedDays: 0, category: 'coins', active: true },
  { id: 'coins_100', label: '100 Coins', amountTzs: 9000, coins: 100, unlimitedDays: 0, category: 'coins', active: true },
  { id: 'coins_230', label: '230 Coins', amountTzs: 20000, coins: 230, unlimitedDays: 0, category: 'coins', active: true },
  { id: 'coins_600', label: '600 Coins', amountTzs: 50000, coins: 600, unlimitedDays: 0, category: 'coins', active: true },
  { id: 'coins_1200', label: '1,200 Coins', amountTzs: 100000, coins: 1200, unlimitedDays: 0, category: 'coins', active: true },
  { id: 'unlimited_30d', label: 'Unlimited (1 Month / 30 Days)', amountTzs: 30000, coins: 0, unlimitedDays: 30, category: 'unlimited', active: true },
  { id: 'unlimited_55d', label: 'Unlimited (55 Days)', amountTzs: 50000, coins: 0, unlimitedDays: 55, category: 'unlimited', active: true },
];

const DAY_MS = 86400000;
const TRASH_AFTER_MS = 3 * 60 * 60 * 1000;
const MIN_PASSWORD_LEN = 8;
const MAX_PASSWORD_LEN = 128;
const LOGIN_WINDOW_SEC = 15 * 60;
const LOGIN_MAX_FAILS_PER_EMAIL = 5;
const LOGIN_MAX_FAILS_PER_IP = 20;
const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
const VALID_DALIPAY_PROVIDERS = ['Tigo', 'Airtel', 'Halopesa', 'Azampesa', 'Mpesa'];
const GEN_TYPES = ['tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard'];
const OFFER_TYPES = ['bonus', 'special', 'discount', 'newbie', 'happy', 'service', 'comeback', 'gift'];
const AD_BG_KEYS = new Set(['ocean', 'emerald', 'sunset', 'berry', 'night', 'gold']);
const AD_TYPES = new Set(['text', 'image', 'video']);
const AD_MAX_ITEMS = 12;
const AD_IMG_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const AD_LOCAL_IMG_RE = /^\/media\/ad\/([a-z0-9]{4,24})(\?v=\d{1,16})?$/;
const AD_ID_RE = /^[a-z0-9]{4,24}$/;
const B64URL_RE = /^[A-Za-z0-9_\-]+$/;
const PUSH_HOST_SUFFIXES = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

const DALIPAY_FIELDS = [
  ['public_key', 'DALIPAY_PUBLIC_KEY'],
  ['secret_key', 'DALIPAY_SECRET_KEY'],
  ['callback_secret', 'DALIPAY_CALLBACK_SECRET'],
  ['base_url', 'DALIPAY_BASE_URL'],
];

const VAPID_FIELDS = [
  ['vapid_public_key', 'VAPID_PUBLIC_KEY'],
  ['vapid_private_key', 'VAPID_PRIVATE_KEY'],
  ['vapid_subject', 'VAPID_SUBJECT'],
];

const ADMIN_ENV_FIELDS = [...DALIPAY_FIELDS, ...VAPID_FIELDS];

// ----------------------------------------------------------------------------
// In-Memory Store (replaces external database for standalone Node.js runtime)
// ----------------------------------------------------------------------------
const MAINTENANCE_SERVICES = {
  tin: 'TIN Certificate',
  bl: 'Business License',
  sticker: 'Sticker',
  nida: 'Copy ya NIDA',
  cardcopy: 'Nakala ya Kadi',
  wakala: 'Bando la Wakala',
  nauli: 'Stika ya Nauli',
  tozo: 'Bango la Tozo',
  passport: 'Passport Size',
  sigstamp: 'Sahihi & Muhuri',
  idcard: 'Kadi ya Kazi / VICOBA',
};

const db = {
  seq: { users: 1, device_claims: 1, payments: 1, generations: 1, withdrawals: 1, push_messages: 1, support_messages: 1 },
  users: [],
  deviceClaims: [],
  payments: [],
  generations: [],
  withdrawals: [],
  pushSubscriptions: new Map(),
  pushMessages: [],
  supportMessages: [],
  settings: new Map(),
};

function nowMs() {
  return Date.now();
}

// ----------------------------------------------------------------------------
// Rate Limiter
// ----------------------------------------------------------------------------
const rlHits = new Map();

function rlCount(key, windowSec) {
  const cutoff = Date.now() / 1000 - windowSec;
  const arr = (rlHits.get(key) || []).filter((t) => t > cutoff);
  if (arr.length) rlHits.set(key, arr);
  else rlHits.delete(key);
  return arr.length;
}

function rlRecord(key) {
  const now = Date.now() / 1000;
  const arr = rlHits.get(key) || [];
  arr.push(now);
  rlHits.set(key, arr);
  if (rlHits.size > 20000) {
    const cutoff = now - 3600;
    for (const [k, v] of rlHits.entries()) {
      if (!v.length || v[v.length - 1] < cutoff) rlHits.delete(k);
    }
  }
}

function rlReset(key) {
  rlHits.delete(key);
}

function rateLimited(key, limit, windowSec) {
  if (rlCount(key, windowSec) >= limit) return true;
  rlRecord(key);
  return false;
}

// ----------------------------------------------------------------------------
// Helpers: Text, Cookies, Crypto, Phone, Auth
// ----------------------------------------------------------------------------
function cleanText(raw, maxLen) {
  const s = String(raw ?? '');
  let out = '';
  for (const ch of s) {
    const code = ch.codePointAt(0);
    if (code >= 32 && code !== 127) out += ch;
  }
  return out.trim().slice(0, maxLen);
}

function cleanMultiline(raw, maxLen) {
  const s = String(raw ?? '');
  let out = '';
  for (const ch of s) {
    const code = ch.codePointAt(0);
    if (ch === '\n' || (code >= 32 && code !== 127)) out += ch;
  }
  return out.trim().slice(0, maxLen);
}

function sanitizeIdentifier(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 128);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '');
  const ip = fwd ? fwd.split(',')[0].trim() : req.ip || req.socket?.remoteAddress || '';
  return (ip || 'unknown').slice(0, 64);
}

function isHttps(req) {
  return (
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https'
  );
}

function cookieAttrs(req) {
  return isHttps(req) ? 'HttpOnly; Secure; SameSite=None; Partitioned' : 'HttpOnly; SameSite=Lax';
}

function appendSetCookie(res, cookieStr) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) res.setHeader('Set-Cookie', [cookieStr]);
  else if (Array.isArray(existing)) res.setHeader('Set-Cookie', [...existing, cookieStr]);
  else res.setHeader('Set-Cookie', [String(existing), cookieStr]);
}

function setDeviceCookie(req, res, token) {
  const maxAge = 60 * 60 * 24 * 365 * 2;
  appendSetCookie(res, `${DEVICE_COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; ${cookieAttrs(req)}`);
}

function setSessionCookie(req, res, token) {
  appendSetCookie(res, `${SESSION_COOKIE_NAME}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE_SEC}; ${cookieAttrs(req)}`);
}

function clearSessionCookie(req, res) {
  appendSetCookie(res, `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; ${cookieAttrs(req)}`);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `${salt}:${derived.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  try {
    const original = Buffer.from(originalHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

const DUMMY_PASSWORD_HASH = hashPassword(crypto.randomBytes(8).toString('hex'));

function b64urlEncode(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecode(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

function signToken(userId, sid = '') {
  const claims = { uid: userId, exp: nowMs() + SESSION_MAX_AGE_SEC * 1000 };
  if (sid) claims.sid = sid;
  const payload = b64urlEncode(Buffer.from(JSON.stringify(claims), 'utf-8'));
  const sig = b64urlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest());
  return `${payload}.${sig}`;
}

function verifyTokenFull(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = b64urlEncode(crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest());
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(b64urlDecode(payload).toString('utf-8'));
    const uid = data.uid;
    const exp = data.exp || 0;
    if (!Number.isInteger(uid) || !Number.isInteger(exp)) return null;
    const n = nowMs();
    if (exp < n || exp > n + SESSION_MAX_AGE_SEC * 1000 + 60000) return null;
    const sid = typeof data.sid === 'string' ? data.sid : '';
    return [uid, sid];
  } catch {
    return null;
  }
}

function newSessionId() {
  return crypto.randomBytes(16).toString('hex');
}

function generateInitialPassword() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[crypto.randomInt(alphabet.length)];
  }
  return out;
}

function normalizePhoneTz(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('255') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return '255' + digits.slice(1);
  if (digits.length === 9 && (digits[0] === '6' || digits[0] === '7')) return '255' + digits;
  return null;
}

function toLocalTzPhone(normalizedPhone) {
  if (normalizedPhone.startsWith('255') && normalizedPhone.length === 12) {
    return '0' + normalizedPhone.slice(3);
  }
  return normalizedPhone;
}

function phoneVariants(n) {
  return [toLocalTzPhone(n), n, '+' + n];
}

function adminEmails() {
  return new Set(
    String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isAdminRow(row) {
  return Boolean(row) && adminEmails().has(String(row.email || '').trim().toLowerCase());
}

function sanitizeUser(row) {
  const unlimitedUntil = Number(row.unlimited_until || 0);
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email || '',
    phone: row.phone || '',
    coins: Number(row.coins || 0),
    unlimitedUntil,
    isUnlimited: unlimitedUntil > nowMs(),
    freeBonusGranted: Boolean(row.free_bonus_granted),
    isAdmin: isAdminRow(row),
    isInstant: Boolean(row.is_instant),
    avatar: row.avatar || '',
    createdAt: Number(row.created_at || 0),
    isBlocked: Boolean(row.is_blocked),
    mustChangePassword: Boolean(row.must_change_password),
  };
}

function resolveDalipayProvider(rawProvider, normalizedPhone) {
  const cleaned = String(rawProvider || '').trim().toLowerCase();
  for (const p of VALID_DALIPAY_PROVIDERS) {
    if (p.toLowerCase() === cleaned) return p;
  }
  const local = toLocalTzPhone(normalizedPhone);
  const prefix = local.slice(0, 3);
  if (['074', '075', '076', '079'].includes(prefix)) return 'Mpesa';
  if (['071', '065', '067', '077'].includes(prefix)) return 'Tigo';
  if (['078', '068', '069'].includes(prefix)) return 'Airtel';
  if (['061', '062'].includes(prefix)) return 'Halopesa';
  return 'Mpesa';
}

function getDalipayConfig() {
  const stored = db.settings.get('dalipay') || {};
  const cfg = {};
  for (const [field, envName] of DALIPAY_FIELDS) {
    const sv = String(stored[field] || '').trim();
    cfg[field] = sv || String(process.env[envName] || '').trim();
  }
  return cfg;
}

function getVapidConfig() {
  const stored = db.settings.get('dalipay') || {};
  const cfg = {};
  for (const [field, envName] of VAPID_FIELDS) {
    const sv = String(stored[field] || '').trim();
    cfg[field] = sv || String(process.env[envName] || '').trim();
  }
  return cfg;
}

function resolveDalipayUrls(cfg = getDalipayConfig()) {
  const explicitApi = String(process.env.DALIPAY_API_URL || '').trim().replace(/\/+$/, '');
  let rawBase = String(cfg.base_url || 'https://app.dalipay.co.tz').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(rawBase)) rawBase = `https://${rawBase}`;
  if (rawBase.endsWith('/api/v1/collections')) rawBase = rawBase.slice(0, -'/api/v1/collections'.length);
  else if (rawBase.endsWith('/api/v1')) rawBase = rawBase.slice(0, -'/api/v1'.length);
  const collectionsUrl = explicitApi || `${rawBase}/api/v1/collections`;
  return { rawBase, collectionsUrl };
}

function getContactConfig() {
  const rawWa = String(process.env.CONTACT_WHATSAPP || '').trim();
  const rawPhone = String(process.env.CONTACT_PHONE || '').trim();
  const waDigitsRaw = rawWa.replace(/\D/g, '');
  const waDigits = normalizePhoneTz(rawWa) || (waDigitsRaw.length >= 9 ? waDigitsRaw : '');
  const phoneClean = rawPhone.replace(/[^\d+]/g, '');
  const phoneHref = phoneClean ? `tel:${phoneClean}` : '';
  let rawGroup =
    String(process.env.CONTACT_WHATSAPP_GROUP || '').trim() ||
    'https://chat.whatsapp.com/KHQxXKYYv7K9CBm7vYCvqJ?s=cl&p=a&iam=2';
  if (rawGroup && !rawGroup.includes('://')) rawGroup = 'https://' + rawGroup;
  const low = rawGroup.toLowerCase();
  const groupOk =
    low.startsWith('https://chat.whatsapp.com/') ||
    low.startsWith('https://whatsapp.com/channel/') ||
    low.startsWith('https://www.whatsapp.com/channel/');
  return {
    whatsappGroup: groupOk ? rawGroup : '',
    whatsapp: rawWa,
    whatsappDigits: waDigits,
    phone: rawPhone,
    phoneHref,
  };
}

function getSettingsObj() {
  return {
    packages: db.settings.get('packages'),
    offer: db.settings.get('offer'),
    offers: db.settings.get('offers'),
    costs: db.settings.get('costs'),
  };
}

function baseCosts(st) {
  const stored = st.costs && typeof st.costs === 'object' ? st.costs : {};
  const out = {};
  for (const k of Object.keys(MAINTENANCE_SERVICES)) out[k] = Number(stored[k] || GENERATION_COSTS[k] || GENERATION_COIN_COST);
  return out;
}

function basePackages(st) {
  return Array.isArray(st.packages) && st.packages.length ? st.packages : DEFAULT_PACKAGES;
}

function offersList(st) {
  const out = Array.isArray(st.offers) ? [...st.offers] : [];
  if (st.offer && typeof st.offer === 'object' && st.offer.endsAt) {
    out.push({
      ...st.offer,
      id: 'legacy',
      type: 'discount',
      percent: st.offer.discountPercent,
      startsAt: 0,
      active: true,
    });
  }
  return out;
}

function offerEnd(o) {
  const now = nowMs();
  if (o.active === false || !(Number(o.startsAt || 0) <= now && now < Number(o.endsAt || 0))) return 0;
  if (o.type !== 'happy') return Number(o.endsAt);
  const local = now + 3 * 3600000;
  const weekday = (Math.floor(local / DAY_MS) + 3) % 7;
  const ms = local % DAY_MS;
  if (!Array.isArray(o.days) || !o.days.includes(weekday) || !(o.fromHour * 3600000 <= ms && ms < o.toHour * 3600000)) {
    return 0;
  }
  return Math.min(Number(o.endsAt), now + o.toHour * 3600000 - ms);
}

function eligibleOffers(st, userId = null) {
  const live = offersList(st)
    .map((o) => ({ ...o, liveEnd: offerEnd(o) }))
    .filter((o) => o.liveEnd);
  if (!live.length) return [];
  const rows = db.payments.filter((p) => String(p.package_id || '').includes('@'));
  const paid = userId
    ? db.payments
        .filter((p) => p.user_id === userId && p.status === 'completed' && p.amount_tzs > 0)
        .sort((a, b) => b.created_at - a.created_at)
    : [];
  const out = [];
  const recent = nowMs() - 15 * 60000;
  for (const o of live) {
    if (o.userId && String(o.userId) !== String(userId)) continue;
    const used = rows.filter(
      (r) =>
        r.package_id.endsWith('@' + o.id) &&
        (r.status === 'completed' || (r.status === 'pending' && r.created_at > recent))
    );
    if (o.maxBuyers && new Set(used.map((r) => r.user_id)).size >= o.maxBuyers) continue;
    if (userId && o.perUser && used.filter((r) => r.user_id === userId).length >= o.perUser) continue;
    if (o.type === 'newbie' && (!userId || paid.length)) continue;
    if (o.type === 'comeback' && (!paid.length || paid[0].created_at > nowMs() - o.idleDays * DAY_MS)) continue;
    out.push(o);
  }
  return out;
}

function generationCosts(st) {
  const costs = baseCosts(st);
  for (const o of offersList(st)) {
    if (o.type === 'service' && offerEnd(o) && GEN_TYPES.includes(o.docType)) {
      costs[o.docType] = Math.min(costs[o.docType], Number(o.cost));
    }
  }
  return costs;
}

function publicOffer(offers) {
  if (!offers.length) return null;
  const first = offers.reduce((m, o) => (o.liveEnd < m.liveEnd ? o : m), offers[0]);
  return {
    title: first.title,
    description: first.description || '',
    endsAt: first.liveEnd,
    list: offers.map((o) => ({ packageId: o.packageId, packageIds: o.packageIds, id: o.id, type: o.type, title: o.title, description: o.description, coins: o.coins })),
  };
}

function effectivePackages(st, userId = null, offersArg = null) {
  const offers = offersArg === null ? eligibleOffers(st, userId) : offersArg;
  const out = [];
  for (const p of basePackages(st)) {
    if (p.active === false) continue;
    const base = { ...p, originalAmountTzs: p.amountTzs, originalCoins: p.coins, bonusCoins: 0 };
    let best = base;
    for (const o of offers) {
      if (!['bonus', 'discount', 'newbie', 'happy', 'comeback'].includes(o.type)) continue;
      const ids = o.packageIds?.length ? o.packageIds : (o.packageId ? [o.packageId] : []);
      if (ids.length && !ids.includes(p.id)) continue;
      const q = { ...base, offerId: o.id, offerTitle: o.title };
      q.amountTzs = Math.max(100, Math.round((p.amountTzs * (100 - Number(o.percent || 0))) / 100));
      if (p.category !== 'unlimited') {
        q.bonusCoins = Number(o.bonus || 0);
        q.coins = p.coins + q.bonusCoins;
      }
      if (Math.max(q.coins, 1) / q.amountTzs > Math.max(best.coins, 1) / best.amountTzs) best = q;
    }
    out.push(best);
  }
  const special = [];
  for (const o of offers) {
    if (o.type === 'special') {
      const unl = Number(o.days || 0) > 0;
      const [coins, days] = unl ? [0, o.days] : [o.coins, 0];
      special.push({
        id: 'of_' + o.id,
        category: unl ? 'unlimited' : 'coins',
        amountTzs: o.amountTzs,
        originalAmountTzs: o.amountTzs,
        coins,
        originalCoins: coins,
        bonusCoins: 0,
        unlimitedDays: days,
        label: o.title,
        active: true,
        offerId: o.id,
        offerTitle: o.title,
      });
    }
  }
  return [...special, ...out];
}

function settleDalipayPayment(reference, providerRef = '', ts = nowMs()) {
  const payment = db.payments.find((p) => p.reference === reference);
  if (!payment) return { ok: false, status_code: 404, error: 'Payment reference not found.' };
  if (payment.status === 'completed') return { ok: true, status: 'completed' };
  const user = db.users.find((u) => u.id === payment.user_id);
  if (!user) return { ok: false, status_code: 404, error: 'User not found.' };

  if (Number(payment.coins_awarded || 0) > 0) {
    user.coins = Number(user.coins || 0) + Number(payment.coins_awarded);
  }
  if (Number(payment.unlimited_days || 0) > 0) {
    const baseTs = Number(user.unlimited_until || 0) > ts ? Number(user.unlimited_until) : ts;
    user.unlimited_until = baseTs + Number(payment.unlimited_days) * DAY_MS;
  }
  payment.status = 'completed';
  if (providerRef) payment.provider_ref = providerRef;
  payment.completed_at = ts;
  return { ok: true, status: 'completed' };
}

function findUserByIdentifier(identifier) {
  const id = String(identifier || '').trim().toLowerCase().slice(0, 254);
  if (!id) return null;
  if (id.includes('@')) {
    return db.users.find((u) => (u.email || '').toLowerCase() === id) || null;
  }
  const pn = normalizePhoneTz(id);
  if (!pn) return null;
  const variants = new Set(phoneVariants(pn));
  return db.users.find((u) => variants.has(u.phone)) || null;
}

const PHONE_CHARS = new Set('0123456789+ -()'.split(''));

function findLoginCandidates(identifier) {
  const norm = String(identifier || '').trim().replace(/\s+/g, ' ').slice(0, 254);
  if (!norm) return [];
  const low = norm.toLowerCase();
  if (low.includes('@')) {
    return db.users.filter((u) => (u.email || '').toLowerCase() === low).slice(0, 1);
  }
  if ([...norm].every((ch) => PHONE_CHARS.has(ch))) {
    const pn = normalizePhoneTz(norm);
    if (!pn) return [];
    const variants = new Set(phoneVariants(pn));
    return db.users.filter((u) => variants.has(u.phone)).slice(0, 1);
  }
  return db.users.filter((u) => (u.full_name || '').toLowerCase() === low).slice(0, 5);
}

// ----------------------------------------------------------------------------
// Express App & Middlewares
// ----------------------------------------------------------------------------
const app = express();
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  const frameAncestors = (process.env.FRAME_ANCESTORS || '').trim();
  const cspParts = ["base-uri 'self'", "object-src 'none'"];
  if (frameAncestors) cspParts.unshift(`frame-ancestors ${frameAncestors}`);
  res.setHeader('Content-Security-Policy', cspParts.join('; '));
  if (isHttps(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// Preserve rawBody for webhook HMAC verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

function allowedOrigins() {
  return new Set(
    String(process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, '').toLowerCase())
      .filter(Boolean)
  );
}

function verifySameOrigin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const source = String(req.headers.origin || req.headers.referer || '');
  if (!source) return true;
  try {
    const parsed = new URL(source);
    if (allowedOrigins().has(`${parsed.protocol}//${parsed.host}`.toLowerCase())) return true;
    return Boolean(host) && parsed.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

const CSRF_EXEMPT = new Set(['/api/payments/dalipay/webhook', '/api/payments/dalipay/callback']);
app.use((req, res, next) => {
  if (
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    req.path.startsWith('/api/') &&
    !CSRF_EXEMPT.has(req.path) &&
    !verifySameOrigin(req)
  ) {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }
  next();
});

function getTokenFromReq(req) {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookies = parseCookies(req);
  return cookies[SESSION_COOKIE_NAME] || '';
}

function requireAuth(req, res, next) {
  const token = getTokenFromReq(req);
  if (!token) return res.status(401).json({ error: 'Tafadhali ingia kwenye akaunti yako kwanza.' });
  const verified = verifyTokenFull(token);
  if (!verified) return res.status(401).json({ error: 'Session imeisha. Tafadhali ingia tena.' });
  const [uid, tokenSid] = verified;
  const user = db.users.find((u) => u.id === uid);
  if (!user) return res.status(401).json({ error: 'Session imeisha. Tafadhali ingia tena.' });
  if (user.is_blocked) {
    return res.status(403).json({ error: 'Akaunti yako imezuiwa. Tafadhali wasiliana na msaada.' });
  }
  const isAdmin = isAdminRow(user);
  if (!isAdmin && user.session_id && tokenSid !== user.session_id) {
    return res.status(401).json({
      error:
        'Akaunti hii imeingia kwenye kifaa kingine. Kwa usalama, akaunti inatumika kifaa kimoja tu kwa wakati mmoja. Ingia tena kama unataka kuitumia hapa.',
      code: 'session_replaced',
    });
  }
  user.last_seen_at = nowMs();
  req.user = user;
  req.userId = user.id;
  req.isAdmin = isAdmin;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.isAdmin) return res.status(403).json({ error: 'Huna ruhusa ya admin.' });
  next();
}

const MAINT_OPEN_PATHS = new Set([
  '/api/maintenance',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/payments/dalipay/webhook',
  '/api/payments/dalipay/callback',
]);

app.use((req, res, next) => {
  if (!req.path.startsWith('/api/') || MAINT_OPEN_PATHS.has(req.path) || req.method === 'OPTIONS') {
    return next();
  }
  const m = db.settings.get('maintenance') || {};
  if (m.all) {
    const token = getTokenFromReq(req);
    const verified = token ? verifyTokenFull(token) : null;
    const user = verified ? db.users.find((u) => u.id === verified[0]) : null;
    if (!isAdminRow(user)) {
      return res.status(503).json({
        ok: false,
        error: String(m.message || '').slice(0, 200) || 'Tunaboresha KarataPro. Tutarudi hivi punde.',
        maintenance: true,
        all: true,
        eta: Number(m.eta || 0),
      });
    }
  }
  next();
});

// ----------------------------------------------------------------------------
// Public & Auth API Routes
// ----------------------------------------------------------------------------
app.get('/api/packages', (req, res) => {
  const st = getSettingsObj();
  const token = getTokenFromReq(req);
  const verified = token ? verifyTokenFull(token) : null;
  const uid = verified ? verified[0] : null;
  const offers = eligibleOffers(st, uid);
  const eff = effectivePackages(st, uid, offers);
  const dp = getDalipayConfig();
  res.json({
    generationCost: GENERATION_COIN_COST,
    costs: generationCosts(st),
    freeSignupCoins: FREE_SIGNUP_COINS,
    packages: eff,
    offer: publicOffer(offers),
    serverNow: nowMs(),
    contact: getContactConfig(),
    dalipayConfigured: Boolean(dp.secret_key && dp.public_key),
    supabaseConfigured: true,
  });
});

const INSTANT_WORDS = [
  'Simba', 'Tai', 'Chui', 'Twiga', 'Pundamilia', 'Kifaru', 'Tembo', 'Duma', 'Nyati', 'Kiboko',
  'Swala', 'Fisi', 'Kobe', 'Mamba', 'Ngamia', 'Kuro', 'Korongo', 'Mbuni', 'Pweza', 'Papa',
  'Nyangumi', 'Kasuku', 'Bundi', 'Mwewe', 'Sungura', 'Kenge', 'Nyoka', 'Digidigi', 'Kongoni', 'Kipepeo',
];
const INSTANT_TAGS = [
  'black', 'big', 'boss', 'king', 'star', 'gold', 'blue', 'red', 'fire',
  'cool', 'pro', 'max', 'fast', 'smart', 'hero', 'chief', 'don', 'jr',
];

function generateInstantName() {
  const base = INSTANT_WORDS[crypto.randomInt(INSTANT_WORDS.length)] + INSTANT_TAGS[crypto.randomInt(INSTANT_TAGS.length)];
  return crypto.randomInt(2) ? `${base}${10 + crypto.randomInt(990)}` : base;
}

function generateInstantPassword() {
  const cons = 'bdfghjkmnprstvwz';
  const vow = 'aeiou';
  let w = '';
  for (let i = 0; i < 3; i++) {
    w += cons[crypto.randomInt(cons.length)] + vow[crypto.randomInt(vow.length)];
  }
  return w[0].toUpperCase() + w.slice(1) + String(10 + crypto.randomInt(90));
}

function getCurrentInstantUser(req) {
  const token = getTokenFromReq(req);
  const verified = token ? verifyTokenFull(token) : null;
  if (!verified) return [null, ''];
  const [uid, tokenSid] = verified;
  const row = db.users.find((u) => u.id === uid);
  if (!row || !row.is_instant || row.is_blocked) return [null, ''];
  if (row.session_id && row.session_id !== tokenSid) return [null, ''];
  return [row, token];
}

app.post('/api/auth/register', (req, res) => {
  if (rateLimited(`register:ip:${clientIp(req)}`, 10, 3600)) {
    return res.status(429).json({ error: 'Usajili mwingi mno kutoka mtandao huu. Jaribu tena baadaye.' });
  }
  const data = req.body || {};
  let fullName = cleanText(data.fullName || '', 100);
  const email = String(data.email || '').trim().toLowerCase();
  const phoneN = normalizePhoneTz(String(data.phone || '').slice(0, 32));
  const phone = phoneN ? toLocalTzPhone(phoneN) : '';
  const password = String(data.password || '');
  const deviceId = sanitizeIdentifier(data.deviceId || data.device_id || '');

  if (!phoneN) return res.status(400).json({ error: 'Weka namba sahihi ya simu ya Tanzania (mfano 0754123456).' });
  if (fullName.length < 2) fullName = `Mteja ${phoneN.slice(-4)}`;
  if (email && (email.length > 254 || !EMAIL_RE.test(email))) {
    return res.status(400).json({ error: 'Barua pepe si sahihi.' });
  }
  if (password.length < MIN_PASSWORD_LEN || password.length > MAX_PASSWORD_LEN) {
    return res.status(400).json({ error: `Nenosiri liwe na herufi ${MIN_PASSWORD_LEN} hadi ${MAX_PASSWORD_LEN}.` });
  }

  const variants = new Set(phoneVariants(phoneN));
  if (db.users.some((u) => variants.has(u.phone))) {
    return res.status(409).json({ error: 'Namba hii ya simu tayari imesajiliwa. Tafadhali ingia.' });
  }
  if (email && db.users.some((u) => (u.email || '').toLowerCase() === email)) {
    return res.status(409).json({ error: 'Barua pepe hii tayari imesajiliwa. Tafadhali ingia.' });
  }

  const [instRow, instToken] = getCurrentInstantUser(req);
  if (instRow) {
    instRow.full_name = fullName;
    instRow.email = email || null;
    instRow.phone = phone;
    instRow.password_hash = hashPassword(password);
    instRow.is_instant = false;
    setSessionCookie(req, res, instToken);
    return res.json({
      token: instToken,
      user: sanitizeUser(instRow),
      bonusAwarded: false,
      message: 'Akaunti yako imeboreshwa. Coins na hati zako zote zimebaki.',
    });
  }

  const cookies = parseCookies(req);
  const existingCookie = sanitizeIdentifier(cookies[DEVICE_COOKIE_NAME] || '');
  const cookieToken = existingCookie || crypto.randomBytes(24).toString('hex');
  const ts = nowMs();
  const sid = newSessionId();

  const userRow = {
    id: db.seq.users++,
    full_name: fullName,
    email: email || null,
    phone,
    password_hash: hashPassword(password),
    coins: FREE_SIGNUP_COINS,
    unlimited_until: 0,
    free_bonus_granted: false,
    is_instant: false,
    is_blocked: false,
    session_id: sid,
    must_change_password: false,
    reset_fails: 0,
    reset_locked_until: 0,
    last_login_at: ts,
    last_seen_at: ts,
    login_count: 1,
    admin_note: '',
    created_at: ts,
  };
  db.users.push(userRow);
  db.deviceClaims.push({
    id: db.seq.device_claims++,
    device_id: deviceId || null,
    cookie_token: cookieToken,
    user_id: userRow.id,
    created_at: ts,
  });

  const sessionToken = signToken(userRow.id, sid);
  setDeviceCookie(req, res, cookieToken);
  setSessionCookie(req, res, sessionToken);
  res.status(201).json({
    token: sessionToken,
    user: sanitizeUser(userRow),
    bonusAwarded: false,
    message: 'Karibu! Akaunti yako imeundwa. Nunua coins ili uanze kutengeneza hati.',
  });
});

app.post('/api/auth/instant', (req, res) => {
  if (rateLimited(`instant:ip:${clientIp(req)}`, 5, 3600)) {
    return res.status(429).json({ error: 'Akaunti nyingi mno zimefunguliwa kutoka mtandao huu. Jaribu tena baadaye.' });
  }
  const data = req.body || {};
  const deviceId = sanitizeIdentifier(data.deviceId || data.device_id || '');
  const cookies = parseCookies(req);
  const cookieToken = sanitizeIdentifier(cookies[DEVICE_COOKIE_NAME] || '') || crypto.randomBytes(24).toString('hex');
  if (rateLimited(`instant:dev:${cookieToken}`, 3, 24 * 3600)) {
    return res.status(429).json({ error: 'Umeshafungua akaunti nyingi leo kwenye kifaa hiki. Ingia kwa ile uliyonayo.' });
  }

  let name = '';
  for (let i = 0; i < 8; i++) {
    const candidate = generateInstantName();
    if (!db.users.some((u) => (u.full_name || '').toLowerCase() === candidate.toLowerCase())) {
      name = candidate;
      break;
    }
  }
  if (!name) {
    return res.status(500).json({ error: 'Imeshindwa kutengeneza akaunti. Jaribu tena.' });
  }

  const rawPw = generateInstantPassword();
  const ts = nowMs();
  const sid = newSessionId();
  const userRow = {
    id: db.seq.users++,
    full_name: name,
    email: null,
    phone: '',
    password_hash: hashPassword(rawPw),
    coins: 0,
    unlimited_until: 0,
    free_bonus_granted: false,
    is_instant: true,
    is_blocked: false,
    session_id: sid,
    must_change_password: false,
    reset_fails: 0,
    reset_locked_until: 0,
    last_login_at: ts,
    last_seen_at: ts,
    login_count: 1,
    admin_note: '',
    created_at: ts,
  };
  db.users.push(userRow);
  db.deviceClaims.push({
    id: db.seq.device_claims++,
    device_id: deviceId || null,
    cookie_token: cookieToken,
    user_id: userRow.id,
    created_at: ts,
  });

  const token = signToken(userRow.id, sid);
  setDeviceCookie(req, res, cookieToken);
  setSessionCookie(req, res, token);
  res.status(201).json({
    token,
    user: sanitizeUser(userRow),
    credentials: { username: name, password: rawPw },
  });
});

app.post('/api/auth/instant/rename', (req, res) => {
  const [row] = getCurrentInstantUser(req);
  if (!row || nowMs() - Number(row.created_at || 0) > 30 * 60 * 1000) {
    return res.status(403).json({ error: 'Huwezi kubadilisha jina kwa sasa.' });
  }
  if (rateLimited(`instant:rename:${row.id}`, 20, 3600)) {
    return res.status(429).json({ error: 'Umebadilisha jina mara nyingi. Tumia ulilonalo.' });
  }
  let name = '';
  for (let i = 0; i < 8; i++) {
    const candidate = generateInstantName();
    if (!db.users.some((u) => (u.full_name || '').toLowerCase() === candidate.toLowerCase())) {
      name = candidate;
      break;
    }
  }
  if (!name) return res.status(500).json({ error: 'Imeshindwa kubadilisha jina. Jaribu tena.' });
  row.full_name = name;
  res.json({ username: name, user: sanitizeUser(row) });
});

app.post('/api/auth/login', (req, res) => {
  const data = req.body || {};
  const identifier = String(data.identifier || data.email || '').trim().toLowerCase().slice(0, 254);
  let password = String(data.password || '');
  if (password.length > MAX_PASSWORD_LEN) password = '';
  const deviceId = sanitizeIdentifier(data.deviceId || data.device_id || '');

  const idKey = `login:id:${identifier}`;
  const ipKey = `login:ip:${clientIp(req)}`;
  if (rlCount(idKey, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL || rlCount(ipKey, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_IP) {
    return res.status(429).json({ error: 'Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.' });
  }

  const candidates = findLoginCandidates(identifier);
  if (!candidates.length) verifyPassword(password, DUMMY_PASSWORD_HASH);
  const bare = password.replace(/[\s-]/g, '');
  const cap = bare ? bare[0].toUpperCase() + bare.slice(1).toLowerCase() : '';
  const alts = [...new Set([bare.toUpperCase(), cap])].filter((p) => p && p !== password);
  const matches = candidates.filter(
    (row) => verifyPassword(password, row.password_hash) || (row.is_instant && alts.some((p) => verifyPassword(p, row.password_hash)))
  );
  if (!matches.length) {
    rlRecord(idKey);
    rlRecord(ipKey);
    return res.status(401).json({ error: 'Jina/namba ya simu/barua pepe au nenosiri si sahihi.' });
  }
  if (matches.length > 1) {
    return res.status(409).json({ error: 'Majina yanafanana na nenosiri ni lile lile. Tafadhali ingia kwa namba ya simu au barua pepe.' });
  }

  const userRow = matches[0];
  rlReset(idKey);
  if (userRow.is_blocked) {
    return res.status(403).json({ error: 'Akaunti yako imezuiwa. Tafadhali wasiliana na msaada.' });
  }

  const cookies = parseCookies(req);
  const cookieToken = sanitizeIdentifier(cookies[DEVICE_COOKIE_NAME] || '') || crypto.randomBytes(24).toString('hex');
  if (deviceId && !db.deviceClaims.some((c) => c.device_id === deviceId)) {
    db.deviceClaims.push({
      id: db.seq.device_claims++,
      device_id: deviceId,
      cookie_token: cookieToken,
      user_id: userRow.id,
      created_at: nowMs(),
    });
  }

  const sid = newSessionId();
  userRow.session_id = sid;
  userRow.last_login_at = nowMs();
  userRow.last_seen_at = userRow.last_login_at;
  userRow.login_count = Number(userRow.login_count || 0) + 1;

  const sessionToken = signToken(userRow.id, sid);
  setDeviceCookie(req, res, cookieToken);
  setSessionCookie(req, res, sessionToken);
  res.json({ token: sessionToken, user: sanitizeUser(userRow) });
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/ping', requireAuth, (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const payments = db.payments
    .filter((p) => p.user_id === req.userId)
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, 20)
    .map((p) => ({
      reference: p.reference,
      package_label: p.package_label,
      amount_tzs: p.amount_tzs,
      coins_awarded: p.coins_awarded,
      unlimited_days: p.unlimited_days,
      phone_number: p.phone_number,
      status: p.status,
      created_at: p.created_at,
      completed_at: p.completed_at,
    }));
  const generations = db.generations
    .filter((g) => g.user_id === req.userId)
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, 20);
  res.json({ user: sanitizeUser(req.user), payments, generations });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const data = req.body || {};
  const currentPw = String(data.currentPassword || '');
  const newPw = String(data.newPassword || '');
  const key = `chpw:${req.userId}`;
  if (rlCount(key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL) {
    return res.status(429).json({ error: 'Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.' });
  }
  if (newPw.length < MIN_PASSWORD_LEN || newPw.length > MAX_PASSWORD_LEN) {
    return res.status(400).json({ error: `Nenosiri jipya liwe na herufi ${MIN_PASSWORD_LEN} hadi ${MAX_PASSWORD_LEN}.` });
  }
  if (currentPw.length > MAX_PASSWORD_LEN || !verifyPassword(currentPw, req.user.password_hash)) {
    rlRecord(key);
    return res.status(401).json({ error: 'Nenosiri la sasa si sahihi.' });
  }
  if (currentPw === newPw) {
    return res.status(400).json({ error: 'Nenosiri jipya lazima liwe tofauti na la sasa.' });
  }
  req.user.password_hash = hashPassword(newPw);
  req.user.must_change_password = false;
  rlReset(key);
  res.json({ ok: true, message: 'Nenosiri limebadilishwa.' });
});

app.post('/api/auth/update-profile', requireAuth, (req, res) => {
  const data = req.body || {};
  const fullName = cleanText(data.fullName || '', 100);
  const email = String(data.email || '').trim().toLowerCase();
  const phoneN = normalizePhoneTz(String(data.phone || '').slice(0, 32));
  const currentPw = String(data.currentPassword || '');
  if (fullName.length < 2) return res.status(400).json({ error: 'Jaza jina kamili.' });
  if (!phoneN) return res.status(400).json({ error: 'Weka namba sahihi ya simu ya Tanzania.' });
  if (email && (email.length > 254 || !EMAIL_RE.test(email))) {
    return res.status(400).json({ error: 'Barua pepe si sahihi.' });
  }
  const oldEmail = String(req.user.email || '').toLowerCase();
  const oldPhoneN = normalizePhoneTz(String(req.user.phone || ''));
  const emailChanged = email !== oldEmail;
  const phoneChanged = phoneN !== oldPhoneN;
  if (emailChanged && req.isAdmin) {
    return res.status(403).json({ error: 'Barua pepe ya admin haiwezi kubadilishwa hapa.' });
  }
  if (emailChanged || phoneChanged) {
    const key = `chpw:${req.userId}`;
    if (rlCount(key, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL) {
      return res.status(429).json({ error: 'Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.' });
    }
    if (!currentPw) return res.status(400).json({ error: 'Weka nenosiri lako la sasa ili kubadilisha simu au barua pepe.' });
    if (currentPw.length > MAX_PASSWORD_LEN || !verifyPassword(currentPw, req.user.password_hash)) {
      rlRecord(key);
      return res.status(401).json({ error: 'Nenosiri la sasa si sahihi.' });
    }
    rlReset(key);
  }
  if (phoneChanged) {
    const variants = new Set(phoneVariants(phoneN));
    if (db.users.some((u) => u.id !== req.userId && variants.has(u.phone))) {
      return res.status(409).json({ error: 'Namba hii ya simu tayari inatumika na akaunti nyingine.' });
    }
  }
  if (email && emailChanged && db.users.some((u) => u.id !== req.userId && (u.email || '').toLowerCase() === email)) {
    return res.status(409).json({ error: 'Barua pepe hii tayari inatumika na akaunti nyingine.' });
  }
  req.user.full_name = fullName;
  req.user.email = email || null;
  req.user.phone = toLocalTzPhone(phoneN);
  res.json({ ok: true, message: 'Profile yako imehifadhiwa.', user: sanitizeUser(req.user) });
});

function parseImageDataUrl(raw, maxChars = 1000000) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s.length > maxChars) return null;
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(s);
  if (!m) return null;
  try {
    const buf = Buffer.from(m[2], 'base64');
    const mime = `image/${m[1]}`;
    const ok =
      (mime === 'image/jpeg' && buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ||
      (mime === 'image/png' && buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
      (mime === 'image/webp' && buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP');
    return ok ? { mime, buf, dataUrl: `data:${mime};base64,${buf.toString('base64')}` } : null;
  } catch {
    return null;
  }
}

app.post('/api/auth/avatar', requireAuth, (req, res) => {
  if (rateLimited(`avatar:user:${req.userId}`, 12, 600)) {
    return res.status(429).json({ error: 'Maombi mengi mno. Subiri kidogo.' });
  }
  const data = req.body || {};
  let value = '';
  if (!data.remove) {
    const parsed = parseImageDataUrl(data.image, 260000);
    if (!parsed) {
      return res.status(400).json({ error: 'Picha si sahihi au ni kubwa mno. Jaribu picha nyingine.' });
    }
    value = parsed.dataUrl;
  }
  req.user.avatar = value;
  res.json({
    ok: true,
    message: value ? 'Picha ya profile imehifadhiwa.' : 'Picha imeondolewa.',
    user: sanitizeUser(req.user),
  });
});

app.get('/api/auth/stats', requireAuth, (req, res) => {
  const gens = db.generations.filter((g) => g.user_id === req.userId).sort((a, b) => b.created_at - a.created_at);
  const pays = db.payments.filter((p) => p.user_id === req.userId && p.status === 'completed' && p.amount_tzs > 0);
  const byType = {};
  for (const g of gens) byType[g.doc_type] = (byType[g.doc_type] || 0) + 1;
  res.json({
    docs: gens.length,
    byType,
    spent: pays.reduce((s, p) => s + Number(p.amount_tzs || 0), 0),
    purchases: pays.length,
    lastDocAt: gens.length ? Number(gens[0].created_at) : 0,
  });
});

app.post('/api/auth/delete-account', (req, res) => {
  const data = req.body || {};
  const identifier = String(data.identifier || '').trim().toLowerCase().slice(0, 254);
  let password = String(data.password || '');
  if (data.confirm !== true) return res.status(400).json({ error: 'Thibitisha kwanza kuwa unataka kufuta akaunti.' });
  if (password.length > MAX_PASSWORD_LEN) password = '';
  const idKey = `delete:id:${identifier}`;
  const ipKey = `delete:ip:${clientIp(req)}`;
  if (rlCount(idKey, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_EMAIL || rlCount(ipKey, LOGIN_WINDOW_SEC) >= LOGIN_MAX_FAILS_PER_IP) {
    return res.status(429).json({ error: 'Majaribio mengi yasiyo sahihi. Subiri dakika 15 kisha ujaribu tena.' });
  }
  const row = findUserByIdentifier(identifier);
  const ok = verifyPassword(password, row ? row.password_hash : DUMMY_PASSWORD_HASH);
  if (!row || !ok) {
    rlRecord(idKey);
    rlRecord(ipKey);
    return res.status(401).json({ error: 'Namba/barua pepe au nenosiri si sahihi.' });
  }
  if (isAdminRow(row)) return res.status(403).json({ error: 'Akaunti ya admin haiwezi kufutwa hapa.' });

  const uid = row.id;
  db.users = db.users.filter((u) => u.id !== uid);
  db.payments = db.payments.filter((p) => p.user_id !== uid);
  db.generations = db.generations.filter((g) => g.user_id !== uid);
  db.supportMessages = db.supportMessages.filter((m) => m.user_id !== uid);
  for (const c of db.deviceClaims) {
    if (c.user_id === uid) c.user_id = null;
  }
  rlReset(idKey);
  clearSessionCookie(req, res);
  res.json({ ok: true, message: 'Akaunti yako na data zimefutwa.' });
});

function maintenanceState() {
  const m = db.settings.get('maintenance') || {};
  const out = {};
  for (const k of Object.keys(MAINTENANCE_SERVICES)) out[k] = Boolean(m[k]);
  return out;
}

/* Zawadi ya Christmas: huduma BURE siku nzima ya Des 25 (saa za Tanzania) kwa aliyewahi kulipa */
const XMAS_START_MS = 1798146000000; // 2026-12-25 00:00 EAT
const XMAS_END_MS = 1798232400000;   // 2026-12-26 00:00 EAT
const xmasEnabled = () => !['1', 'true', 'yes', 'on'].includes(String(process.env.CHRISTMAS_OFF || '').trim().toLowerCase());
const xmasLive = () => xmasEnabled() && nowMs() >= XMAS_START_MS && nowMs() < XMAS_END_MS;
const everPaid = (uid) => db.payments.some((p) => p.user_id === uid && p.status === 'completed');
app.get('/api/christmas', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  let uid = null;
  try { const v = verifyTokenFull(getTokenFromReq(req)); if (v) uid = v[0]; } catch (e) { uid = null; }
  res.json({ enabled: xmasEnabled(), start: XMAS_START_MS, end: XMAS_END_MS, now: nowMs(), loggedIn: uid != null, eligible: Boolean(xmasEnabled() && uid != null && everPaid(uid)) });
});

app.get('/api/events', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  let uid = null;
  try { const v = verifyTokenFull(getTokenFromReq(req)); if (v) uid = v[0]; } catch { uid = null; }
  const st = getSettingsObj();
  res.json({
    now: nowMs(),
    loggedIn: uid != null,
    active: null,
    myGift: null,
    next: null,
    teaser: null,
    nextEligible: false,
    myCosts: generationCosts(st),
  });
});

app.all('/api/cron/events', (_req, res) => {
  res.json({ ok: true, skipped: true });
});

app.get('/api/maintenance', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const m = db.settings.get('maintenance') || {};
  res.json({
    ...maintenanceState(),
    all: Boolean(m.all),
    message: String(m.message || '').slice(0, 200),
    eta: Number(m.eta || 0),
  });
});

app.put('/api/admin/maintenance', requireAuth, requireAdmin, (req, res) => {
  const body = req.body || {};
  const cur = { ...(db.settings.get('maintenance') || {}) };
  if ('all' in body) {
    if (typeof body.all !== 'boolean') {
      return res.status(400).json({ error: 'Thamani si sahihi.' });
    }
    const parsedEta = Number.parseInt(String(body.eta || 0), 10);
    cur.all = body.all;
    cur.message = cleanText(body.message || '', 200);
    cur.eta = Number.isFinite(parsedEta) && parsedEta > 0 ? parsedEta : 0;
  } else {
    const { service, on } = body;
    if (!(service in MAINTENANCE_SERVICES) || typeof on !== 'boolean') {
      return res.status(400).json({ error: 'Thamani si sahihi.' });
    }
    cur[service] = on;
  }
  db.settings.set('maintenance', cur);
  res.json({
    ok: true,
    maintenance: Object.assign(
      Object.fromEntries(Object.keys(MAINTENANCE_SERVICES).map((k) => [k, Boolean(cur[k])])),
      { all: Boolean(cur.all) }
    ),
  });
});

// ----------------------------------------------------------------------------
// Documents & NIDA Photo Proxy
// ----------------------------------------------------------------------------
app.post('/api/documents/generate', requireAuth, (req, res) => {
  const data = req.body || {};
  const docType = data.docType;
  if (!GEN_TYPES.includes(docType)) return res.status(400).json({ error: 'Aina ya hati si sahihi.' });
  if (rateLimited(`generate:user:${req.userId}`, 30, 60)) {
    return res.status(429).json({ error: 'Maombi mengi mno. Tafadhali subiri kidogo kisha ujaribu tena.' });
  }
  if (!req.isAdmin && maintenanceState()[docType]) {
    return res.status(503).json({
      ok: false,
      error: `Huduma ya ${MAINTENANCE_SERVICES[docType]} ipo kwenye matengenezo. Tafadhali subiri.`,
      maintenance: true,
    });
  }
  const defaults = Object.assign({}, MAINTENANCE_SERVICES, { nida: 'NIDA Copy' });
  const docLabel = cleanText(data.docLabel || defaults[docType], 120) || defaults[docType];

  if (req.isAdmin) {
    return res.json({
      ok: true,
      coinsSpent: 0,
      user: sanitizeUser(req.user),
      message: 'Admin: huduma hii ni BURE (coin 0 zimekatwa).',
    });
  }

  const ts = nowMs();
  const isUnlimited = Number(req.user.unlimited_until || 0) > ts;
  const xmasFree = xmasLive() && everPaid(req.userId);
  const cost = xmasFree ? 0 : generationCosts(getSettingsObj())[docType];
  if (!isUnlimited && Number(req.user.coins || 0) < cost) {
    return res.status(402).json({
      error: `Salio lako ni coin ${req.user.coins}. Unahitaji coin ${cost} kutengeneza hati. Tafadhali nunua coin kwanza.`,
      current_coins: req.user.coins,
    });
  }

  const spent = isUnlimited ? 0 : cost;
  if (spent > 0) req.user.coins = Number(req.user.coins) - spent;
  db.generations.push({
    id: db.seq.generations++,
    user_id: req.userId,
    doc_type: docType,
    doc_label: docLabel,
    coins_spent: spent,
    created_at: ts,
  });

  res.json({
    ok: true,
    coinsSpent: spent,
    user: sanitizeUser(req.user),
    message: xmasFree ? 'Zawadi ya Christmas 🎄: huduma hii ni BURE leo (coin 0 zimekatwa).' : isUnlimited ? 'Unlimited inafanya kazi (coin 0 zimekatwa).' : `Coin ${spent} zimekatwa kwa mafanikio.`,
  });
});

app.post('/api/nida-photo', requireAuth, async (req, res) => {
  const data = req.body || {};
  const nida = String(data.nida || data.nidaNumber || '').trim();
  const nidaDigits = nida.replace(/\D/g, '');
  if (nidaDigits.length !== 20) {
    return res.status(400).json({ ok: false, error: 'Namba ya NIDA si sahihi. Lazima iwe tarakimu 20.' });
  }
  if (rateLimited(`nida-photo:user:${req.userId}`, 8, 60)) {
    return res.status(429).json({ error: 'Umefanya maombi mengi ya picha. Subiri kidogo.' });
  }
  const apiUrl = (process.env.NIDA_PHOTO_API_URL || '').trim() || 'https://nida-photo.up.railway.app/api/v1/nida-photo';
  const apiKey = (process.env.NIDA_PHOTO_API_KEY || '').trim();
  const systemId = (process.env.NIDA_PHOTO_SYSTEM_ID || '').trim();
  if (!apiKey) {
    return res.status(503).json({ ok: false, error: 'NIDA Photo API haijasanidiwa kwenye server (NIDA_PHOTO_API_KEY).' });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  try {
    const headers = {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
    };
    if (systemId) headers['X-System-Id'] = systemId;

    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ nida: nidaDigits }),
      signal: controller.signal,
    });

    const payload = await upstream.json().catch(() => null);
    if (!payload) return res.status(502).json({ ok: false, error: 'Jibu la API si sahihi.' });

    if (upstream.status === 200 && payload.ok) {
      const photo = payload.photo || {};
      let b64 = photo.rawBase64 || photo.base64Png || photo.base64 || photo.data || payload.rawBase64 || payload.base64Png || '';
      b64 = String(b64 || '').trim();
      if (b64.toLowerCase().startsWith('data:') && b64.includes(',')) {
        b64 = b64.split(',', 2)[1].trim();
      }
      b64 = b64.replace(/\s+/g, '');
      if (!b64) return res.status(502).json({ ok: false, error: 'API haikurudisha data ya picha.' });
      return res.json({
        ok: true,
        nida: payload.nida || nidaDigits,
        photo: {
          filename: photo.filename || `${nidaDigits}.png`,
          base64Png: b64,
          dataUrl: `data:image/png;base64,${b64}`,
        },
        quota: payload.quota || undefined,
      });
    }

    const errorMap = {
      400: 'Namba ya NIDA haipo au si sahihi.',
      401: 'Funguo ya API si sahihi (wasiliana na admin).',
      403: systemId ? 'System ID si sahihi au funguo inatumika mahali pengine.' : 'Ruhusa imekataliwa au kikomo kimefikiwa.',
      422: 'Hakuna picha kwa namba hiyo ya NIDA.',
      429: 'Maombi mengi mno au kikomo cha leo kimefikiwa. Subiri kidogo.',
    };
    const msg = errorMap[upstream.status] || payload.error || `Hitilafu ${upstream.status}`;
    return res.status(upstream.status >= 400 ? upstream.status : 502).json({ ok: false, error: msg });
  } catch (err) {
    if (err?.name === 'AbortError') {
      return res.status(504).json({ ok: false, error: 'Muda umeisha. Jaribu tena (picha inaweza kuchukua dakika 2–3).' });
    }
    return res.status(502).json({ ok: false, error: 'Imeshindikana kuwasiliana na NIDA Photo API.' });
  } finally {
    clearTimeout(timer);
  }
});

// ----------------------------------------------------------------------------
// Payments (Dalipay) & Offers
// ----------------------------------------------------------------------------
app.post('/api/offers/claim', requireAuth, (req, res) => {
  if (rateLimited(`gift:user:${req.userId}`, 5, 60)) {
    return res.status(429).json({ error: 'Maombi mengi mno. Tafadhali subiri kidogo kisha ujaribu tena.' });
  }
  const oid = (req.body || {}).id;
  const reference = `GIFT-${oid}-${req.userId}`;
  const o = eligibleOffers(getSettingsObj(), req.userId).find((x) => x.id === oid && x.type === 'gift');
  if (!o) return res.status(400).json({ error: 'Zawadi hii haipatikani au umeshaichukua.' });

  const ts = nowMs();
  db.payments.push({
    id: db.seq.payments++,
    reference,
    user_id: req.userId,
    package_id: `gift@${oid}`,
    package_label: o.title,
    amount_tzs: 0,
    coins_awarded: o.coins,
    unlimited_days: 0,
    phone_number: '',
    status: 'pending',
    provider_ref: '',
    created_at: ts,
    completed_at: null,
  });
  settleDalipayPayment(reference, 'gift', ts);
  res.json({ ok: true, coins: o.coins });
});

app.post('/api/payments/dalipay/initiate', requireAuth, async (req, res) => {
  const data = req.body || {};
  const packageId = String(data.packageId || '').slice(0, 50);
  const phoneClean = normalizePhoneTz(String(data.phoneNumber || '').slice(0, 32));
  if (!phoneClean) {
    return res.status(400).json({ error: 'Weka namba sahihi ya simu ya Tanzania (mfano 0754123456).' });
  }
  if (rateLimited(`pay:user:${req.userId}`, 5, 600) || rateLimited(`pay:phone:${phoneClean}`, 3, 600)) {
    return res.status(429).json({ error: 'Umejaribu malipo mara nyingi. Subiri dakika chache kisha ujaribu tena.' });
  }

  const pkg = effectivePackages(getSettingsObj(), req.userId).find((x) => x.id === packageId);
  if (!pkg) return res.status(400).json({ error: 'Kifurushi kilichochaguliwa hakipo.' });

  // Zuia malipo mawili kwa wakati mmoja: kama kuna ombi linalosubiri la sekunde 60 zilizopita, usitume jipya
  const PENDING_WINDOW_MS = 60000;
  const livePending = db.payments.find((x) => x.user_id === req.userId && x.status === 'pending' && nowMs() - x.created_at < PENDING_WINDOW_MS);
  if (livePending) {
    return res.status(409).json({
      error: 'Una ombi la malipo linalosubiri. Angalia simu yako na uweke PIN, usibonyeze tena.',
      reference: livePending.reference,
      retryAfterMs: Math.max(5000, PENDING_WINDOW_MS - (nowMs() - livePending.created_at)),
    });
  }

  const dp = getDalipayConfig();
  if (!dp.public_key || !dp.secret_key) {
    return res.status(503).json({ error: 'Malipo hayapatikani kwa sasa. Tafadhali jaribu tena baadaye.' });
  }

  const { collectionsUrl } = resolveDalipayUrls(dp);
  const reference = `DP-${nowMs()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`.slice(0, 30);
  const provider = resolveDalipayProvider(String(data.provider || ''), phoneClean);
  const localAccount = toLocalTzPhone(phoneClean);

  const paymentRow = {
    id: db.seq.payments++,
    reference,
    user_id: req.userId,
    package_id: pkg.offerId ? `${packageId}@${pkg.offerId}` : packageId,
    package_label: pkg.label,
    amount_tzs: pkg.amountTzs,
    coins_awarded: pkg.coins,
    unlimited_days: pkg.unlimitedDays,
    phone_number: phoneClean,
    status: 'pending',
    provider_ref: '',
    created_at: nowMs(),
    completed_at: null,
  };
  db.payments.push(paymentRow);

  try {
    const payloadBody = {
      account_number: localAccount,
      amount: pkg.amountTzs,
      currency: 'TZS',
      provider,
      external_id: reference,
    };
    if (req.user.full_name) payloadBody.customer_name = String(req.user.full_name).trim().slice(0, 100);

    const upstream = await fetch(collectionsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Public-Key': dp.public_key,
        'X-Secret-Key': dp.secret_key,
      },
      body: JSON.stringify(payloadBody),
    });
    const resJson = await upstream.json().catch(() => ({}));
    const nested = resJson.data && typeof resJson.data === 'object' ? resJson.data : {};

    if (!upstream.ok || resJson.success === false) {
      paymentRow.status = 'failed';
      return res.status(502).json({ error: 'Ombi la malipo limekataliwa. Tafadhali jaribu tena.', reference });
    }

    const providerRef = sanitizeIdentifier(
      String(nested.uuid || nested.reference || resJson.uuid || resJson.transaction_id || resJson.id || '')
    );
    if (providerRef) paymentRow.provider_ref = providerRef;

    const upstreamStatus = String(nested.status || resJson.status || '').toLowerCase();
    if (['success', 'succeeded', 'completed', 'paid'].includes(upstreamStatus)) {
      settleDalipayPayment(reference, providerRef, nowMs());
      return res.json({
        ok: true,
        reference,
        status: 'completed',
        amountTzs: pkg.amountTzs,
        packageLabel: pkg.label,
        user: sanitizeUser(req.user),
        message: 'Malipo yamethibitishwa! Salio lako limesasishwa.',
      });
    }

    return res.json({
      ok: true,
      reference,
      status: 'pending',
      amountTzs: pkg.amountTzs,
      packageLabel: pkg.label,
      message: 'Ombi la malipo limetumwa kwenye simu yako. Weka PIN kukamilisha.',
    });
  } catch {
    paymentRow.status = 'failed';
    return res.status(502).json({ error: 'Imeshindwa kuwasiliana na mfumo wa malipo.', reference });
  }
});

app.get('/api/payments/status/:reference', requireAuth, async (req, res) => {
  const reference = sanitizeIdentifier(req.params.reference);
  if (!reference) return res.status(404).json({ error: 'Muamala haupatikani.' });
  const payment = db.payments.find((p) => p.reference === reference && p.user_id === req.userId);
  if (!payment) return res.status(404).json({ error: 'Muamala haupatikani.' });

  const dp = getDalipayConfig();
  const providerRef = sanitizeIdentifier(String(payment.provider_ref || ''));
  if (payment.status === 'pending' && providerRef && dp.public_key && dp.secret_key) {
    try {
      const { rawBase } = resolveDalipayUrls(dp);
      const stResp = await fetch(`${rawBase}/api/v1/collections/${providerRef}/status`, {
        headers: {
          Accept: 'application/json',
          'X-Public-Key': dp.public_key,
          'X-Secret-Key': dp.secret_key,
        },
      });
      if (stResp.ok) {
        const stJson = await stResp.json().catch(() => ({}));
        const nested = stJson.data && typeof stJson.data === 'object' ? stJson.data : {};
        const upstreamStatus = String(nested.status || stJson.status || '').toLowerCase();
        if (['success', 'succeeded', 'completed', 'paid'].includes(upstreamStatus)) {
          settleDalipayPayment(reference, providerRef, nowMs());
        } else if (['failed', 'cancelled', 'canceled', 'expired'].includes(upstreamStatus)) {
          payment.status = 'failed';
        }
      }
    } catch {
      // ignore poll error
    }
  }

  res.json({
    reference: payment.reference,
    status: payment.status,
    packageLabel: payment.package_label,
    amountTzs: Number(payment.amount_tzs),
    user: sanitizeUser(req.user),
  });
});

function handleDalipayWebhook(req, res) {
  const callbackSecret = getDalipayConfig().callback_secret;
  if (!callbackSecret) return res.status(503).json({ error: 'Webhook not available.' });
  const rawBody = req.rawBody;
  const sigHeader = String(
    req.headers['x-dalipay-signature'] || req.headers['x-webhook-signature'] || req.headers['x-signature'] || ''
  ).trim();
  if (!rawBody || !sigHeader) return res.status(401).json({ error: 'Missing webhook signature.' });

  const cleanedSig = sigHeader.toLowerCase().startsWith('sha256=') ? sigHeader.slice(7) : sigHeader;
  const expectedHex = crypto.createHmac('sha256', callbackSecret).update(rawBody).digest('hex');
  const a = Buffer.from(cleanedSig.toLowerCase());
  const b = Buffer.from(expectedHex);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const payload = req.body && typeof req.body === 'object' ? req.body : {};
  const eventData = payload.data && typeof payload.data === 'object' ? payload.data : {};
  const reference = sanitizeIdentifier(
    String(
      eventData.external_id ||
        payload.external_id ||
        payload.reference ||
        payload.order_id ||
        payload.merchant_reference ||
        ''
    )
  );
  const statusRaw = String(eventData.status || payload.status || payload.event || '').toLowerCase();
  const providerRef = sanitizeIdentifier(
    String(eventData.uuid || eventData.reference || payload.transaction_id || payload.id || '')
  );
  if (!reference) return res.status(400).json({ error: 'Missing payment reference.' });

  if (['success', 'succeeded', 'completed', 'paid', 'payment.success', 'collection.success'].includes(statusRaw)) {
    const out = settleDalipayPayment(reference, providerRef, nowMs());
    if (!out.ok) return res.status(out.status_code || 404).json({ error: out.error });
    return res.json({ received: true, status: 'completed' });
  }
  if (['failed', 'cancelled', 'canceled', 'expired', 'payment.failed', 'collection.failed'].includes(statusRaw)) {
    const p = db.payments.find((x) => x.reference === reference && x.status === 'pending');
    if (p) p.status = 'failed';
    return res.json({ received: true, status: 'failed' });
  }
  return res.json({ received: true, status: statusRaw || 'ignored' });
}

app.post('/api/payments/dalipay/webhook', handleDalipayWebhook);
app.post('/api/payments/dalipay/callback', handleDalipayWebhook);

// ----------------------------------------------------------------------------
// Ads, Notifications & Push
// ----------------------------------------------------------------------------
function safeLink(raw, maxLen = 600) {
  const u = String(raw || '').trim();
  if (!u || u.length > maxLen) return '';
  for (const ch of u) {
    if (ch.charCodeAt(0) < 32) return '';
  }
  const low = u.toLowerCase();
  if (low.startsWith('https://') || low.startsWith('http://') || low.startsWith('tel:') || low.startsWith('mailto:')) {
    return u;
  }
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  return '';
}

function getAdsRaw() {
  const v = db.settings.get('ads');
  return v && Array.isArray(v.items) ? v.items : [];
}

app.get('/api/ads', (_req, res) => {
  const items = getAdsRaw().filter((a) => a && typeof a === 'object' && a.active !== false);
  res.json({ ads: items.slice(0, AD_MAX_ITEMS) });
});

app.get('/media/ad/:aid', (req, res) => {
  const aid = req.params.aid || '';
  if (!AD_ID_RE.test(aid)) return res.status(404).end();
  const entry = db.settings.get(`adimg_${aid}`);
  const m = AD_IMG_RE.exec((entry && entry.data) || '');
  if (!m) return res.status(404).end();
  res.setHeader('Content-Type', `image/${m[1]}`);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(Buffer.from(m[2], 'base64'));
});

app.get('/api/push/key', (_req, res) => {
  const vp = getVapidConfig();
  const pub = vp.vapid_public_key;
  const priv = vp.vapid_private_key;
  const ready = Boolean(pub && priv);
  res.json({ configured: ready, publicKey: ready ? pub : '' });
});

function pushHostAllowed(endpoint) {
  try {
    const u = new URL(endpoint);
    const host = (u.hostname || '').toLowerCase();
    if (u.protocol !== 'https:' || !host) return false;
    const extra = String(process.env.PUSH_ALLOWED_HOSTS || '')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    return [...PUSH_HOST_SUFFIXES, ...extra].some((suf) => host === suf || host.endsWith('.' + suf));
  } catch {
    return false;
  }
}

app.post('/api/push/subscribe', (req, res) => {
  if (rateLimited(`push_sub:${clientIp(req)}`, 40, 3600)) {
    return res.status(429).json({ error: 'Maombi mengi mno. Tafadhali subiri kidogo kisha ujaribu tena.' });
  }
  const d = req.body || {};
  const endpoint = String(d.endpoint || '').trim();
  const keys = d.keys && typeof d.keys === 'object' ? d.keys : {};
  const p256dh = String(keys.p256dh || '').trim();
  const auth = String(keys.auth || '').trim();
  if (
    !endpoint ||
    endpoint.length > 1500 ||
    !pushHostAllowed(endpoint) ||
    !(60 <= p256dh.length && p256dh.length <= 128 && B64URL_RE.test(p256dh)) ||
    !(16 <= auth.length && auth.length <= 40 && B64URL_RE.test(auth))
  ) {
    return res.status(400).json({ error: 'Taarifa za arifa si sahihi.' });
  }
  const token = getTokenFromReq(req);
  const verified = token ? verifyTokenFull(token) : null;
  let uid = verified ? verified[0] : null;
  if (uid !== null && !db.users.some((u) => u.id === uid)) uid = null;

  const prev = db.pushSubscriptions.get(endpoint);
  db.pushSubscriptions.set(endpoint, {
    endpoint,
    p256dh,
    auth,
    user_id: uid !== null ? uid : prev?.user_id ?? null,
    user_agent: cleanText(req.headers['user-agent'] || '', 200),
    created_at: prev?.created_at || nowMs(),
    updated_at: nowMs(),
  });
  res.json({ ok: true });
});

app.post('/api/push/unsubscribe', (req, res) => {
  const endpoint = String((req.body || {}).endpoint || '').trim().slice(0, 1500);
  if (endpoint && !rateLimited(`push_unsub:${clientIp(req)}`, 40, 3600)) {
    db.pushSubscriptions.delete(endpoint);
  }
  res.json({ ok: true });
});

app.get('/api/notifications', (req, res) => {
  if (rateLimited(`notif_list:${clientIp(req)}`, 120, 60)) {
    return res.status(429).json({ error: 'Maombi mengi mno. Tafadhali subiri kidogo kisha ujaribu tena.' });
  }
  const items = [...db.pushMessages].sort((a, b) => b.id - a.id).slice(0, 30);
  res.json({ items });
});

// ----------------------------------------------------------------------------
// Support Chat API Routes
// ----------------------------------------------------------------------------
function chatJson(m) {
  return {
    id: m.id,
    sender: m.sender,
    body: m.body || '',
    img: Boolean(m.has_image),
    at: m.created_at,
    read: Boolean(m.read),
  };
}

function chatPreview(body, hasImage) {
  const t = String(body || '').trim().replace(/\n/g, ' ');
  if (hasImage && !t) return '📷 Picha';
  return (hasImage ? '📷 ' : '') + t.slice(0, 110);
}

function parseChatPayload(bodyRaw, imageRaw) {
  const body = cleanMultiline(bodyRaw || '', 2000);
  let image = null;
  if (imageRaw) {
    const parsed = parseImageDataUrl(imageRaw, 1200000);
    if (!parsed) return { error: 'Picha si sahihi au ni kubwa mno (kikomo ni takriban 800KB).' };
    image = parsed.dataUrl;
  }
  if (!body && !image) return { error: 'Andika ujumbe au chagua picha.' };
  return { body, image };
}

function fetchChatThread(uid, after, viewer) {
  const other = viewer === 'user' ? 'admin' : 'user';
  const mine = viewer === 'user' ? 'user' : 'admin';
  const rows = db.supportMessages
    .filter((m) => m.user_id === uid && (after > 0 ? m.id > after : true))
    .sort((a, b) => a.id - b.id)
    .slice(after > 0 ? 0 : -200);
  for (const m of rows) {
    if (m.sender === other && !m.read) m.read = true;
  }
  const myRead = db.supportMessages.filter((m) => m.user_id === uid && m.sender === mine && m.read);
  const readUpTo = myRead.length ? myRead[myRead.length - 1].id : 0;
  return { messages: rows.map(chatJson), readUpTo };
}

app.get('/api/support/messages', requireAuth, (req, res) => {
  const after = Math.max(0, Number.parseInt(String(req.query.after || '0'), 10) || 0);
  res.json(fetchChatThread(req.userId, after, 'user'));
});

app.post('/api/support/send', requireAuth, (req, res) => {
  if (rateLimited(`support_send:${req.userId}`, 40, 3600) || rateLimited(`support_send_min:${req.userId}`, 12, 60)) {
    return res.status(429).json({ error: 'Unatuma ujumbe haraka mno. Subiri kidogo kisha ujaribu tena.' });
  }
  const d = req.body || {};
  const parsed = parseChatPayload(d.body, d.image);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const msg = {
    id: db.seq.support_messages++,
    user_id: req.userId,
    sender: 'user',
    body: parsed.body,
    image: parsed.image,
    has_image: Boolean(parsed.image),
    read: false,
    created_at: nowMs(),
  };
  db.supportMessages.push(msg);
  res.json({ ok: true, message: chatJson(msg) });
});

app.get('/api/support/unread', requireAuth, (req, res) => {
  const unread = db.supportMessages.filter((m) => m.user_id === req.userId && m.sender === 'admin' && !m.read).length;
  res.json({ unread });
});

app.get('/api/support/image/:mid', requireAuth, (req, res) => {
  const mid = Number.parseInt(req.params.mid, 10);
  const msg = db.supportMessages.find((m) => m.id === mid);
  if (!msg || !msg.image) return res.status(404).end();
  if (!req.isAdmin && msg.user_id !== req.userId) return res.status(403).end();
  const parsed = parseImageDataUrl(msg.image, 2400000);
  if (!parsed) return res.status(404).end();
  res.setHeader('Content-Type', parsed.mime);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  res.send(parsed.buf);
});

app.get('/api/admin/support/threads', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const have = new Set(String(req.query.have || '').split(',').filter(Boolean));
  const threads = new Map();
  for (let i = db.supportMessages.length - 1; i >= 0; i--) {
    const r = db.supportMessages[i];
    let t = threads.get(r.user_id);
    if (!t) {
      t = { userId: r.user_id, last: r, unread: 0 };
      threads.set(r.user_id, t);
    }
    if (r.sender === 'user' && !r.read) t.unread++;
  }
  const out = [];
  for (const [uid, t] of threads.entries()) {
    const u = db.users.find((x) => x.id === uid);
    if (!u) continue;
    if (
      q &&
      !(u.full_name || '').toLowerCase().includes(q) &&
      !(u.phone || '').includes(q) &&
      !(u.email || '').toLowerCase().includes(q)
    ) {
      continue;
    }
    const item = {
      userId: uid,
      name: u.full_name || '',
      phone: u.phone || '',
      blocked: Boolean(u.is_blocked),
      unread: t.unread,
      lastId: t.last.id,
      lastSender: t.last.sender,
      preview: chatPreview(t.last.body, t.last.has_image),
      at: t.last.created_at,
    };
    if (!have.has(String(uid))) item.avatar = u.avatar || '';
    out.push(item);
  }
  out.sort((a, b) => (a.unread === 0) - (b.unread === 0) || b.lastId - a.lastId);
  res.json({ threads: out, totalUnread: out.reduce((s, x) => s + x.unread, 0) });
});

app.get('/api/admin/support/unread', requireAuth, requireAdmin, (_req, res) => {
  const unread = db.supportMessages.filter((m) => m.sender === 'user' && !m.read).length;
  res.json({ unread });
});

app.get('/api/admin/support/thread/:uid', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const after = Math.max(0, Number.parseInt(String(req.query.after || '0'), 10) || 0);
  const out = fetchChatThread(uid, after, 'admin');
  if (after === 0) {
    const u = db.users.find((x) => x.id === uid);
    if (!u) return res.status(404).json({ error: 'Mtumiaji hapatikani.' });
    out.user = {
      id: uid,
      name: u.full_name || '',
      phone: u.phone || '',
      email: u.email || '',
      avatar: u.avatar || '',
      coins: Number(u.coins || 0),
      isUnlimited: Number(u.unlimited_until || 0) > nowMs(),
      blocked: Boolean(u.is_blocked),
      createdAt: Number(u.created_at || 0),
    };
  }
  res.json(out);
});

app.post('/api/admin/support/thread/:uid/send', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const u = db.users.find((x) => x.id === uid);
  if (!u) return res.status(404).json({ error: 'Mtumiaji hapatikani.' });
  const d = req.body || {};
  const parsed = parseChatPayload(d.body, d.image);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const msg = {
    id: db.seq.support_messages++,
    user_id: uid,
    sender: 'admin',
    body: parsed.body,
    image: parsed.image,
    has_image: Boolean(parsed.image),
    read: false,
    created_at: nowMs(),
  };
  db.supportMessages.push(msg);
  res.json({ ok: true, message: chatJson(msg) });
});

// ----------------------------------------------------------------------------
// Admin API Routes
// ----------------------------------------------------------------------------
function isTrashed(p, cut = nowMs() - TRASH_AFTER_MS) {
  return (p.status === 'pending' || p.status === 'failed') && Number(p.created_at || 0) < cut;
}

app.get('/api/admin/costs', requireAuth, requireAdmin, (_req, res) => {
  res.json({ costs: baseCosts(getSettingsObj()) });
});

app.put('/api/admin/costs', requireAuth, requireAdmin, (req, res) => {
  const data = req.body || {};
  const costs = {};
  for (const k of GEN_TYPES) {
    const v = Number.parseInt(data[k], 10);
    if (!Number.isFinite(v) || v < 1 || v > 1000) {
      return res.status(400).json({ error: 'Coins ziwe 1 hadi 1,000.' });
    }
    costs[k] = v;
  }
  db.settings.set('costs', costs);
  res.json({ ok: true, costs });
});

app.get('/api/admin/withdrawals', requireAuth, requireAdmin, (_req, res) => {
  const items = [...db.withdrawals]
    .sort((a, b) => (b.at || b.created_at) - (a.at || a.created_at) || b.id - a.id);
  res.json({ items });
});

app.post('/api/admin/withdrawals', requireAuth, requireAdmin, (req, res) => {
  const d = req.body || {};
  const amt = Number.parseInt(d.amount, 10) || 0;
  const fee = Math.max(0, Number.parseInt(d.fee, 10) || 0);
  if (amt <= 0 || amt > 1_000_000_000) return res.status(400).json({ error: 'Weka kiasi sahihi.' });
  if (fee > amt) return res.status(400).json({ error: 'Ada haiwezi kuzidi kiasi.' });
  const withdrawn = db.withdrawals.reduce((s, r) => s + Number(r.amount_tzs), 0);
  const avail =
    db.payments.filter((x) => x.status === 'completed' && x.amount_tzs > 0).reduce((s, x) => s + x.amount_tzs, 0) -
    withdrawn;
  if (amt > avail) return res.status(400).json({ error: `Kiasi kinazidi salio lililopo (TZS ${Math.max(0, avail).toLocaleString()}).` });
  const ts = nowMs();
  const at = Number.isFinite(Number(d.at)) && Number(d.at) > 0 ? Number(d.at) : ts;
  const row = {
    id: db.seq.withdrawals++,
    amount_tzs: amt,
    fee_tzs: fee,
    note: cleanText(d.note, 120),
    created_at: ts,
    at,
  };
  db.withdrawals.push(row);
  res.json({ ok: true, id: row.id });
});

app.patch('/api/admin/withdrawals/:wid', requireAuth, requireAdmin, (req, res) => {
  const wid = Number.parseInt(req.params.wid, 10);
  const row = db.withdrawals.find((w) => w.id === wid);
  if (!row) return res.status(404).json({ error: 'Rekodi haipatikani.' });
  const d = req.body || {};
  const amt = Number.parseInt(d.amount, 10) || 0;
  const fee = Math.max(0, Number.parseInt(d.fee, 10) || 0);
  if (amt <= 0 || amt > 1_000_000_000) return res.status(400).json({ error: 'Weka kiasi sahihi.' });
  if (fee > amt) return res.status(400).json({ error: 'Ada haiwezi kuzidi kiasi.' });
  const otherWithdrawn = db.withdrawals.filter((w) => w.id !== wid).reduce((s, r) => s + Number(r.amount_tzs), 0);
  const avail =
    db.payments.filter((x) => x.status === 'completed' && x.amount_tzs > 0).reduce((s, x) => s + x.amount_tzs, 0) -
    otherWithdrawn;
  if (amt > avail) return res.status(400).json({ error: `Kiasi kinazidi salio lililopo (TZS ${Math.max(0, avail).toLocaleString()}).` });
  row.amount_tzs = amt;
  row.fee_tzs = fee;
  if ('note' in d) row.note = cleanText(d.note, 120);
  if (Number.isFinite(Number(d.at)) && Number(d.at) > 0) row.at = Number(d.at);
  res.json({ ok: true });
});

app.delete('/api/admin/withdrawals/:wid', requireAuth, requireAdmin, (req, res) => {
  const wid = Number.parseInt(req.params.wid, 10);
  db.withdrawals = db.withdrawals.filter((w) => w.id !== wid);
  res.json({ ok: true });
});

app.get('/api/admin/stats', requireAuth, requireAdmin, (_req, res) => {
  const cut = nowMs() - TRASH_AFTER_MS;
  const done = db.payments.filter((x) => x.status === 'completed' && x.amount_tzs > 0);
  const today = Math.floor((nowMs() + 3 * 3600000) / DAY_MS);
  const daily = new Array(60).fill(0);
  for (const x of done) {
    const age = today - Math.floor((Number(x.created_at) + 3 * 3600000) / DAY_MS);
    if (age >= 0 && age < 60) daily[age] += Number(x.amount_tzs);
  }
  const services = {};
  for (const g of db.generations) services[g.doc_type] = (services[g.doc_type] || 0) + 1;
  const day0 = today * DAY_MS - 3 * 3600000;
  const nowm = nowMs();
  const recent = [...done]
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, 5)
    .map((x) => ({ label: x.package_label || '', amount: x.amount_tzs, at: x.created_at }));

  res.json({
    newToday: db.users.filter((u) => u.created_at >= day0).length,
    newWeek: db.users.filter((u) => u.created_at >= day0 - 6 * DAY_MS).length,
    unlimitedActive: db.users.filter((u) => Number(u.unlimited_until || 0) > nowm).length,
    docsToday: db.generations.filter((g) => g.created_at >= day0).length,
    recent,
    users: db.users.length,
    blocked: db.users.filter((u) => u.is_blocked).length,
    revenue: done.reduce((s, x) => s + Number(x.amount_tzs), 0),
    withdrawn: db.withdrawals.reduce((s, w) => s + Number(w.amount_tzs), 0),
    fees: db.withdrawals.reduce((s, w) => s + Number(w.fee_tzs || 0), 0),
    completed: done.length,
    pending: db.payments.filter((x) => x.status === 'pending' && !isTrashed(x, cut)).length,
    failed: db.payments.filter((x) => x.status === 'failed' && !isTrashed(x, cut)).length,
    trash: db.payments.filter((x) => isTrashed(x, cut)).length,
    documents: db.generations.length,
    today: daily[0],
    week: daily.slice(0, 7).reduce((a, b) => a + b, 0),
    month: daily.slice(0, 30).reduce((a, b) => a + b, 0),
    daily: daily.slice(0, 14).reverse(),
    series: [...daily].reverse(),
    today_day: today,
    services,
  });
});

app.get('/api/admin/payments', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const st = String(req.query.status || '');
  const trash = req.query.view === 'trash';
  const cut = nowMs() - TRASH_AFTER_MS;

  let rows = [...db.payments];
  if (trash) rows = rows.filter((p) => isTrashed(p, cut));
  else if (st === 'completed') rows = rows.filter((p) => p.status === 'completed');
  else if (st === 'pending' || st === 'failed') rows = rows.filter((p) => p.status === st && p.created_at >= cut);
  else rows = rows.filter((p) => p.status === 'completed' || p.created_at >= cut);

  if (q) {
    const qAlt = q.startsWith('0') && /^\d+$/.test(q.slice(1)) ? '255' + q.slice(1) : null;
    rows = rows.filter(
      (p) =>
        p.reference.toLowerCase().includes(q) ||
        p.provider_ref.toLowerCase().includes(q) ||
        p.phone_number.toLowerCase().includes(q) ||
        (qAlt && p.phone_number.includes(qAlt))
    );
  }
  const fromTs = /^\d+$/.test(String(req.query.from || '')) ? Number(req.query.from) : null;
  const toTs = /^\d+$/.test(String(req.query.to || '')) ? Number(req.query.to) : null;
  if (fromTs !== null) rows = rows.filter((p) => p.created_at >= fromTs);
  if (toTs !== null) rows = rows.filter((p) => p.created_at < toTs);

  const offset = /^\d+$/.test(String(req.query.offset || '')) ? Number(req.query.offset) : 0;
  const paged = rows
    .sort((a, b) => b.created_at - a.created_at)
    .slice(offset, offset + 100)
    .map((p) => {
      const u = db.users.find((usr) => usr.id === p.user_id) || {};
      return {
        ...p,
        user: { name: u.full_name || '', email: u.email || '', phone: u.phone || '' },
      };
    });

  const sales = db.payments.filter(
    (p) =>
      p.status === 'completed' &&
      p.amount_tzs > 0 &&
      (fromTs === null || p.created_at >= fromTs) &&
      (toTs === null || p.created_at < toTs)
  );
  res.json({
    payments: paged,
    trashCount: db.payments.filter((p) => isTrashed(p, cut)).length,
    periodTotal: sales.reduce((s, p) => s + p.amount_tzs, 0),
    periodCount: sales.length,
  });
});

app.delete('/api/admin/payments/:reference', requireAuth, requireAdmin, (req, res) => {
  const ref = sanitizeIdentifier(req.params.reference);
  const p = db.payments.find((x) => x.reference === ref);
  if (!p) return res.status(404).json({ error: 'Muamala haupatikani.' });
  if (!isTrashed(p)) return res.status(400).json({ error: 'Muamala huu haupo Trash.' });
  db.payments = db.payments.filter((x) => x.reference !== ref);
  res.json({ ok: true });
});

app.delete('/api/admin/trash', requireAuth, requireAdmin, (_req, res) => {
  const cut = nowMs() - TRASH_AFTER_MS;
  const before = db.payments.length;
  db.payments = db.payments.filter((p) => !isTrashed(p, cut));
  res.json({ ok: true, deleted: before - db.payments.length, kept: 0 });
});

app.post('/api/admin/payments/:reference/settle', requireAuth, requireAdmin, (req, res) => {
  const ref = sanitizeIdentifier(req.params.reference);
  const out = settleDalipayPayment(ref, '', nowMs());
  if (!out.ok) return res.status(404).json({ error: out.error || 'Imeshindwa.' });
  res.json({ ok: true });
});

app.get('/api/admin/generations', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const tp = String(req.query.type || '');
  let rows = [...db.generations];
  if (GEN_TYPES.includes(tp)) rows = rows.filter((g) => g.doc_type === tp);
  if (q) {
    const qAlt = q.startsWith('0') && /^\d+$/.test(q.slice(1)) ? '255' + q.slice(1) : null;
    const matchedUids = new Set(
      db.users
        .filter(
          (u) =>
            (u.full_name || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q) ||
            (u.phone || '').toLowerCase().includes(q) ||
            (qAlt && (u.phone || '').includes(qAlt))
        )
        .map((u) => u.id)
    );
    rows = rows.filter((g) => g.doc_label.toLowerCase().includes(q) || matchedUids.has(g.user_id));
  }
  const out = rows
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, 150)
    .map((g) => {
      const u = db.users.find((usr) => usr.id === g.user_id) || {};
      return {
        ...g,
        user: {
          id: u.id,
          name: u.full_name || '',
          email: u.email || '',
          phone: u.phone || '',
          blocked: Boolean(u.is_blocked),
        },
      };
    });
  const counts = Object.fromEntries(GEN_TYPES.map((k) => [k, 0]));
  for (const g of db.generations) {
    if (g.doc_type in counts) counts[g.doc_type]++;
  }
  res.json({ generations: out, counts, total: db.generations.length });
});

app.get('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const flt = String(req.query.filter || '');
  const offset = /^\d+$/.test(String(req.query.offset || '')) ? Number(req.query.offset) : 0;
  let rows = [...db.users];
  if (q) {
    const qAlt = q.startsWith('0') && /^\d+$/.test(q.slice(1)) ? '255' + q.slice(1) : null;
    rows = rows.filter(
      (u) =>
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (qAlt && (u.phone || '').includes(qAlt))
    );
  }
  if (flt === 'unlimited') rows = rows.filter((u) => Number(u.unlimited_until || 0) > nowMs());
  else if (flt === 'blocked') rows = rows.filter((u) => u.is_blocked);
  else if (flt === 'nobuy') {
    const buyers = new Set(db.payments.filter((p) => p.status === 'completed' && p.amount_tzs > 0).map((p) => p.user_id));
    rows = rows.filter((u) => !buyers.has(u.id));
  }
  const paged = rows
    .sort((a, b) => b.created_at - a.created_at)
    .slice(offset, offset + 100)
    .map((u) => ({
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      phone: u.phone,
      coins: u.coins,
      unlimited_until: u.unlimited_until,
      is_blocked: u.is_blocked,
      created_at: u.created_at,
      isAdmin: isAdminRow(u),
      isUnlimited: Number(u.unlimited_until || 0) > nowMs(),
    }));
  res.json({ users: paged });
});

app.get('/api/admin/users/:uid/history', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const payments = db.payments.filter((p) => p.user_id === uid).sort((a, b) => b.created_at - a.created_at).slice(0, 200);
  const documents = db.generations.filter((g) => g.user_id === uid).sort((a, b) => b.created_at - a.created_at).slice(0, 200);
  res.json({ payments, documents });
});

app.get('/api/admin/users/:uid/profile', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const u = db.users.find((x) => x.id === uid);
  if (!u) return res.status(404).json({ error: 'Mtumiaji hapatikani.' });
  const pays = db.payments
    .filter((p) => p.user_id === uid)
    .sort((a, b) => b.created_at - a.created_at)
    .map((p) => {
      const pid = String(p.package_id || '');
      const kind = pid === 'admin-adjust' ? 'admin' : pid.startsWith('gift@') ? 'gift' : p.amount_tzs > 0 ? 'buy' : 'other';
      return { ...p, kind, trashed: isTrashed(p), offer: kind === 'buy' && pid.includes('@') };
    });
  const gens = db.generations.filter((g) => g.user_id === uid).sort((a, b) => b.created_at - a.created_at);
  const done = pays.filter((p) => p.status === 'completed');
  const buys = done.filter((p) => p.kind === 'buy');
  const credited = done.reduce((s, p) => s + p.coins_awarded, 0);
  const used = gens.reduce((s, g) => s + g.coins_spent, 0);
  const balance = Number(u.coins || 0);

  const EAT = 3 * 3600000;
  const todayDay = Math.floor((nowMs() + EAT) / DAY_MS);
  const dailyDocs = new Array(30).fill(0);
  const dailyTzs = new Array(30).fill(0);
  const hours = new Array(24).fill(0);
  const activeDays = new Set();
  const bucket = (ts, kind, tzs = 0) => {
    if (!ts) return;
    const local = Number(ts) + EAT;
    const day = Math.floor(local / DAY_MS);
    activeDays.add(day);
    hours[Math.floor((local % DAY_MS) / 3600000)] += 1;
    const age = todayDay - day;
    if (age >= 0 && age < 30) {
      if (kind === 'doc') dailyDocs[29 - age] += 1;
      else dailyTzs[29 - age] += tzs;
    }
  };
  for (const g of gens) bucket(g.created_at, 'doc');
  for (const p of buys) bucket(p.created_at, 'pay', p.amount_tzs);

  const byType = {};
  for (const g of gens) {
    if (!byType[g.doc_type]) byType[g.doc_type] = { count: 0, coins: 0, free: 0 };
    byType[g.doc_type].count += 1;
    byType[g.doc_type].coins += g.coins_spent;
    if (!g.coins_spent) byType[g.doc_type].free += 1;
  }
  const byPkg = new Map();
  for (const p of buys) {
    const lbl = p.package_label || '—';
    const cur = byPkg.get(lbl) || { label: lbl, count: 0, tzs: 0 };
    cur.count += 1;
    cur.tzs += p.amount_tzs;
    byPkg.set(lbl, cur);
  }
  const topPackages = [...byPkg.values()].sort((a, b) => b.tzs - a.tzs || b.count - a.count).slice(0, 5);
  const firstPay = buys.length ? Math.min(...buys.map((p) => p.created_at)) : 0;
  const lastPay = buys.length ? Math.max(...buys.map((p) => p.created_at)) : 0;
  const firstDoc = gens.length ? Math.min(...gens.map((g) => g.created_at)) : 0;
  const lastDoc = gens.length ? Math.max(...gens.map((g) => g.created_at)) : 0;

  const claims = db.deviceClaims.filter((c) => c.user_id === uid);
  const myTokens = new Set(claims.map((c) => c.cookie_token).filter(Boolean));
  const myDevs = new Set(claims.map((c) => c.device_id).filter(Boolean));
  const otherClaims = db.deviceClaims.filter(
    (c) => c.user_id && c.user_id !== uid && (myTokens.has(c.cookie_token) || myDevs.has(c.device_id))
  );
  const sharedTokens = new Set(otherClaims.map((c) => c.cookie_token).filter(Boolean));
  const sharedDevs = new Set(otherClaims.map((c) => c.device_id).filter(Boolean));
  const relMap = new Map();
  for (const o of otherClaims) {
    const ru = db.users.find((x) => x.id === o.user_id);
    if (!ru) continue;
    let rec = relMap.get(ru.id);
    if (!rec) {
      rec = {
        id: ru.id,
        name: ru.full_name || '',
        phone: ru.phone || '',
        email: ru.email || '',
        blocked: Boolean(ru.is_blocked),
        createdAt: Number(ru.created_at || 0),
        viaSet: new Set(),
      };
      relMap.set(ru.id, rec);
    }
    if (o.device_id && myDevs.has(o.device_id)) rec.viaSet.add('device');
    if (o.cookie_token && myTokens.has(o.cookie_token)) rec.viaSet.add('cookie');
  }
  const related = [...relMap.values()].map(({ viaSet, ...rest }) => ({ ...rest, via: [...viaSet].sort() }));
  const devices = claims.map((c) => ({
    device: c.device_id ? `…${c.device_id.slice(-6)}` : '—',
    at: c.created_at,
    shared: (c.device_id && sharedDevs.has(c.device_id)) || (c.cookie_token && sharedTokens.has(c.cookie_token)),
  }));
  const push = [...db.pushSubscriptions.values()]
    .filter((s) => s.user_id === uid)
    .map((s) => ({ ua: String(s.user_agent || '').slice(0, 220), at: Number(s.created_at || 0), updated: Number(s.updated_at || 0) }));

  res.json({
    user: {
      ...sanitizeUser(u),
      resetFails: u.reset_fails || 0,
      resetLockedUntil: u.reset_locked_until || 0,
      hasSession: Boolean(u.session_id),
      lastLoginAt: u.last_login_at || 0,
      lastSeenAt: u.last_seen_at || 0,
      loginCount: u.login_count || 0,
      adminNote: u.admin_note || '',
      trackingReady: true,
      noteReady: true,
    },
    summary: {
      spentTzs: buys.reduce((s, p) => s + p.amount_tzs, 0),
      buyCount: buys.length,
      avgBuyTzs: buys.length ? Math.round(buys.reduce((s, p) => s + p.amount_tzs, 0) / buys.length) : 0,
      maxBuyTzs: buys.reduce((m, p) => Math.max(m, p.amount_tzs), 0),
      unlimitedDaysBought: done.reduce((s, p) => s + p.unlimited_days, 0),
      pending: pays.filter((p) => p.status === 'pending' && !p.trashed).length,
      failed: pays.filter((p) => p.status === 'failed').length,
      trashed: pays.filter((p) => p.trashed).length,
      offerBuys: buys.filter((p) => p.offer).length,
      docs: gens.length,
      docsFree: gens.filter((g) => !g.coins_spent).length,
      firstPay,
      lastPay,
      firstDoc,
      lastDoc,
      activeDays: activeDays.size,
      lastActivity: Math.max(u.last_seen_at || 0, u.last_login_at || 0, lastPay, lastDoc),
      byType,
      topPackages,
      dailyDocs,
      dailyTzs,
      hours,
    },
    coins: {
      bought: buys.reduce((s, p) => s + p.coins_awarded, 0),
      gifts: done.filter((p) => p.kind === 'gift').reduce((s, p) => s + p.coins_awarded, 0),
      adminAdded: done.filter((p) => p.kind === 'admin' && p.coins_awarded > 0).reduce((s, p) => s + p.coins_awarded, 0),
      adminRemoved: -done.filter((p) => p.kind === 'admin' && p.coins_awarded < 0).reduce((s, p) => s + p.coins_awarded, 0),
      credited,
      used,
      expected: Math.max(0, credited - used),
      balance,
      diff: balance - Math.max(0, credited - used),
    },
    payments: pays.slice(0, 1000),
    documents: gens.slice(0, 1000),
    devices,
    push,
    related,
    truncated: pays.length > 1000 || gens.length > 1000,
    generatedAt: nowMs(),
  });
});

function getAdminTarget(uid, res, currentUserId) {
  const row = db.users.find((u) => u.id === uid);
  if (!row) {
    res.status(404).json({ error: 'Mtumiaji hapatikani.' });
    return null;
  }
  if (isAdminRow(row) || uid === currentUserId) {
    res.status(400).json({ error: 'Huwezi kufanya hivi kwa akaunti ya admin.' });
    return null;
  }
  return row;
}

app.post('/api/admin/users/:uid/note', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const row = db.users.find((u) => u.id === uid);
  if (!row) return res.status(404).json({ error: 'Mtumiaji hapatikani.' });
  row.admin_note = cleanText((req.body || {}).note, 600);
  res.json({ ok: true, note: row.admin_note });
});

app.post('/api/admin/users/:uid/logout', requireAuth, requireAdmin, (req, res) => {
  const row = getAdminTarget(Number.parseInt(req.params.uid, 10), res, req.userId);
  if (!row) return;
  row.session_id = newSessionId();
  res.json({ ok: true });
});

app.post('/api/admin/users/:uid/block', requireAuth, requireAdmin, (req, res) => {
  const row = getAdminTarget(Number.parseInt(req.params.uid, 10), res, req.userId);
  if (!row) return;
  row.is_blocked = Boolean((req.body || {}).blocked);
  res.json({ ok: true });
});

app.post('/api/admin/users/:uid/password', requireAuth, requireAdmin, (req, res) => {
  const row = getAdminTarget(Number.parseInt(req.params.uid, 10), res, req.userId);
  if (!row) return;
  const pw = String((req.body || {}).newPassword || '').trim() || generateInitialPassword();
  if (pw.length < MIN_PASSWORD_LEN || pw.length > MAX_PASSWORD_LEN) {
    return res.status(400).json({ error: `Nenosiri jipya liwe na herufi ${MIN_PASSWORD_LEN} hadi ${MAX_PASSWORD_LEN}.` });
  }
  row.password_hash = hashPassword(pw);
  row.must_change_password = true;
  row.session_id = newSessionId();
  res.json({ ok: true, password: pw });
});

app.delete('/api/admin/users/:uid', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const row = getAdminTarget(uid, res, req.userId);
  if (!row) return;
  db.users = db.users.filter((u) => u.id !== uid);
  for (const p of db.payments) {
    if (p.user_id === uid) p.user_id = null;
  }
  for (const g of db.generations) {
    if (g.user_id === uid) g.user_id = null;
  }
  for (const c of db.deviceClaims) {
    if (c.user_id === uid) c.user_id = null;
  }
  db.supportMessages = db.supportMessages.filter((m) => m.user_id !== uid);
  res.json({ ok: true });
});

app.post('/api/admin/users/:uid/coins', requireAuth, requireAdmin, (req, res) => {
  const uid = Number.parseInt(req.params.uid, 10);
  const row = getAdminTarget(uid, res, req.userId);
  if (!row) return;
  const delta = Number.parseInt((req.body || {}).delta, 10);
  if (!Number.isFinite(delta)) return res.status(400).json({ error: 'Weka namba sahihi.' });
  if (delta < -100000 || delta > 100000) return res.status(400).json({ error: 'Kiasi ni kikubwa mno.' });
  const oldCoins = Number(row.coins || 0);
  const newCoins = Math.max(0, oldCoins + delta);
  row.coins = newCoins;
  if (newCoins !== oldCoins) {
    const ts = nowMs();
    db.payments.push({
      id: db.seq.payments++,
      reference: `ADJ-${ts}-${crypto.randomBytes(3).toString('hex')}`,
      user_id: uid,
      package_id: 'admin-adjust',
      package_label: cleanText((req.body || {}).reason, 80) || 'Marekebisho ya admin',
      amount_tzs: 0,
      coins_awarded: newCoins - oldCoins,
      unlimited_days: 0,
      phone_number: '',
      status: 'completed',
      provider_ref: `admin:${req.userId}`,
      created_at: ts,
      completed_at: ts,
    });
  }
  res.json({ ok: true, coins: newCoins });
});

app.get('/api/admin/packages', requireAuth, requireAdmin, (_req, res) => {
  res.json({ packages: basePackages(getSettingsObj()) });
});

app.put('/api/admin/packages', requireAuth, requireAdmin, (req, res) => {
  const raw = (req.body || {}).packages;
  if (!Array.isArray(raw) || !raw.length || raw.length > 30) {
    return res.status(400).json({ error: 'Weka vifurushi 1 hadi 30.' });
  }
  try {
    const pk = raw.map((p) => {
      const unl = p.category === 'unlimited';
      const amount = Number.parseInt(p.amountTzs, 10);
      const coins = Number.parseInt(p.coins || 0, 10);
      const days = Number.parseInt(p.unlimitedDays || 0, 10);
      if (!(100 <= amount && amount <= 10000000)) throw new Error('Bei lazima iwe kati ya TZS 100 na 10,000,000.');
      if (unl && !(1 <= days && days <= 365)) throw new Error('Siku za Unlimited ziwe 1 hadi 365.');
      if (!unl && !(1 <= coins && coins <= 100000)) throw new Error('Coins ziwe 1 hadi 100,000.');
      const pid = sanitizeIdentifier(p.id) || `${unl ? 'u' : 'c'}_${crypto.randomBytes(3).toString('hex')}`;
      return {
        id: pid,
        category: unl ? 'unlimited' : 'coins',
        amountTzs: amount,
        coins: unl ? 0 : coins,
        unlimitedDays: unl ? days : 0,
        label: unl ? `Unlimited (${days} Days)` : `${coins.toLocaleString()} Coins`,
        active: p.active !== false,
      };
    });
    if (new Set(pk.map((x) => x.id)).size !== pk.length) {
      return res.status(400).json({ error: 'Vifurushi vina ID zinazojirudia.' });
    }
    db.settings.set('packages', pk);
    res.json({ ok: true, packages: pk });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Taarifa si sahihi.' });
  }
});

app.delete('/api/admin/packages', requireAuth, requireAdmin, (_req, res) => {
  db.settings.set('packages', []);
  res.json({ ok: true });
});

app.all('/api/admin/offer', requireAuth, requireAdmin, (req, res) => {
  const st = getSettingsObj();
  const items = offersList(st);
  if (req.method === 'GET') {
    const rows = db.payments.filter((p) => String(p.package_id || '').includes('@'));
    const enriched = items.map((o) => {
      const done = rows.filter((r) => r.package_id.endsWith('@' + o.id) && r.status === 'completed');
      return {
        ...o,
        buyers: new Set(done.map((r) => r.user_id)).size,
        revenue: done.reduce((s, r) => s + r.amount_tzs, 0),
        live: Boolean(offerEnd(o)),
      };
    });
    return res.json({ offers: enriched, packages: basePackages(st), serverNow: nowMs() });
  }
  const d = req.body || {};
  if (req.method === 'POST') {
    const kind = d.type;
    if (!OFFER_TYPES.includes(kind)) return res.status(400).json({ error: 'Chagua aina ya offer.' });
    const o = {
      id: crypto.randomBytes(4).toString('hex'),
      type: kind,
      active: true,
      title: cleanText(d.title, 60),
      description: cleanText(d.description, 300),
      startsAt: Number(d.startsAt || nowMs()),
      endsAt: Number(d.endsAt || 0),
      perUser: Number(d.perUser || 0),
      maxBuyers: Number(d.maxBuyers || 0),
      packageId: sanitizeIdentifier(d.packageId) || '',
      userId: kind === 'service' ? 0 : Math.max(0, Math.floor(Number(d.userId) || 0)),
      packageIds: (Array.isArray(d.packageIds) ? d.packageIds : []).slice(0, 20).map((i) => sanitizeIdentifier(i)).filter(Boolean),
    };
    if (!o.title || o.endsAt <= Math.max(nowMs(), o.startsAt)) {
      return res.status(400).json({ error: 'Jaza kichwa na muda sahihi wa kuisha.' });
    }
    if (d.percent != null) o.percent = Number(d.percent);
    if (d.bonus != null) o.bonus = Number(d.bonus);
    if (d.idleDays != null) o.idleDays = Number(d.idleDays);
    if (d.coins != null) o.coins = Number(d.coins);
    if (d.days != null) o.days = d.days;
    if (d.amountTzs != null) o.amountTzs = Number(d.amountTzs);
    if (d.docType != null) o.docType = d.docType;
    if (d.cost != null) o.cost = Number(d.cost);
    if (d.fromHour != null) o.fromHour = Number(d.fromHour);
    if (d.toHour != null) o.toHour = Number(d.toHour);
    items.unshift(o);
  } else {
    const target = items.find((o) => o.id === d.id);
    if (!target) return res.status(404).json({ error: 'Offer haipo.' });
    if (req.method === 'DELETE') {
      const idx = items.indexOf(target);
      if (idx >= 0) items.splice(idx, 1);
    } else if (d.action === 'extend') {
      target.endsAt = Math.max(Number(target.endsAt), nowMs()) + DAY_MS;
    } else {
      target.active = !(target.active !== false);
    }
  }
  db.settings.set('offers', items.slice(0, 40));
  db.settings.set('offer', {});
  res.json({ ok: true });
});

app.get('/api/admin/ads', requireAuth, requireAdmin, (_req, res) => {
  res.json({ ads: getAdsRaw() });
});

app.put('/api/admin/ads', requireAuth, requireAdmin, (req, res) => {
  const incoming = (req.body || {}).ads;
  if (!Array.isArray(incoming) || incoming.length > AD_MAX_ITEMS) {
    return res.status(400).json({ error: `Matangazo yasizidi ${AD_MAX_ITEMS}.` });
  }
  const cleaned = [];
  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object') return res.status(400).json({ error: 'Tangazo si sahihi.' });
    let aid = String(raw.id || '').trim().toLowerCase();
    if (!AD_ID_RE.test(aid)) aid = crypto.randomBytes(4).toString('hex');
    const typ = AD_TYPES.has(raw.type) ? raw.type : 'text';
    const title = cleanText(raw.title, 80);
    const text = cleanMultiline(raw.text, 300);
    const button = cleanText(raw.button, 24);
    const link = safeLink(raw.link);
    let video = safeLink(raw.video);
    if (video && !/^https?:\/\//i.test(video)) video = '';
    const bg = AD_BG_KEYS.has(raw.bg) ? raw.bg : 'ocean';
    let image = String(raw.image || '').trim();
    if (image.startsWith('data:')) {
      if (!AD_IMG_RE.test(image) || image.length > 700 * 1024) {
        return res.status(400).json({ error: 'Picha haikubaliki.' });
      }
      db.settings.set(`adimg_${aid}`, { data: image });
      image = `/media/ad/${aid}?v=${nowMs()}`;
    } else if (!AD_LOCAL_IMG_RE.test(image)) {
      image = safeLink(image, 800);
    }
    cleaned.push({ id: aid, type: typ, title, text, button, link, image, video, bg, active: raw.active !== false });
  }
  db.settings.set('ads', { items: cleaned });
  res.json({ ok: true, ads: cleaned });
});

app.delete('/api/admin/ads', requireAuth, requireAdmin, (_req, res) => {
  db.settings.set('ads', { items: [] });
  res.json({ ok: true });
});

app.post('/api/admin/ads/upload-url', requireAuth, requireAdmin, (_req, res) => {
  res.status(501).json({ error: 'Not yet migrated' });
});

function dalipayAdminView() {
  const stored = db.settings.get('dalipay') || {};
  const out = {};
  for (const [field, envName] of ADMIN_ENV_FIELDS) {
    const sv = String(stored[field] || '').trim();
    const ev = String(process.env[envName] || '').trim();
    const val = sv || ev;
    const masked = !val ? '' : val.length > 8 ? '••••••••' + val.slice(-4) : '•'.repeat(val.length);
    out[field] = {
      set: Boolean(val),
      source: sv ? 'admin' : ev ? 'env' : 'none',
      preview: field === 'base_url' || field === 'vapid_subject' ? val : masked,
    };
  }
  return out;
}

app.get('/api/admin/dalipay', requireAuth, requireAdmin, (_req, res) => {
  res.json({ dalipay: dalipayAdminView(), webhookPath: '/api/payments/dalipay/webhook' });
});

app.put('/api/admin/dalipay', requireAuth, requireAdmin, (req, res) => {
  const d = req.body || {};
  const stored = { ...(db.settings.get('dalipay') || {}) };
  for (const [field] of ADMIN_ENV_FIELDS) {
    if (!(field in d)) continue;
    const v = String(d[field] || '').trim();
    if (v.length > 500) return res.status(400).json({ error: 'Thamani si sahihi.' });
    if (v) stored[field] = v;
  }
  if (stored.base_url && !/^https?:\/\//i.test(stored.base_url)) {
    return res.status(400).json({ error: 'Base URL ianze na https://' });
  }
  if (stored.vapid_subject && !/^(mailto:|https:\/\/)/i.test(stored.vapid_subject) && !stored.vapid_subject.includes('@')) {
    return res.status(400).json({ error: 'VAPID_SUBJECT ianze na mailto: au https://' });
  }
  for (const f of d.clear || []) {
    if (ADMIN_ENV_FIELDS.some(([name]) => name === f)) delete stored[f];
  }
  db.settings.set('dalipay', stored);
  res.json({ ok: true, dalipay: dalipayAdminView() });
});

app.delete('/api/admin/dalipay', requireAuth, requireAdmin, (_req, res) => {
  db.settings.set('dalipay', {});
  res.json({ ok: true, dalipay: dalipayAdminView() });
});

app.post('/api/admin/dalipay/reveal', requireAuth, requireAdmin, (req, res) => {
  const field = (req.body || {}).field;
  if (!ADMIN_ENV_FIELDS.some(([f]) => f === field)) {
    return res.status(400).json({ error: 'Field si sahihi.' });
  }
  const value = DALIPAY_FIELDS.some(([f]) => f === field) ? getDalipayConfig()[field] || '' : getVapidConfig()[field] || '';
  res.json({ value });
});

app.get('/api/admin/push/stats', requireAuth, requireAdmin, (req, res) => {
  const vp = getVapidConfig();
  const pub = vp.vapid_public_key;
  const priv = vp.vapid_private_key;
  const subs = [...db.pushSubscriptions.values()];
  res.json({
    configured: Boolean(pub && priv),
    libInstalled: false,
    subscribers: subs.length,
    mine: subs.filter((s) => s.user_id === req.userId).length,
    history: [...db.pushMessages].sort((a, b) => b.id - a.id).slice(0, 10),
  });
});

app.post('/api/admin/push/send', requireAuth, requireAdmin, (_req, res) => {
  res.status(501).json({ error: 'Not yet migrated' });
});

// ----------------------------------------------------------------------------
// Frontend Pages & Secure Static Serving
// ----------------------------------------------------------------------------
const APK_FILE = 'karatapro.apk';

app.get(['/', '/delete-account', '/futa-akaunti'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/sw.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(__dirname, 'sw.js'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(__dirname, 'manifest.webmanifest'));
});

app.get(['/nida', '/nida/'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'nida', 'index.html'));
});

app.get(['/app/karatapro.apk', '/app/malimi-copy.apk', '/download-app'], (_req, res) => {
  const apkPath = path.join(__dirname, 'downloads', APK_FILE);
  if (!fs.existsSync(apkPath)) return res.status(404).end();
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.download(apkPath, 'KarataPro.apk');
});

app.get(['/pakua', '/download', '/app'], (req, res) => {
  const pagePath = path.join(__dirname, 'pages', 'download.html');
  if (!fs.existsSync(pagePath)) return res.status(404).end();
  let html = fs.readFileSync(pagePath, 'utf-8');
  const apkPath = path.join(__dirname, 'downloads', APK_FILE);
  let size = '';
  let apkUrl = '';
  if (fs.existsSync(apkPath)) {
    const bytes = fs.statSync(apkPath).size;
    size = `${(bytes / 1048576).toFixed(1)} MB`;
    if (size === '0.4 MB') size = `${Math.round(bytes / 1024)} KB`;
    apkUrl = '/app/karatapro.apk';
  }
  const proto = isHttps(req) ? 'https' : req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  const baseUrl = `${proto}://${host}/`;
  html = html.replaceAll('{{BASE}}', baseUrl).replaceAll('{{SIZE}}', size || 'Android').replaceAll('{{APK}}', apkUrl);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(html);
});

const ALLOWED_STATIC_EXT = new Set([
  '.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.txt',
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico',
  '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.mp4', '.webm', '.wav', '.ogg',
  '.wasm', '.tflite', '.onnx', '.zip',
]);

const BLOCKED_STATIC_NAMES = new Set([
  'app.py', 'server.js', 'vercel.json', 'package.json', 'package-lock.json',
  'requirements.txt', 'node_modules', '__pycache__', 'venv', '.venv', 'api', 'pages',
]);

const EXTRA_MIME = {
  '.wasm': 'application/wasm',
  '.tflite': 'application/octet-stream',
  '.onnx': 'application/octet-stream',
  '.webmanifest': 'application/manifest+json',
  '.zip': 'application/zip',
};

app.get('/logos/:file', (req, res) => {
  const file = String(req.params.file || '');
  if (!file || file.includes('/') || file.includes('\\') || file.startsWith('.') || file === '..') {
    return res.status(404).end();
  }
  const absPath = path.resolve(__dirname, 'Logo', file);
  if (!absPath.startsWith(path.resolve(__dirname, 'Logo') + path.sep) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
    return res.status(404).end();
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(absPath);
});

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(404).end();
  }
  let rawPath = '';
  try {
    rawPath = decodeURIComponent(req.path || '');
  } catch {
    return res.status(400).end();
  }
  const parts = rawPath.replace(/\\/g, '/').split('/').filter(Boolean);
  if (!parts.length || parts.some((seg) => seg.startsWith('.') || seg === '..' || BLOCKED_STATIC_NAMES.has(seg.toLowerCase()))) {
    return res.status(404).end();
  }
  const ext = path.extname(parts[parts.length - 1]).toLowerCase();
  if (!ALLOWED_STATIC_EXT.has(ext)) return res.status(404).end();
  const absPath = path.resolve(__dirname, ...parts);
  if (!absPath.startsWith(__dirname + path.sep) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
    return res.status(404).end();
  }
  if (EXTRA_MIME[ext]) res.setHeader('Content-Type', EXTRA_MIME[ext]);
  if (ext === '.zip') res.setHeader('Content-Disposition', 'attachment');
  res.sendFile(absPath);
});

app.use((err, req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ error: 'Hitilafu ya ndani ya server.' });
  }
  res.status(500).end();
});

app.listen(PORT, HOST, () => {
  console.log(`KarataPro server listening on http://${HOST}:${PORT}`);
});

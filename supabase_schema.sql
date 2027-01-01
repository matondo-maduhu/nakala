-- Run this SQL once in your Supabase Dashboard -> SQL Editor

create table if not exists public.users (
  id bigint generated always as identity primary key,
  full_name text not null,
  email text unique,
  phone text not null default '',
  password_hash text not null,
  coins integer not null default 0 check (coins >= 0),
  unlimited_until bigint not null default 0,
  free_bonus_granted boolean not null default false,
  created_at bigint not null
);

create table if not exists public.device_claims (
  id bigint generated always as identity primary key,
  device_id text,
  cookie_token text,
  user_id bigint references public.users(id) on delete set null,
  created_at bigint not null
);

create index if not exists idx_device_claims_device on public.device_claims(device_id);
create index if not exists idx_device_claims_cookie on public.device_claims(cookie_token);

create table if not exists public.payments (
  id bigint generated always as identity primary key,
  reference text not null unique,
  user_id bigint not null references public.users(id) on delete cascade,
  package_id text not null,
  package_label text not null,
  amount_tzs integer not null,
  coins_awarded integer not null default 0,
  unlimited_days integer not null default 0,
  phone_number text not null,
  status text not null default 'pending',
  provider_ref text not null default '',
  created_at bigint not null,
  completed_at bigint
);

create index if not exists idx_payments_user_created on public.payments(user_id, created_at desc);

create table if not exists public.generations (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  doc_type text not null,
  doc_label text not null,
  coins_spent integer not null,
  created_at bigint not null
);

create index if not exists idx_generations_user_created on public.generations(user_id, created_at desc);

-- Enable Row Level Security (only server-side service_role accesses tables)
alter table public.users enable row level security;
alter table public.device_claims enable row level security;
alter table public.payments enable row level security;
alter table public.generations enable row level security;

-- Atomic coin deduction for TIN / Business License generation
create or replace function public.deduct_generation_coins(
  p_user_id bigint,
  p_doc_type text,
  p_doc_label text,
  p_cost integer,
  p_now_ms bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
  v_is_unlimited boolean;
  v_spent integer;
begin
  select * into v_user from public.users where id = p_user_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'status_code', 404, 'error', 'Akaunti haipatikani.');
  end if;

  v_is_unlimited := coalesce(v_user.unlimited_until, 0) > p_now_ms;

  if not v_is_unlimited and coalesce(v_user.coins, 0) < p_cost then
    return jsonb_build_object(
      'ok', false,
      'status_code', 402,
      'error', format('Salio lako ni coin %s. Unahitaji coin %s kutengeneza hati. Tafadhali nunua coin kwanza.', v_user.coins, p_cost),
      'current_coins', v_user.coins
    );
  end if;

  v_spent := case when v_is_unlimited then 0 else p_cost end;

  if v_spent > 0 then
    update public.users
       set coins = coins - v_spent
     where id = p_user_id
    returning * into v_user;
  end if;

  insert into public.generations (user_id, doc_type, doc_label, coins_spent, created_at)
  values (p_user_id, p_doc_type, p_doc_label, v_spent, p_now_ms);

  return jsonb_build_object(
    'ok', true,
    'status_code', 200,
    'coins_spent', v_spent,
    'is_unlimited', v_is_unlimited,
    'user', to_jsonb(v_user) - 'password_hash'
  );
end;
$$;

-- Atomic Dalipay payment settlement (idempotent for webhook retries)
create or replace function public.settle_dalipay_payment(
  p_reference text,
  p_provider_ref text,
  p_now_ms bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
  v_user public.users%rowtype;
  v_base_ts bigint;
  v_next_until bigint;
begin
  select * into v_payment from public.payments where reference = p_reference for update;
  if not found then
    return jsonb_build_object('ok', false, 'status_code', 404, 'error', 'Payment reference not found.');
  end if;

  if v_payment.status = 'completed' then
    return jsonb_build_object('ok', true, 'status', 'completed');
  end if;

  select * into v_user from public.users where id = v_payment.user_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'status_code', 404, 'error', 'User not found.');
  end if;

  if coalesce(v_payment.coins_awarded, 0) > 0 then
    update public.users
       set coins = coins + v_payment.coins_awarded
     where id = v_user.id;
  end if;

  if coalesce(v_payment.unlimited_days, 0) > 0 then
    v_base_ts := case when coalesce(v_user.unlimited_until, 0) > p_now_ms then v_user.unlimited_until else p_now_ms end;
    v_next_until := v_base_ts + (v_payment.unlimited_days::bigint * 86400000);
    update public.users
       set unlimited_until = v_next_until
     where id = v_user.id;
  end if;

  update public.payments
     set status = 'completed',
         provider_ref = coalesce(nullif(p_provider_ref, ''), provider_ref),
         completed_at = p_now_ms
   where reference = p_reference;

  return jsonb_build_object('ok', true, 'status', 'completed');
end;
$$;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.users, public.device_claims, public.payments, public.generations to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke all on function public.deduct_generation_coins(bigint, text, text, integer, bigint) from public, anon, authenticated;
revoke all on function public.settle_dalipay_payment(text, text, bigint) from public, anon, authenticated;
grant execute on function public.deduct_generation_coins(bigint, text, text, integer, bigint) to service_role;
grant execute on function public.settle_dalipay_payment(text, text, bigint) to service_role;

-- ===== Admin dashboard migration (safe to re-run) =====
alter table public.users alter column email drop not null;
alter table public.users add column if not exists is_blocked boolean not null default false;
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);
alter table public.app_settings enable row level security;
grant select, insert, update, delete on table public.app_settings to service_role;

-- ===== Security questions, password reset lock, account deletion migration (safe to re-run) =====
-- Hashed answers: {"mother": "salt:hash", "ward": "salt:hash", "year": "salt:hash"}
alter table public.users add column if not exists security_answers jsonb;
alter table public.users add column if not exists reset_fails integer not null default 0;
alter table public.users add column if not exists reset_locked_until bigint not null default 0;

-- When an account is deleted, keep the (anonymous) device record so the same device
-- cannot delete + re-register to collect the 5 free coins again.
alter table public.device_claims alter column user_id drop not null;
alter table public.device_claims drop constraint if exists device_claims_user_id_fkey;
alter table public.device_claims
  add constraint device_claims_user_id_fkey
  foreign key (user_id) references public.users(id) on delete set null;

-- ===== Push notifications (PWA) + admin broadcast migration (safe to re-run) =====
create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_id bigint references public.users(id) on delete cascade,
  user_agent text not null default '',
  created_at bigint not null default ((extract(epoch from now()) * 1000)::bigint),
  updated_at bigint not null default 0
);
create index if not exists idx_push_subs_user on public.push_subscriptions(user_id);

create table if not exists public.push_messages (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  url text not null default '/',
  total integer not null default 0,
  sent integer not null default 0,
  failed integer not null default 0,
  created_at bigint not null
);

alter table public.push_subscriptions enable row level security;
alter table public.push_messages enable row level security;
grant select, insert, update, delete on table public.push_subscriptions, public.push_messages to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ===== Auth v2: kifaa kimoja tu kwa wakati + nenosiri la muda kutoka kwa admin (safe to re-run) =====
-- session_id: kila login mpya inabadilisha id hii, na vifaa vya zamani vinatolewa.
-- must_change_password: admin akimpa mteja nenosiri la muda, mteja anaombwa kuweka lake akiingia.
alter table public.users add column if not exists session_id text;
alter table public.users add column if not exists must_change_password boolean not null default false;
-- Maswali ya usalama hayatumiki tena (column ya security_answers inabaki bila madhara).

-- ===== Profile ya mtumiaji: login ya mwisho, mara ya mwisho kuonekana, maelezo ya admin (safe to re-run) =====
-- last_login_at / last_seen_at / login_count huandikwa na server kila mtu anapoingia au anapotumia app.
-- admin_note ni maelezo ya faragha ya admin kuhusu mtumiaji (mtumiaji haoni).
alter table public.users add column if not exists last_login_at bigint not null default 0;
alter table public.users add column if not exists last_seen_at bigint not null default 0;
alter table public.users add column if not exists login_count integer not null default 0;
alter table public.users add column if not exists admin_note text not null default '';

-- ===== Admin v3: rekodi za pesa zibaki mtumiaji akifutwa, uondoaji (ada/tarehe), hesabu ndani ya database (safe to re-run) =====
-- ENDESHA SQL HII KWANZA, KISHA UPLOAD app.py MPYA.

-- 1) Uondoaji wa pesa (Dalipay). amount_tzs = kinachotoka kwenye salio; fee_tzs = ada iliyokatwa (taarifa tu); withdrawn_at = tarehe halisi ya uondoaji.
create table if not exists public.withdrawals (
  id bigint generated always as identity primary key,
  amount_tzs integer not null check (amount_tzs > 0),
  note text not null default '',
  created_at bigint not null
);
alter table public.withdrawals add column if not exists fee_tzs integer not null default 0;
alter table public.withdrawals add column if not exists withdrawn_at bigint;
update public.withdrawals set withdrawn_at = created_at where withdrawn_at is null;
alter table public.withdrawals enable row level security;
grant select, insert, update, delete on table public.withdrawals to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 2) Malipo na hati zibaki mtumiaji akifutwa (user_id inakuwa NULL badala ya kufutwa).
alter table public.payments add column if not exists user_name text not null default '';
alter table public.payments add column if not exists deleted_user_id bigint;
alter table public.generations add column if not exists user_name text not null default '';
alter table public.generations add column if not exists deleted_user_id bigint;

alter table public.payments alter column user_id drop not null;
alter table public.generations alter column user_id drop not null;

do $$
declare r record;
begin
  for r in
    select con.conname, rel.relname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace n on n.oid = rel.relnamespace
     where n.nspname = 'public'
       and rel.relname in ('payments', 'generations')
       and con.contype = 'f'
       and con.confrelid = 'public.users'::regclass
  loop
    execute format('alter table public.%I drop constraint %I', r.relname, r.conname);
  end loop;
end $$;

alter table public.payments
  add constraint payments_user_id_fkey foreign key (user_id) references public.users(id) on delete set null;
alter table public.generations
  add constraint generations_user_id_fkey foreign key (user_id) references public.users(id) on delete set null;

-- Kabla ya mtumiaji kufutwa, hifadhi jina lake na id ya zamani kwenye rekodi zake.
create or replace function public.keep_records_on_user_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.payments set user_name = coalesce(old.full_name, ''), deleted_user_id = old.id where user_id = old.id;
  update public.generations set user_name = coalesce(old.full_name, ''), deleted_user_id = old.id where user_id = old.id;
  return old;
end;
$$;
drop trigger if exists trg_keep_records_on_user_delete on public.users;
create trigger trg_keep_records_on_user_delete before delete on public.users
  for each row execute function public.keep_records_on_user_delete();

-- 3) Malipo yaliyokamilika yote yawe na completed_at (mapato yanahesabiwa kwa tarehe ya kukamilika).
update public.payments set completed_at = created_at where status = 'completed' and completed_at is null;

-- 4) Indexes za kasi
create index if not exists idx_payments_status_created on public.payments(status, created_at desc);
create index if not exists idx_payments_completed_at on public.payments(completed_at) where status = 'completed';
create index if not exists idx_payments_package on public.payments(package_id) where package_id like '%@%';
create index if not exists idx_generations_created on public.generations(created_at desc);
create index if not exists idx_generations_type on public.generations(doc_type);
create index if not exists idx_users_created on public.users(created_at desc);

-- 5) Dashboard nzima kwa ombi moja (hesabu zote ndani ya database). Siku zinahesabiwa kwa saa za Afrika Mashariki (UTC+3).
create or replace function public.admin_dashboard_stats(p_now_ms bigint, p_trash_ms bigint default 10800000)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_eat constant bigint := 10800000;
  v_day constant bigint := 86400000;
  v_today bigint := (p_now_ms + v_eat) / v_day;
  v_day0 bigint := ((p_now_ms + v_eat) / v_day) * v_day - v_eat;
  v_cut bigint := p_now_ms - p_trash_ms;
  v_daily jsonb;
  v_services jsonb;
  v_recent jsonb;
  v_users record;
  v_pay record;
  v_gen record;
  v_wd record;
begin
  select coalesce(jsonb_agg(coalesce(s.amt, 0) order by g.age), '[]'::jsonb) into v_daily
    from generate_series(0, 59) as g(age)
    left join (
      select v_today - ((coalesce(completed_at, created_at) + v_eat) / v_day) as age, sum(amount_tzs)::bigint as amt
        from public.payments
       where status = 'completed' and amount_tzs > 0
         and coalesce(completed_at, created_at) >= v_day0 - 59 * v_day
       group by 1
    ) s on s.age = g.age;

  select count(*) as total,
         count(*) filter (where is_blocked) as blocked,
         count(*) filter (where created_at >= v_day0) as new_today,
         count(*) filter (where created_at >= v_day0 - 6 * v_day) as new_week,
         count(*) filter (where coalesce(unlimited_until, 0) > p_now_ms) as unlimited_active
    into v_users from public.users;

  select coalesce(sum(amount_tzs) filter (where status = 'completed' and amount_tzs > 0), 0)::bigint as revenue,
         count(*) filter (where status = 'completed' and amount_tzs > 0) as completed,
         count(*) filter (where status = 'pending' and created_at >= v_cut) as pending,
         count(*) filter (where status = 'failed' and created_at >= v_cut) as failed,
         count(*) filter (where status in ('pending', 'failed') and created_at < v_cut) as trash
    into v_pay from public.payments;

  select count(*) as total, count(*) filter (where created_at >= v_day0) as today into v_gen from public.generations;

  select coalesce(jsonb_object_agg(doc_type, c), '{}'::jsonb) into v_services
    from (select doc_type, count(*) as c from public.generations group by doc_type) t;

  select coalesce(jsonb_agg(jsonb_build_object('label', r.pkg_label, 'amount', r.pkg_amount, 'at', r.paid_at) order by r.paid_at desc), '[]'::jsonb) into v_recent
    from (
      select coalesce(package_label, '') as pkg_label, amount_tzs as pkg_amount, coalesce(completed_at, created_at) as paid_at
        from public.payments
       where status = 'completed' and amount_tzs > 0
       order by coalesce(completed_at, created_at) desc
       limit 5
    ) r;

  select coalesce(sum(amount_tzs), 0)::bigint as withdrawn, coalesce(sum(fee_tzs), 0)::bigint as fees into v_wd from public.withdrawals;

  return jsonb_build_object(
    'users', v_users.total, 'blocked', v_users.blocked, 'newToday', v_users.new_today, 'newWeek', v_users.new_week,
    'unlimitedActive', v_users.unlimited_active,
    'revenue', v_pay.revenue, 'completed', v_pay.completed, 'pending', v_pay.pending, 'failed', v_pay.failed, 'trash', v_pay.trash,
    'documents', v_gen.total, 'docsToday', v_gen.today,
    'services', v_services, 'recent', v_recent, 'daily', v_daily,
    'withdrawn', v_wd.withdrawn, 'fees', v_wd.fees
  );
end;
$$;

-- Jumla ya mauzo ya kipindi (kwa tarehe ya kukamilika). Null = hakuna kikomo.
create or replace function public.admin_period_sales(p_from bigint default null, p_to bigint default null)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('total', coalesce(sum(amount_tzs), 0)::bigint, 'count', count(*))
    from public.payments
   where status = 'completed' and amount_tzs > 0
     and (p_from is null or coalesce(completed_at, created_at) >= p_from)
     and (p_to is null or coalesce(completed_at, created_at) < p_to);
$$;

-- Idadi ya hati kwa kila aina
create or replace function public.admin_gen_counts()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(doc_type, c), '{}'::jsonb)
    from (select doc_type, count(*) as c from public.generations group by doc_type) t;
$$;

-- Watumiaji ambao hawajawahi kununua (bila kupakua malipo yote)
create or replace function public.admin_users_nobuy(p_q text default '', p_alt text default '', p_offset integer default 0, p_limit integer default 100)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb)
    from (
      select u.id, u.full_name, u.email, u.phone, u.coins, u.unlimited_until, u.is_blocked, u.created_at
        from public.users u
       where not exists (select 1 from public.payments p where p.user_id = u.id and p.status = 'completed' and p.amount_tzs > 0)
         and (coalesce(p_q, '') = ''
              or u.full_name ilike '%' || p_q || '%'
              or u.email ilike '%' || p_q || '%'
              or u.phone ilike '%' || p_q || '%'
              or (coalesce(p_alt, '') <> '' and u.phone ilike '%' || p_alt || '%'))
       order by u.created_at desc
       offset greatest(p_offset, 0) limit least(greatest(p_limit, 1), 200)
    ) t;
$$;

-- Marekebisho ya coins ya admin: salio na rekodi vinaandikwa pamoja kwa usalama (atomic), bila kupoteza coins mteja akitumia wakati huo huo.
create or replace function public.admin_adjust_coins(p_user_id bigint, p_delta integer, p_reason text, p_admin_id bigint, p_now_ms bigint, p_ref text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old integer;
  v_new integer;
begin
  select coins into v_old from public.users where id = p_user_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'status_code', 404, 'error', 'Mtumiaji hapatikani.');
  end if;
  v_new := greatest(0, v_old + p_delta);
  if v_new <> v_old then
    update public.users set coins = v_new where id = p_user_id;
    insert into public.payments (reference, user_id, package_id, package_label, amount_tzs, coins_awarded, unlimited_days, phone_number, status, provider_ref, created_at, completed_at)
    values (p_ref, p_user_id, 'admin-adjust', coalesce(nullif(p_reason, ''), 'Marekebisho ya admin'), 0, v_new - v_old, 0, '', 'completed', 'admin:' || p_admin_id, p_now_ms, p_now_ms);
  end if;
  return jsonb_build_object('ok', true, 'coins', v_new, 'old', v_old);
end;
$$;

-- Uondoaji: ukaguzi wa salio na uandikaji kwa pamoja (lock moja kwa miamala yote ya pesa ya admin).
create or replace function public.admin_add_withdrawal(p_amount integer, p_fee integer, p_note text, p_at bigint, p_now_ms bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev bigint;
  v_wd bigint;
  v_id bigint;
begin
  perform pg_advisory_xact_lock(724001);
  select coalesce(sum(amount_tzs), 0) into v_rev from public.payments where status = 'completed' and amount_tzs > 0;
  select coalesce(sum(amount_tzs), 0) into v_wd from public.withdrawals;
  if p_amount > v_rev - v_wd then
    return jsonb_build_object('ok', false, 'error', format('Kiasi kinazidi salio lililopo (TZS %s).', to_char(greatest(0, v_rev - v_wd), 'FM999,999,999,999')));
  end if;
  insert into public.withdrawals (amount_tzs, fee_tzs, note, created_at, withdrawn_at)
  values (p_amount, least(greatest(p_fee, 0), p_amount), coalesce(p_note, ''), p_now_ms, p_at)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

create or replace function public.admin_update_withdrawal(p_id bigint, p_amount integer, p_fee integer, p_note text, p_at bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev bigint;
  v_wd_other bigint;
begin
  perform pg_advisory_xact_lock(724001);
  if not exists (select 1 from public.withdrawals where id = p_id) then
    return jsonb_build_object('ok', false, 'error', 'Rekodi haipatikani.');
  end if;
  select coalesce(sum(amount_tzs), 0) into v_rev from public.payments where status = 'completed' and amount_tzs > 0;
  select coalesce(sum(amount_tzs), 0) into v_wd_other from public.withdrawals where id <> p_id;
  if p_amount > v_rev - v_wd_other then
    return jsonb_build_object('ok', false, 'error', format('Kiasi kinazidi salio lililopo (TZS %s).', to_char(greatest(0, v_rev - v_wd_other), 'FM999,999,999,999')));
  end if;
  update public.withdrawals
     set amount_tzs = p_amount, fee_tzs = least(greatest(p_fee, 0), p_amount), note = coalesce(p_note, ''), withdrawn_at = p_at
   where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_dashboard_stats(bigint, bigint) from public, anon, authenticated;
revoke all on function public.admin_period_sales(bigint, bigint) from public, anon, authenticated;
revoke all on function public.admin_gen_counts() from public, anon, authenticated;
revoke all on function public.admin_users_nobuy(text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_adjust_coins(bigint, integer, text, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.admin_add_withdrawal(integer, integer, text, bigint, bigint) from public, anon, authenticated;
revoke all on function public.admin_update_withdrawal(bigint, integer, integer, text, bigint) from public, anon, authenticated;
revoke all on function public.keep_records_on_user_delete() from public, anon, authenticated;
grant execute on function public.admin_dashboard_stats(bigint, bigint) to service_role;
grant execute on function public.admin_period_sales(bigint, bigint) to service_role;
grant execute on function public.admin_gen_counts() to service_role;
grant execute on function public.admin_users_nobuy(text, text, integer, integer) to service_role;
grant execute on function public.admin_adjust_coins(bigint, integer, text, bigint, bigint, text) to service_role;
grant execute on function public.admin_add_withdrawal(integer, integer, text, bigint, bigint) to service_role;
grant execute on function public.admin_update_withdrawal(bigint, integer, integer, text, bigint) to service_role;

-- ===== Profile picture + Chat ya msaada (mtumiaji <-> admin) (safe to re-run) =====
alter table public.users add column if not exists avatar text;

create table if not exists public.support_messages (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  sender text not null check (sender in ('user', 'admin')),
  body text not null default '',
  image text,
  has_image boolean not null default false,
  read boolean not null default false,
  created_at bigint not null
);
-- Jina la admin aliyejibu (linaonekana kwenye chat ya mtumiaji)
alter table public.support_messages add column if not exists admin_name text;
-- Chat ya hali ya juu: kuhariri, kufuta, kujibu (quote) na kusawazisha mabadiliko
alter table public.support_messages add column if not exists edited_at bigint;
alter table public.support_messages add column if not exists deleted_at bigint;
alter table public.support_messages add column if not exists hidden_user boolean not null default false;
alter table public.support_messages add column if not exists reply_to bigint;
alter table public.support_messages add column if not exists updated_at bigint not null default 0;
create index if not exists idx_support_updated on public.support_messages(user_id, updated_at);
create index if not exists idx_support_user on public.support_messages(user_id, id);
create index if not exists idx_support_unread on public.support_messages(sender, read);
alter table public.support_messages enable row level security;
grant select, insert, update, delete on table public.support_messages to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ===== Akaunti za papo hapo (safe to re-run) =====
alter table public.users add column if not exists is_instant boolean not null default false;
-- jina la kuingia la akaunti ya papo hapo (full_name) haliwezi kujirudia
create unique index if not exists users_instant_name_key on public.users (lower(full_name)) where is_instant;

-- ===== Streak ya kuingia kila siku (safe to re-run) =====
alter table public.users add column if not exists streak_count integer not null default 0;
alter table public.users add column if not exists streak_best integer not null default 0;
alter table public.users add column if not exists streak_last text not null default '';
alter table public.users add column if not exists streak_badges text not null default '';
alter table public.users add column if not exists streak_freezes integer not null default 0;
alter table public.users add column if not exists streak_log text not null default '';
alter table public.users add column if not exists streak_lost integer not null default 0;
alter table public.users add column if not exists streak_lost_on text not null default '';
alter table public.users add column if not exists ach_earned text not null default '';
create index if not exists users_streak_top_idx on public.users (streak_count desc) where streak_count > 0;
-- Jukwaa la KarataPro: endesha kwenye Supabase SQL Editor KABLA ya kupandisha (salama kurudia)
create table if not exists public.community_messages (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  name text not null, is_admin boolean not null default false,
  body text not null, reply_to bigint, reply_name text, reply_text text,
  pinned boolean not null default false, hidden boolean not null default false,
  created_at bigint not null);
create table if not exists public.community_reports (
  message_id bigint not null references public.community_messages(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  primary key (message_id, user_id));
create table if not exists public.community_users (
  user_id bigint primary key references public.users(id) on delete cascade,
  blocked boolean not null default false, notify boolean not null default true);
alter table public.community_messages enable row level security;
alter table public.community_reports enable row level security;
alter table public.community_users enable row level security;
grant select, insert, update, delete on public.community_messages, public.community_reports, public.community_users to service_role;
grant usage, select on all sequences in schema public to service_role;
alter table public.community_messages add column if not exists edited boolean not null default false;
create table if not exists public.community_reactions (
  message_id bigint not null references public.community_messages(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  kind text not null,
  primary key (message_id, user_id));
alter table public.community_reactions enable row level security;
grant select, insert, update, delete on public.community_reactions to service_role;
-- Alika rafiki (salama kurudia)
create table if not exists public.referrals (
  referred_id bigint primary key references public.users(id) on delete cascade,
  referrer_id bigint not null references public.users(id) on delete cascade,
  created_at bigint not null, reward_coins integer not null default 0,
  rewarded_at bigint, notified boolean not null default false,
  check (referred_id <> referrer_id));
alter table public.referrals enable row level security;
grant select, insert, update on public.referrals to service_role;

-- Bonus ya badge za mwaliko: kila ngazi inalipwa mara moja tu
create table if not exists public.referral_bonuses (
  referrer_id bigint not null references public.users(id) on delete cascade,
  need integer not null, coins integer not null, created_at bigint not null,
  primary key (referrer_id, need));
alter table public.referral_bonuses enable row level security;
grant select on public.referral_bonuses to service_role;

create or replace function public.kp_referral_reward() returns trigger
language plpgsql security definer set search_path = public as $$
declare cfg jsonb; r public.referrals%rowtype; n integer; paid integer; step record;
begin
  begin
    if new.status = 'completed' and old.status is distinct from 'completed'
       and new.amount_tzs >= 1000 and new.provider_ref <> 'gift' and new.coins_awarded > 0 then
      select value::jsonb into cfg from public.app_settings where key = 'referral';
      if coalesce((cfg->>'on')::boolean, true) then
        select * into r from public.referrals where referred_id = new.user_id and rewarded_at is null for update;
        if found then
          n := least(20, greatest(1, new.coins_awarded * coalesce((cfg->>'percent')::int, 10) / 100));
          update public.users set coins = coins + n where id = r.referrer_id;
          update public.referrals set reward_coins = n, rewarded_at = new.completed_at where referred_id = new.user_id;
          begin
            select count(*) into paid from public.referrals where referrer_id = r.referrer_id and rewarded_at is not null;
            for step in select * from (values (5, 20), (10, 40), (25, 80), (50, 160)) as s(need, coins) where s.need <= paid order by s.need loop
              insert into public.referral_bonuses (referrer_id, need, coins, created_at)
                values (r.referrer_id, step.need, step.coins, new.completed_at) on conflict do nothing;
              if found then
                perform public.admin_adjust_coins(r.referrer_id, step.coins, 'Bonus ya badge ya mwaliko (marafiki ' || step.need || ')',
                  0, new.completed_at, 'REFB-' || r.referrer_id || '-' || step.need);
              end if;
            end loop;
          exception when others then
            raise warning 'referral bonus: %', sqlerrm;
          end;
        end if;
      end if;
    end if;
  exception when others then
    raise warning 'referral: %', sqlerrm; -- zawadi ikishindwa, malipo ya mteja hayaathiriki
  end;
  return new;
end $$;

drop trigger if exists kp_referral_reward on public.payments;
create trigger kp_referral_reward after update of status on public.payments
  for each row execute function public.kp_referral_reward();

-- Code za mwaliko za majina (salama kurudia)
create table if not exists public.referral_codes (
  code text primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  created_at bigint not null);
alter table public.referral_codes enable row level security;
grant select, insert on public.referral_codes to service_role;

# KarataPro

TIN Certificate, Business License, Sticker (A4) na Copy ya NIDA, pamoja na Coin Wallet.

## Faili kuu
- `app.py` – backend (Flask)
- `index.html` – app (frontend)
- `nida/` – studio ya Copy ya NIDA
- `supabase_schema.sql` – database
- `sw.js`, `manifest.webmanifest`, `icons/` – PWA

## Environment variables
Weka kwenye hosting: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DALIPAY_PUBLIC_KEY`, `DALIPAY_SECRET_KEY`, `DALIPAY_CALLBACK_SECRET`, `DALIPAY_BASE_URL`, `SESSION_SECRET`, `ADMIN_EMAILS`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`.


## Dalipay keys
Unaweza kuziweka kwa njia mbili: Environment Variables (`DALIPAY_PUBLIC_KEY`, `DALIPAY_SECRET_KEY`, `DALIPAY_CALLBACK_SECRET`, `DALIPAY_BASE_URL`) AU kupitia Admin Panel → tab ya **Dalipay**. Thamani ya Admin ikiwepo inashinda Env; ikifutwa app inarudi kutumia Env.

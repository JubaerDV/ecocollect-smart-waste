# ♻️ EcoCollect — Smart Waste Collection & Recycling Platform

Assignment-10 (CAT_0014) · Full-stack project with **3 roles**: Admin, Operator, Customer.

| Part | Tech |
|---|---|
| Frontend (`client/`) | Next.js 16 (App Router, JavaScript), Tailwind CSS 4 + DaisyUI 5, Framer Motion, Recharts, React Hook Form + Zod |
| Auth | Better Auth (MongoDB adapter, email/password + Google, **JWT plugin**) |
| Backend (`server/`) | Node.js, Express 5, MongoDB + Mongoose, Zod validation |
| Payment | Stripe Checkout (server-side verification + optional webhook) |
| AI | Google Gemini (`@google/genai`) — "EcoBot" recycling assistant |
| Images | Cloudinary (falls back to local `server/uploads` if not configured) |

---

## 🚀 লোকালি চালানোর নিয়ম (Run on your laptop)

### 0. যা লাগবে
- **Node.js 20+** (`node -v`)
- **MongoDB** — লোকাল MongoDB (Compass সহ) অথবা **MongoDB Atlas** এর connection string
- (ঐচ্ছিক) Stripe test key, Gemini API key, Google OAuth client, Cloudinary

### 1. Backend
```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
`server/.env` খুলে অন্তত এগুলো দাও:
- `MONGODB_URI` → তোমার MongoDB URI (Atlas হলে `mongodb+srv://.../smart_waste`)
- `BETTER_AUTH_SECRET` → লম্বা random string (৩২+ অক্ষর) — **client এর সাথে হুবহু এক হতে হবে**
- `STRIPE_SECRET_KEY` → Stripe dashboard (Test mode) → Developers → API keys → `sk_test_...`
- `GEMINI_API_KEY` → https://aistudio.google.com/apikey

```bash
npm run seed:admin   # প্রথম Admin তৈরি (ADMIN_EMAIL / ADMIN_PASSWORD .env থেকে)
npm run seed         # demo categories, areas, recycling centers, operator, customer
npm run dev          # http://localhost:5000
```

### 2. Frontend
```bash
cd client
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
```
`client/.env.local` এ **server এর মতো একই** `MONGODB_URI`, `BETTER_AUTH_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE` দাও।
Google login চাইলে `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` দাও
(Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`)।

```bash
npm run dev          # http://localhost:3000
```

> ⚠️ Server (5000) আর client (3000) দুটো terminal এ একসাথে চালু রাখতে হবে। Express, client এর `/api/auth/jwks` থেকে public key নিয়ে token verify করে।

### 3. Demo accounts (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@ecocollect.com | Admin@12345 |
| Operator | operator@ecocollect.com | Operator@123 |
| Customer | customer@ecocollect.com | Customer@123 |

Login page এ "Demo accounts" বাটনে চাপলে email/password নিজে থেকে বসে যায়।

### 4. Stripe test payment
Card: `4242 4242 4242 4242` · যেকোনো ভবিষ্যৎ তারিখ · যেকোনো CVC।
Webhook ঐচ্ছিক (result page নিজেই Stripe API দিয়ে verify করে)। চাইলে:
`stripe listen --forward-to localhost:5000/api/payments/webhook` → দেখানো `whsec_...` key `STRIPE_WEBHOOK_SECRET` এ দাও।
> Currency default `bdt`। তোমার Stripe account BDT সাপোর্ট না করলে `PAYMENT_CURRENCY=usd` দাও।

---

## 🔁 Full workflow (test the 3 dashboards together)
1. **Customer** → `/dashboard/request-pickup` → categories → weight → address/area/date/slot → review → submit (`REQUESTED`, `UNPAID`)
2. **Admin** → `/admin/requests/[id]` → *Approve & assign* an active operator (`APPROVED`) — customer + operator notified
3. **Operator** → `/operator/requests/[id]` → confirm schedule (`SCHEDULED`) → record actual weights (`COLLECTED`) → confirm final fee (`AWAITING_PAYMENT`)
4. **Customer** → request page → **Pay now** → Stripe → result page verifies with Stripe → `PAID`
5. **Operator** → `/operator/recycling` → recyclable + non-recyclable for every category (must equal collected weight) → **Mark completed** (`COMPLETED`)
6. Recycling summary shows to Customer + Admin; Admin charts update.

---

## 🔐 Security design
- **Registration = customer only.** `role` is a Better Auth field with `input:false` + a `databaseHooks.user.create.before` that forces `customer`. Users can never set or change their role.
- **Admin** is created only by `npm run seed:admin`. **Operators** only by Admin (`POST /api/admin/operators`).
- **JWT**: browser gets a 15-min EdDSA token from Better Auth (`/api/auth/token`) and sends `Authorization: Bearer <token>`.
  Express (`server/src/middleware/auth.js`) verifies signature via **JWKS**, `issuer`, `audience`, expiry, then loads the user from DB (fresh role + active status).
- **Role middleware** `requireRole("admin")` etc. on every private route; **resource ownership** checks (customer → own requests only, operator → only assigned requests).
- Dashboard pages: `proxy.js` (Next 16) redirects guests to `/login`; each dashboard layout checks the role on the server → `/access-denied`.
- Deactivated operators are logged out (sessions deleted) and blocked at login + API.

## 💳 Payment rules implemented
- Session created only by Express; amount = backend `finalFee`.
- `/verify` retrieves the session **from Stripe** — the success URL is never trusted.
- Amount, currency, requestId, paymentId are checked against the gateway response.
- Atomic `findOneAndUpdate` + unique index (`transactionId`) + partial unique index (one `PAID` payment per request) → no duplicate processing / double success.
- Old open checkout sessions are expired before a new one is created; failed/cancelled payments can be retried and never mark the request paid.

## 📊 MongoDB aggregation (Challenge 3)
`server/src/utils/adminStats.js` — one `$facet` pipeline: status distribution, monthly requests, waste by category, recyclable vs non-recyclable, monthly waste, area-wise stats, recycling-center performance (`$lookup`), + monthly revenue from payments.

## 📁 Folder structure
```
smart-waste/
├─ server/
│  └─ src/
│     ├─ config/ (env, db)          ├─ middleware/ (auth JWT + roles, errors)
│     ├─ models/ (all schemas)      ├─ routes/ (public, customer, operator, admin, payment, upload, notification, ai)
│     ├─ lib/authAccounts.js (create admin/operator accounts)
│     ├─ utils/ (fee calc, stats aggregation, notify)
│     └─ seed/ (createAdmin, seedDemo)
└─ client/
   ├─ app/(public)/  home, about, services, waste-categories, login, register, privacy, terms, 401/403
   ├─ app/dashboard/  customer   ├─ app/operator/  operator   ├─ app/admin/  admin
   ├─ app/api/auth/[...all]  Better Auth handler
   ├─ components/  navbar, footer, chat widget, dashboard shell, charts, ui kit
   ├─ lib/  auth (server), auth-client, api (Bearer token fetch), constants
   └─ proxy.js  route guard
```

## ☁️ Deploy (short)
- **Server** → Render / Railway: root `server`, start `npm start`, add all env vars, `CLIENT_URL` = live frontend URL.
- **Client** → Vercel: root `client`, env vars; set `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `JWT_ISSUER` = live frontend URL and `NEXT_PUBLIC_API_URL` = live backend URL.
- Google OAuth: add `https://<your-frontend>/api/auth/callback/google`.
- Re-run `npm run seed` with `CLIENT_URL` set to the live URL so category images point to the deployed site.

# HobbyShare

A peer-to-peer marketplace for renting hobby equipment in supported European countries. HobbyShare is a full-stack app built with **React + Vite**, **Express** and **MongoDB**. Owners list gear, renters request dates, and owners accept or decline every request. The public interface is in English, new listings are priced in euros (EUR), and rentals are agreed and paid directly between members. Saved gear, private rental messages, in-app and email notifications, and a trust & safety console are included.

HobbyShare is an independent project — not a registered company, and not a payment processor or escrow service. No online payments or deposits are taken; members agree payment and handover directly.

> **Your next hobby starts here.**

---

## Features

- **Discovery** — landing page with search, categories, featured and recent listings, how-it-works, benefits and clear trust signals.
- **Explore** — full-text search, category, city, daily-price and available-date filters, sorting by newest or price, pagination and a **map view** with OpenStreetMap markers. A “This weekend” shortcut and date-aware results only show gear that is free for the whole window.
- **Listing detail** — photo gallery, owner profile and rating, condition, availability window, blocked-date calendar, date picker, automatic inclusive-day total in EUR, view/save counts, reporting and similar items.
- **Map search** — an interactive OpenStreetMap view on Explore, centred on Europe. Listings are geocoded from their city, coordinates are stored on the listing, and markers link straight to the item. Leaflet is lazy-loaded only when the map is opened.
- **Accounts and security** — email verification with hashed, expiring tokens, a verified-email badge on profiles and listings, password reset by email, and automatic sign-out of old sessions after a password change.
- **SEO** — dynamic `sitemap.xml`, `robots.txt`, per-page titles/descriptions, canonical URLs, Open Graph/Twitter cards, Product and Breadcrumb JSON-LD, and server-injected metadata for listing pages so search engines and chat previews see real content.
- **Categories** — 13 built-in categories across sport, music, outdoors, making and family life. Category values stay in English in MongoDB and query strings. Owners can request a missing category from the listing form, and admins approve or decline it from the console with an email update.
- **Rental workflow** — pending → accepted / rejected / cancelled → completed. Owners approve requests, overlapping pending requests are automatically declined, and accepted dates are blocked for everyone else. Accepted rentals show a shared pick-up/return **handover checklist**, a plain-language cancellation policy and a one-click **calendar export** (`.ics`).
- **Saved gear** — heart any listing, compare it later in the dashboard, and see how many members saved each item.
- **Private messaging** — one thread per rental, available to the renter and owner, with unread counts and in-app notifications. No phone numbers required.
- **Notifications** — a live bell and dedicated inbox for requests, messages, reviews, moderation and reports, mirrored by transactional email. Optional **browser push** (free web push, no account needed) delivers the same alerts when HobbyShare is not open. The default console transport keeps a local outbox in the admin console; real delivery works through the free Gmail API as your own address, or through Mailjet/Brevo/Resend, and every member can opt out in profile settings.
- **Pick-up and return reminders** — a lightweight scheduler alerts both sides the day before a rental starts and the day before it is due back. It runs while the API is awake and stores a per-booking flag, so a reminder is never sent twice.
- **PWA** — installable on desktop and mobile from the browser, with an app manifest, offline shell for static assets and the push service worker. No store listing or native app required.
- **Guides** — nine editorial guides in English covering handovers, camera gear, first camping trips, guitar rentals, party/event gear, buying vs renting and how HobbyShare works, published as real pages with metadata and sitemap entries.
- **Owner controls** — pause and reactivate listings, block specific date ranges for trips or repairs, and see views and saves per listing.
- **Dashboards** — manage listings, saved gear, messages, incoming requests, outgoing requests, active rentals, history, reviews and profile settings.
- **Listing management** — create and edit listings with validated fields and up to six uploaded photos, previews and deletion protection while rentals are active. Photos go to Cloudinary when configured, with a local-disk fallback for development.
- **Profiles** — public member profile with listings, reviews, rating, completed-rental count and a computed response-time badge; avatar upload plus editable bio, location and phone.
- **Reviews** — two-way reviews after a completed rental: the renter reviews the owner and the owner reviews the renter, one review per side. The response-time badge is computed only from real reply timestamps and needs at least two samples before it appears.
- **Trust & safety** — report listings, profiles and reviews; admins review a queue, hide or restore listings and remove reviews from a dedicated console that also shows the transactional email outbox.
- **European market** — supported European country locations and EUR-only new listings. Legacy non-EUR records remain readable for account history but are excluded from public listing results until owners reprice and relocate them accurately; no automatic exchange conversion is performed.
- **Legal pages** — `/terms`, `/privacy` and `/cookies` are presented in English. Their jurisdiction and advertising disclosures reflect the current operator and configuration and require review before launch in additional countries.
- **Auth and hardening** — bcrypt password hashing, JWT in an `httpOnly` `SameSite=Lax` cookie, protected routes, login/register limits, write rate limiting and an origin check on mutations.
- **Presentation** — responsive Tailwind layout in LTR, loading skeletons, empty states, error states, toasts, dialogs and accessible controls.

---

## Tech stack

| Layer      | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| Frontend   | React 19, Vite 6, React Router 7, Tailwind CSS 3, Lucide icons     |
| Backend    | Node.js 20+, Express 4, Mongoose 9, Zod 4, JWT, bcryptjs           |
| Database   | MongoDB (local or Atlas)                                           |
| Uploads    | Multer + Cloudinary (local disk fallback in development)           |
| Email      | Console outbox (default), Gmail API (own address), Mailjet/Brevo/Resend HTTPS API |
| Push       | Web Push (VAPID) + service worker, manifest-based PWA             |
| Tooling    | npm workspaces, concurrently, nodemon, web-push                   |

---

## Quick start

### 1. Prerequisites

- Node.js **20 or newer**
- npm 10+
- MongoDB running locally, or a MongoDB Atlas connection string

Local MongoDB example:

```bash
mongod --dbpath "C:\data\db"
```

or use the MongoDB service installed on your machine. The default connection string is `mongodb://127.0.0.1:27017/hobbyshare`.

### 2. Install

From the repository root:

```bash
npm install
```

### 3. Configure the server

```bash
copy server\.env.example server\.env
```

PowerShell equivalent:

```powershell
Copy-Item server\.env.example server\.env
```

Then review `server/.env`:

```dotenv
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/hobbyshare
JWT_SECRET=change-me-to-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
UPLOAD_DIR=uploads
EMAIL_TRANSPORT=console
EMAIL_FROM=HobbyShare <notifications@example.com>
APP_URL=http://localhost:5173
# Optional: Cloudinary keeps uploads across restarts. Omit for local disk.
# CLOUDINARY_CLOUD_NAME=
# CLOUDINARY_API_KEY=
# CLOUDINARY_API_SECRET=
# CLOUDINARY_FOLDER=hobbyshare
# Optional: free browser push. Generate with `npx web-push generate-vapid-keys --json`.
# If both keys are empty, push is disabled and the app falls back to in-app + email.
# VAPID_PUBLIC_KEY=
# VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:you@example.com
# Optional: Google AdSense (supported European countries only).
# ADSENSE_CLIENT=
# VITE_ADSENSE_SLOT=
ADS_COUNTRIES=DE,FR,ES,IT,PT,NL,BE,AT,PL,SE
REMINDERS_ENABLED=true
```

`EMAIL_TRANSPORT` defaults to `console`, which logs emails locally and records them in the admin outbox — no provider key needed. For real delivery from your own Gmail address use `EMAIL_TRANSPORT=gmail` (free, no domain, see [Email delivery](#email-delivery)), or use `mailjet` with an API key and secret, `brevo` with a `BREVO_API_KEY`, or `resend` with a verified domain. Use `off` to disable delivery.

Use a long random `JWT_SECRET` outside local development. For Atlas, replace `MONGODB_URI` with your cluster URI, for example:

```dotenv
MONGODB_URI=mongodb+srv://user:password@cluster.example.mongodb.net/hobbyshare
```

### 4. Catalogue data (no seeding in production)

> **Do not run `npm run seed` against the hosted database** — it drops every collection. The bundled seed contains legacy sample data and is not maintained for the current Europe/EUR country allowlist. Use it only in a throwaway local database; do not relabel old locations or currencies as European/EUR data.

For the real catalogue, never seed. Use the bulk importer with your own photos and descriptions: see [docs/ADDING-LISTINGS.md](docs/ADDING-LISTINGS.md). It validates photos and required fields first, uploads to Cloudinary (or refuses to continue when production would store them on ephemeral disk), and can update the owner profile in the same run.

The existing representative catalogue contains legacy examples generated from `content/listings.json` by `scripts/build-representative-pack.mjs`. Its locations and prices are not European EUR listings and must not be relabeled as such. Replace them with real listings located in supported European countries, priced in EUR, with current photos and accurate descriptions.

### 5. Run the app

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:5000/api>
- Health check: <http://localhost:5000/api/health>

Vite proxies `/api` and `/uploads` to the API in development, so cookies and relative upload URLs work without extra configuration.

---

## Scripts

Run these from the repository root:

| Command             | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `npm run dev`       | Start API and Vite dev server together                             |
| `npm run dev:server`| Start only the API with nodemon                                    |
| `npm run dev:client`| Start only the Vite frontend                                       |
| `npm run seed`      | Legacy destructive seed (local only; predates the Europe/EUR rules) |
| `npm run create-admin` | Create or promote an admin from `ADMIN_*` env vars (safe in production) |
| `npm run make-owner` | Promote an existing account to the single owner role            |
| `npm run test-email` | Send one test email through the configured provider            |
| `npm run gmail-auth` | Create a Gmail API refresh token for `EMAIL_TRANSPORT=gmail`   |
| `npm run geocode`   | Backfill map coordinates for listings that do not have them       |
| `npm run import:listings` | Bulk-add/update/delete real listings from `content/listings.json` (`--dry-run`, `--update`, `--delete`) |
| `npm run build`     | Build the frontend into `client/dist`                              |
| `npm start`         | Start the API and serve `client/dist` if it exists                 |
| `npm run smoke`     | API smoke test script (`server/scripts/smoke.mjs`)                 |

### Production-style run

```bash
npm run build
npm start
```

With `client/dist` present, Express serves the built SPA and its client-side routes from <http://localhost:5000>. Uploaded photos are served from `/uploads`.

---

## Deploy for free (Render + MongoDB Atlas)

The included `render.yaml` deploys the API and the built client as one free Render web service backed by a free MongoDB Atlas cluster. Neither requires a credit card.

### 1. Create the database (Atlas free tier)

1. Sign up at <https://www.mongodb.com/cloud/atlas/register> and create an **M0 Free** cluster.
2. **Database Access** → add a user with a strong password.
3. **Network Access** → allow `0.0.0.0/0`. Render's free instances do not have fixed outbound IPs; a strong database password is what protects the cluster.
4. **Connect → Drivers** → copy the `mongodb+srv://…` string and add the database name:

   ```text
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/hobbyshare?retryWrites=true&w=majority
   ```

### 2. Push the code to GitHub

```bash
git remote add origin https://github.com/<you>/hobbyshare.git
git push -u origin master
```

### 3. Deploy on Render

1. Sign up at <https://render.com> (no card for the free plan).
2. **New → Blueprint**, connect the repository, and apply it.
3. When prompted, paste the Atlas connection string into `MONGODB_URI`. `JWT_SECRET` is generated automatically, and `NODE_ENV=production` enables secure cookies. Instead of a URI you can set `MONGODB_HOST`, `MONGODB_USER` and `MONGODB_PASSWORD`; the server URL-encodes the password and appends `MONGODB_DB` (default `hobbyshare`).
4. Deploy. Render serves the site at `https://<service-name>.onrender.com` with HTTPS; no separate frontend host is needed.

`CLIENT_ORIGIN` and `APP_URL` fall back to Render's `RENDER_EXTERNAL_URL`, so links in email point at the live site without extra configuration.

### 4. Create your admin account

Do **not** run `npm run seed` against the hosted database — it drops every collection. Create an admin instead. Pass the database details as separate values so special characters in the password are encoded for you:

```powershell
$env:ADMIN_DB_HOST="<cluster>.xxxxx.mongodb.net"   # no scheme, no trailing slash
$env:ADMIN_DB_USER="<db-user>"
$env:ADMIN_DB_PASSWORD='<raw-password>'             # single quotes: no shell expansion
$env:ADMIN_EMAIL="you@example.com"
$env:ADMIN_PASSWORD="<strong-admin-password>"
npm run create-admin
```

A complete URI also works if you prefer:

```powershell
$env:ADMIN_MONGODB_URI='mongodb+srv://user:encoded-password@host/hobbyshare?retryWrites=true&w=majority'
$env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="<strong-admin-password>"; npm run create-admin
```

Re-running it promotes an existing account; add `ADMIN_RESET_PASSWORD=1` to also reset its password. From the Render **Shell** tab you can omit the host/user/password, since `MONGODB_URI` is already configured there.

If the script reports `querySrv ECONNREFUSED`, your local DNS refuses SRV lookups from Node. The script retries with public DNS automatically; to pin specific resolvers instead, set `ADMIN_DNS_SERVERS="1.1.1.1,8.8.8.8"`.

### Owner and admin roles

HobbyShare has three roles:

| Role | What they can do |
| --- | --- |
| `user` | Normal member: list gear, book, message, review |
| `admin` | Staff account with the console sections the owner granted (`stats`, `reports`, `members`, `categories`, `emails`) |
| `owner` | Full access **plus** the Admins tab: add admins, revoke permissions, remove admins. The owner cannot be demoted or restricted |

The owner is the only account that can manage admins. Admins never see the Admins tab and the API rejects them with `403`, even if they craft the request themselves.

Turn your account into the owner from the CLI (promotes the existing member, password unchanged):

```powershell
$env:ADMIN_EMAIL="you@example.com"
npm run make-owner
```

Or set it directly in Atlas — see [`docs/ATLAS-OWNER.md`](docs/ATLAS-OWNER.md).

Day-to-day, open **Admin → Admins**: type a member's email to grant access, then click the permission chips to switch sections on or off. **Remove** turns the account back into a normal member.

### Free-tier limits to know

| Limit | Effect | Workaround |
| --- | --- | --- |
| Free web service sleeps after ~15 min | First visit takes ~30–60 s to wake | Expected on free; upgrade to remove |
| Ephemeral filesystem | Photos uploaded to `/uploads` disappear on redeploy/restart | Configure the free Cloudinary tier (see [Image uploads](#image-uploads)); otherwise use external image URLs |
| Atlas M0: 512 MB, no backups | Small dataset, no automatic restore | Keep demo data small; export manually |
| Email sending | `console` only records email in the admin outbox; free Render services cannot use SMTP ports | Use the Gmail API (free, your own address) or another HTTPS API provider |
| Single API instance | Booking overlap lock is in-process | Fine for one Render instance |

### Rotating the database password

1. **Atlas** → **Database Access** → select the user → **Edit** → **Edit Password** → save.
2. **Render** → **Environment**:
   - If you use the parts, update `MONGODB_PASSWORD` only and save.
   - If you use `MONGODB_URI`, replace the password (percent-encode `+`, `/`, `@`, `?`, `#` and `%`).
   - Saving triggers a redeploy; the site is unavailable to logged-in users until it finishes.
3. **Local** `server/.env` or shell: update `ADMIN_DB_PASSWORD` if you plan to run `npm run create-admin` again.
4. Confirm the live site: `GET /api/health` returns `ok` and `/api/categories` returns the list.

---

## Email delivery

Emails are sent from `createNotification`, so every booking request, message, review and moderation action mirrors in-app. Delivery is best-effort: a provider failure is recorded in the admin outbox and never fails the user action. Every message is stored in `EmailMessage` and members can opt out from profile settings.

| `EMAIL_TRANSPORT` | Behaviour |
| --- | --- |
| `console` (default) | Logs the email and stores it in the outbox; nothing is delivered |
| `gmail` | Sends through the Gmail API as your own address; needs `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_REFRESH_TOKEN` |
| `mailjet` | Delivers through the Mailjet HTTP API; needs `MAILJET_API_KEY` + `MAILJET_API_SECRET` and a verified sender |
| `brevo` | Delivers through the Brevo HTTP API; needs `BREVO_API_KEY` and a verified, activated sender |
| `resend` | Delivers through the Resend HTTP API; needs `RESEND_API_KEY` and a verified domain |
| `off` | Records messages as `skipped` and sends nothing |

> **Why no SMTP?** Render blocks outbound traffic on ports 25, 465 and 587 for free web services (since 26 Sep 2025). Any SMTP relay times out there — including Gmail's. Only HTTPS APIs on port 443 work on the free plan, which is what the transports above use. The Gmail *API* is not SMTP: it runs on 443 and sends as your real mailbox.

### Free delivery with your own Gmail (no domain needed)

The Gmail API sends through Google itself, so SPF/DKIM are Google's own and the mail arrives as normal Gmail — unlike a third-party relay claiming to be `@gmail.com`. It is free, needs no domain, and the whole setup takes about five minutes.

Use a **Personal mode** project: it is exempt from OAuth verification, the unverified-app warning, the 100-user cap and the 7-day test-token expiry. Personal mode is a one-time choice, so an existing External project cannot be converted — create a new one.

1. Open the **[Personal mode onboarding page](https://console.cloud.google.com/auth/overview/personal)**. It creates a project (default name `personal-mode-app`).
2. Application type **Desktop app**, tick the Terms of Service box → **Continue**. Copy the **Client ID** and **Client secret** from the dialog; the secret is not shown again.
3. **APIs & Services → Library** → search **Gmail API** → **Enable** (the onboarding does not enable it for you).
4. **Google Auth Platform → Data access → Add or remove scopes** → add `https://www.googleapis.com/auth/gmail.send`.
5. On your machine, in the project root:

   ```bash
   npm run gmail-auth
   ```

   Paste the client ID and secret when asked. The browser opens Google's consent screen; approve sending with the account that created the project. The script prints these four lines:

   ```dotenv
   EMAIL_TRANSPORT=gmail
   GMAIL_CLIENT_ID=…
   GMAIL_CLIENT_SECRET=…
   GMAIL_REFRESH_TOKEN=…
   ```

6. Render → your service → **Environment**: set those four values plus `EMAIL_FROM` to the same Gmail address, then **Save changes**:

   ```dotenv
   EMAIL_FROM=HobbyShare <you@gmail.com>
   ```

   For local development put the same lines in `server/.env`.
7. Open **Admin → Emails → Send test email**. The toast reports `sent` with the real provider message id, and the mail lands in the Gmail inbox.

Notes:

- Personal mode only authorises the Google account that created the project. Signing in with any other account returns `client_user_mismatch`.
- Consumer Gmail accounts can send to roughly 500 recipients per day — far above this app's volume. Google Cloud's Gmail API quota is separate and generous.
- `EMAIL_FROM` must be the account you approved (or an alias configured under Gmail → *Send mail as*). Anything else fails with *You may not send from that address*.
- `invalid_grant` in the outbox means the refresh token was revoked (password change, manual revoke). Run `npm run gmail-auth` again and update `GMAIL_REFRESH_TOKEN`. The token does not expire otherwise.
- `deleted_client` means the OAuth client was removed in the console: create another **Desktop app** client and rerun the helper.
- The refresh token lets its holder send mail as you: keep it in Render's environment, never commit it.
- No app password or 2-Step Verification is involved; that is only needed for SMTP, which Render cannot reach.
- Ignore Google's *brand verification* / *Verification Center* entirely. It checks Search Console ownership and will never accept `*.onrender.com`; Personal mode does not require it. If you already started a verification request, click **Cancel**.

### Free delivery with Mailjet (requires a domain)

Free forever at 6,000 emails/month (200/day), HTTPS API. Mailjet no longer accepts free mailbox domains (`gmail.com`, `hotmail.com`, `yahoo.com`, …) as sender addresses — use the Gmail transport above, or a domain you own here.

1. Create an account at <https://www.mailjet.com> and complete the short onboarding form.
2. **Account → Sender addresses & domains**: either validate a **domain you own** (add the SPF/DKIM records Mailjet shows), or add a sender address on that domain.
3. **Account → API keys → Create a new key**. Copy both the **API key** and the **secret key**.
4. Set these in Render (or `server/.env`):

   ```dotenv
   EMAIL_TRANSPORT=mailjet
   MAILJET_API_KEY=…
   MAILJET_API_SECRET=…
   EMAIL_FROM=Your Name <your-verified@address>
   ```

5. Redeploy, then test:

   ```bat
   set EMAIL_TO=you@example.com
   npm run test-email
   ```

   It prints the outbox status, provider id or provider error. The admin **Emails** tab shows the same record and has a **Send test email** button.

   `EMAIL_FROM` accepts `Name <address>` or a bare `address`; a missing pair of angle brackets is fixed automatically. The address itself must be the one you verified with the provider.

Brevo (`brevo` + `BREVO_API_KEY`) and Resend (`resend` + `RESEND_API_KEY`, verified domain) are also wired in. Resend without a verified domain can only deliver to the account owner's address.

Deliverability tip: `EMAIL_FROM` must exactly match the verified sender/domain, or the provider rejects the message. Authenticating a domain (SPF/DKIM) is what keeps mail out of spam.

---

## Image uploads

Uploaded photos are written to **Cloudinary** when `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` are set. This is strongly recommended on Render, whose free instances lose the local filesystem on every restart or redeploy.

1. Create a free Cloudinary account.
2. Copy the cloud name, API key and API secret from the dashboard.
3. Set them in `server/.env` for local development or in **Render → Environment** for production. `CLOUDINARY_FOLDER` defaults to `hobbyshare`.
4. Upload a test photo and confirm the API response contains `"storage": "cloudinary"`.

The upload uses a signed Cloudinary request built with `fetch` and `FormData`, so no extra SDK is installed. Without the three variables, the API falls back to `server/uploads` and logs a production warning. Files there still work until the instance restarts.

## Map search

Explore has a grid/map toggle. Map requests use `GET /api/listings?map=true&limit=200`, and markers link to listing pages. Coordinates are resolved when a listing is created or edited, first from a built-in table of European cities and towns and then from OpenStreetMap Nominatim with throttled requests and a custom `User-Agent`. A city that cannot be resolved leaves the listing off the map but otherwise fully usable. Run `npm run geocode` to backfill older listings.

Map tiles come from the OpenStreetMap tile servers, with Esri's light grey basemap as an automatic fallback after three failed tiles; both are attributed in the map footer. No API key or paid plan is required. The server answers with `Referrer-Policy: strict-origin-when-cross-origin` so tile requests identify the app — with `no-referrer` OpenStreetMap answered with `403 Access blocked` in production, which is the bug that fallback now papers over. Coordinates come from the local city table and, as a fallback, Nominatim.

## Browser push and the PWA

HobbyShare ships an installable PWA and optional web push. Both are free and need no account:

1. Generate a key pair once: `npx web-push generate-vapid-keys --json`.
2. Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` in `server/.env` and in **Render → Environment**. Without both keys the API still starts and reports push as disabled; in-app and email notifications keep working.
3. Restart the API. Open **Dashboard → Profile settings** and use **Enable notifications** to subscribe the current browser, then **Send test**.

Delivery is best-effort and stale subscriptions are removed automatically. On iPhone and iPad, notifications only work after adding HobbyShare to the Home Screen. Service worker registration is production-only so Vite’s development server never serves a stale cache.

The reminder sweep is controlled by `REMINDERS_ENABLED` (default `true`). It runs every 15 minutes while the API is awake and stores `pickupReminderSentAt` / `returnReminderSentAt`, so a cold start or a concurrent run cannot send the same reminder twice.

---

## Advertising (optional)

HobbyShare shows **one responsive Google AdSense unit** on pages with substantial content: the listing detail page (after the owner card, before “More in [category]”), the explore results page (below the results), the guides index, and each guide article (below the content). Every unit is below the fold and nowhere near booking controls. There is one unit per page. There are no ads on login, signup, dashboard, admin, booking, legal, notification or error pages.

Ads are served only in **supported European countries**:

- On each HTML request, the server resolves the visitor's country using `CF-IPCountry` / `X-Vercel-IP-Country` when a CDN supplies it, otherwise the bundled MaxMind GeoLite2 database via `geoip-lite` (no IP is sent to a third party and nothing is stored).
- Only visitors whose country is in `ADS_COUNTRIES` (default: the supported European country list) receive the AdSense script, the `hs-ads` meta flag and ad units. Visitors elsewhere never load the AdSense library and see no ads. Where consent is required (for example in the EEA, UK, and Switzerland), Google's consent message must be presented before personalized advertising cookies are used — configure a Google-certified CMP in AdSense for EEA/UK traffic.
- The `google-adsense-account` meta tag and `/ads.txt` remain visible globally for site verification. In AdSense, turn **Auto ads off** so only the manual slots are used.
- **Privacy settings** in the footer is shown only when the visitor is in an eligible country; it opens Google's privacy tools when available or falls back to the cookie policy.

### Enable it

1. Apply for AdSense and add `hobbyshare.onrender.com` as a site. Approval often fails for marketplaces with mostly user-generated, thin listing pages; publishing a few original guides first improves the odds. A custom domain is also stronger than a shared `*.onrender.com` subdomain.
2. Create a **Display ad unit** in AdSense and copy its slot ID.
3. Set the values in `client/.env` for local builds, and in Render → Environment (the server reads `VITE_ADSENSE_CLIENT` or `ADSENSE_CLIENT` at runtime):

   ```dotenv
   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
   VITE_ADSENSE_SLOT=1234567890
   ADS_COUNTRIES=DE,FR,ES,IT,PT,NL,BE,AT,PL,SE
   ```

4. Keep the exact `google.com, pub-…, DIRECT, …` line in `client/public/ads.txt`.
5. Turn **Auto ads off** in AdSense so ads only appear in the manual slots.
6. Redeploy. Ads render only when both `VITE_` values are valid, the browser received the server's `hs-ads` flag, and the visitor is in a supported European country.

Revenue is modest at low traffic. Ads supplement the marketplace; they do not replace booking fees or featured listings.

---

## How the rental flow works

```
pending ──accept──▶ accepted ──complete──▶ completed
   │                  │
   ├──reject──▶ rejected
   └──cancel──▶ cancelled ◀──cancel── accepted
```

- Dates are **inclusive**: 1 June → 3 June is 3 rental days.
- Renters cannot request their own listing, dates in the past, dates outside the owner's availability window, or overlapping dates that are already accepted.
- Explore date search only returns listings that are free for the entire requested window: the availability window, accepted bookings and owner-blocked ranges are all checked.
- A renter cannot have two pending requests for the same dates.
- When an owner accepts a request, any **pending** requests for overlapping dates on that listing are automatically rejected.
- Only the owner can accept, reject or complete; either party can cancel a pending or accepted rental.
- Only the renter can review a **completed** rental, and only once.
- There is no online checkout: the app calculates the total in the listing's currency (EUR for new listings), and the members arrange payment directly. HobbyShare never holds funds or takes a deposit.

The booking stores the agreed listing currency and price at request time; historical bookings retain their original currency.

---

## Currency and location

- The public marketplace accepts locations from the configured geographic-Europe country allowlist. The allowlist is an explicit product scope, not a legal determination of European geography.
- New listings are priced in **euros (EUR)** only. The app does not automatically convert legacy amounts.
- The map starts centred on Europe. City coordinates are geocoded from the selected city and country.
- Public listings must be active, use EUR and have a supported country code. Legacy listings outside the supported countries remain stored for owners and booking history but are not public until they are accurately updated; do not move a listing to another country unless the equipment is actually there.

---

## Project structure

```
.
├── client/
│   ├── public/
│   └── src/
│       ├── components/       # UI kit, layout, listing, booking, messages, reports
│       ├── context/          # Auth, currency, notifications, toast providers
│       ├── lib/              # API client, formatting and date helpers
│       ├── pages/            # Landing, Explore, ItemDetail, Dashboard, Admin, auth…
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── src/
│   │   ├── config/           # Environment and MongoDB connection
│   │   ├── controllers/      # Auth, users, listings, bookings, messages, moderation
│   │   ├── middleware/       # Auth, validation, uploads, errors
│   │   ├── models/           # User, Listing, Booking, Review, Message, Report, CategoryRequest…
│   │   ├── routes/           # Express routers
│   │   ├── seed/             # Demo data and destructive seed runner
│   │   ├── utils/            # Dates, currency, locks, categories, email, serialisation, phone
│   │   ├── validation/       # Zod request schemas
│   │   ├── app.js
│   │   └── index.js
│   ├── uploads/              # Runtime image uploads (git-ignored)
│   └── .env.example
├── docs/API.md
└── package.json              # npm workspaces + root scripts
```

---

## Data model

### User

`name`, `email` (unique), `passwordHash` (select: false), `avatar`, `location { city, country, countryCode }` (configured European country), `bio`, `phone` (international format), `preferredCurrency` (`EUR` for new profiles; legacy values may remain), `emailNotifications`, `role` (`user`, `admin` or `owner`), `adminPermissions { stats, reports, members, categories, emails }`, `adminGrantedAt`, `adminGrantedBy`, `createdAt`.

### Listing

`ownerId → User`, `title`, `description`, `category`, `dailyPrice`, `currency` (`EUR` for new listings; legacy currencies are retained only for old records), `images[]` (1–6), `location { city, country, countryCode, coordinates }` (configured European country for public listings), `condition`, `availability { from, to }`, `blockedRanges[] { startDate, endDate, note }`, `status` (`active`, `paused`), `hidden`, `hiddenReason`, `views`, `featured`, `createdAt`.

### Booking

`listingId → Listing`, `renterId → User`, `ownerId → User`, `startDate`, `endDate`, `days`, `totalPrice`, `currency`, `status` (`pending`, `accepted`, `rejected`, `cancelled`, `completed`), `createdAt`.

### Review

`bookingId → Booking` (unique), `authorId → User`, `targetUserId → User`, `rating` (1–5), `comment`, `createdAt`.

### Favorite

`userId → User`, `listingId → Listing`, unique per pair, `createdAt`.

### Message

`bookingId → Booking`, `senderId → User`, `body`, `readAt`, `createdAt`.

### Notification

`userId → User`, `type` (`booking`, `message`, `review`, `listing`, `system`), `title`, `body`, `link`, `readAt`, `createdAt`.

### Report

`reporterId → User`, `targetType` (`listing`, `user`, `review`), `targetId`, `reason`, `details`, `status` (`open`, `resolved`, `dismissed`), `resolutionNote`, `resolvedBy → User`, `resolvedAt`, `createdAt`.

### CategoryRequest

`name`, `nameKey`, `requestedBy → User`, `note`, `status` (`pending`, `approved`, `rejected`), `reviewedBy → User`, `reviewedAt`, `resolutionNote`, `createdAt`. An approved request becomes an available listing category; the built-in 13 categories live in `server/src/constants.js`.

### EmailMessage

`userId → User`, `to`, `subject`, `text`, `html`, `type`, `status` (`sent`, `failed`, `skipped`), `provider`, `providerId`, `error`, `createdAt`. This is the delivery log behind the admin email outbox.

---

## API

The API is documented in detail in **[docs/API.md](docs/API.md)**.

Base URL: `http://localhost:5000/api`

| Method | Endpoint                  | Purpose                                  |
| ------ | ------------------------- | ---------------------------------------- |
| GET    | `/health`                 | Service health                           |
| POST   | `/auth/register`          | Create account, start session and send verification email |
| POST   | `/auth/login`             | Start session                            |
| POST   | `/auth/logout`            | Clear session cookie                     |
| GET    | `/auth/me`                | Current user                             |
| POST   | `/auth/verify-email`      | Consume an email-verification token      |
| POST   | `/auth/resend-verification` | Send a new verification link           |
| POST   | `/auth/forgot-password`   | Request a password-reset link            |
| POST   | `/auth/reset-password`    | Set a new password with a reset token    |
| GET    | `/listings`               | Search, filter by dates, sort and paginate. `map=true&limit=200` returns map results |
| GET    | `/listings/mine`          | Listings owned by the current user       |
| GET    | `/listings/:id`           | Listing detail, owner stats, booked dates |
| POST   | `/listings`               | Create listing                           |
| PATCH  | `/listings/:id`           | Update own listing                       |
| PATCH  | `/listings/:id/status`    | Pause or reactivate own listing          |
| PUT    | `/listings/:id/blocked-dates` | Replace owner-blocked date ranges    |
| DELETE | `/listings/:id`           | Delete own listing                       |
| GET    | `/categories`             | Built-in and approved categories         |
| POST   | `/categories/requests`    | Request a new listing category           |
| GET    | `/categories/requests/mine` | Category requests by the current user  |
| GET    | `/favorites`              | Saved gear                               |
| POST   | `/favorites/:id`          | Toggle a listing in saved gear           |
| DELETE | `/favorites/:id`          | Remove a listing from saved gear         |
| GET    | `/bookings/mine`          | Bookings as renter or owner              |
| POST   | `/bookings`               | Request rental dates                     |
| GET    | `/bookings/:id/messages`  | Rental message thread                    |
| POST   | `/bookings/:id/messages`  | Send a rental message                    |
| PATCH  | `/bookings/:id/accept`    | Owner accepts request                    |
| PATCH  | `/bookings/:id/reject`    | Owner rejects request                    |
| PATCH  | `/bookings/:id/cancel`    | Renter or owner cancels                  |
| PATCH  | `/bookings/:id/complete`  | Owner completes rental                   |
| PATCH  | `/bookings/:id/handover`  | Tick or untick a handover checklist item |
| POST   | `/reviews`                | Review the other side of a completed rental |
| GET    | `/push/public-key`        | Public VAPID key and whether push is enabled |
| GET    | `/push/status`            | Push status and subscribed device count  |
| POST   | `/push/subscribe`         | Store a browser push subscription        |
| POST   | `/push/unsubscribe`       | Remove the current device's subscription |
| POST   | `/push/test`              | Send a test notification to your devices |
| GET    | `/notifications`          | In-app notifications and unread count    |
| PATCH  | `/notifications/:id/read` | Mark one notification as read            |
| POST   | `/notifications/read-all` | Mark every notification as read          |
| DELETE | `/notifications/read`     | Clear read notifications                 |
| POST   | `/reports`                | Report a listing, profile or review      |
| GET    | `/reports/mine`           | Reports submitted by the current user    |
| GET    | `/admin/stats`            | Admin dashboard statistics               |
| GET    | `/admin/reports`          | Moderation report queue                  |
| PATCH  | `/admin/reports/:id`      | Resolve/dismiss a report and moderate    |
| GET    | `/admin/users`            | Search members                           |
| GET    | `/admin/emails`           | Recent transactional email outbox        |
| GET    | `/admin/category-requests`| Review requested categories              |
| PATCH  | `/admin/category-requests/:id` | Approve or reject a category request |
| PATCH  | `/users/me`               | Update own profile                       |
| GET    | `/users/:id`              | Public profile, listings and reviews     |
| POST   | `/uploads`                | Upload up to six images                  |

Authenticated requests use the `hs_token` cookie, set automatically by login and register. In `curl`, use a cookie jar (`-c cookies.txt -b cookies.txt`).

---

## Configuration reference

### Server (`server/.env`)

| Variable        | Default                                     | Description                                      |
| --------------- | ------------------------------------------- | ------------------------------------------------ |
| `PORT`          | `5000`                                      | API port                                         |
| `NODE_ENV`      | `development`                               | `production` enables secure cookies             |
| `MONGODB_URI`   | `mongodb://127.0.0.1:27017/hobbyshare`      | MongoDB connection string                        |
| `MONGODB_HOST`  | —                                           | Atlas host; used when `MONGODB_URI` is empty     |
| `MONGODB_USER`  | —                                           | Atlas database user                              |
| `MONGODB_PASSWORD` | —                                        | Raw password; percent-encoded automatically      |
| `MONGODB_DB`    | `hobbyshare`                                | Database name used with the parts above          |
| `JWT_SECRET`    | `dev-only-secret-change-me`                 | Signing key; required and ≥32 chars in production |
| `JWT_EXPIRES_IN`| `7d`                                        | Session token lifetime                           |
| `CLIENT_ORIGIN` | `RENDER_EXTERNAL_URL` or `http://localhost:5173` | Allowed CORS origin                        |
| `APP_URL`       | `RENDER_EXTERNAL_URL`, else `CLIENT_ORIGIN` | Public app URL used in email links               |
| `UPLOAD_DIR`    | `uploads`                                   | Local upload directory when Cloudinary is not configured |
| `CLOUDINARY_CLOUD_NAME` | —                                  | Cloud name; with the two keys below, enables Cloudinary uploads |
| `CLOUDINARY_API_KEY` | —                                     | Cloudinary API key                       |
| `CLOUDINARY_API_SECRET` | —                                  | Cloudinary API secret                    |
| `CLOUDINARY_FOLDER` | `hobbyshare`                           | Folder for uploaded listing images       |
| `EMAIL_TRANSPORT`| `console`                                  | `console`, `gmail`, `mailjet`, `brevo`, `resend` or `off` |
| `EMAIL_FROM`    | set to your verified sender address         | Sender name and address shown in member emails   |
| `GMAIL_CLIENT_ID`| —                                          | Required when `EMAIL_TRANSPORT=gmail`            |
| `GMAIL_CLIENT_SECRET`| —                                      | Required when `EMAIL_TRANSPORT=gmail`            |
| `GMAIL_REFRESH_TOKEN`| —                                      | Required when `EMAIL_TRANSPORT=gmail`; made by `npm run gmail-auth` |
| `MAILJET_API_KEY`| —                                          | Required when `EMAIL_TRANSPORT=mailjet`          |
| `MAILJET_API_SECRET`| —                                       | Required when `EMAIL_TRANSPORT=mailjet`          |
| `RESEND_API_KEY`| —                                           | Required when `EMAIL_TRANSPORT=resend`           |
| `BREVO_API_KEY` | —                                           | Required when `EMAIL_TRANSPORT=brevo`            |
| `VAPID_PUBLIC_KEY` | —                                        | Public web-push key; with the private key, enables browser push |
| `VAPID_PRIVATE_KEY` | —                                       | Private web-push key; keep secret                |
| `VAPID_SUBJECT` | —                                           | Contact URI (`mailto:`) sent with push requests  |
| `REMINDERS_ENABLED` | `true`                                  | Run the pick-up/return reminder sweep            |
| `ADSENSE_CLIENT` | —                                          | AdSense publisher ID for server-side gating/injection (`VITE_ADSENSE_CLIENT` is also read) |
| `ADS_COUNTRIES` | *(European list)*                                        | Comma-separated ISO country codes that may load AdSense |
| `ADS_COUNTRY_OVERRIDE` | —                                    | Local testing only: force a country code instead of GeoIP |

### Client

The client calls `/api` by default and relies on the Vite dev proxy. To point at another API host, create `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Optional AdSense values (both required for ad units):

```dotenv
VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
VITE_ADSENSE_SLOT=1234567890
```

When using a different origin, set `CLIENT_ORIGIN` on the server to the frontend origin so credentialed CORS requests are allowed.

---

## Design and UX notes

- Warm ivory, ink and lime palette with Fraunces display type and Inter body text.
- Fully responsive: collapsible mobile navigation, stacked filters, horizontal category rails and a single-column booking panel on small screens.
- Skeleton loading, explicit empty states, inline validation and destructive-action confirmations.
- Toasts are rendered at the top on mobile and bottom-right on desktop.
- Native date inputs are used, with `min`/`max` constrained to the listing availability window and blocked dates rejected server-side.
- All photo URLs are validated as `/uploads/...` or `http(s)` links.

---

## Troubleshooting

**`MongoServerError: connect ECONNREFUSED`** — MongoDB is not running or `MONGODB_URI` is wrong. Start the local service or update `server/.env`.

**Login works in `curl` but not in the browser** — make sure the frontend and API are on the expected origins. The cookie is `httpOnly`, `SameSite=Lax` and becomes `Secure` when `NODE_ENV=production`, so production must be served over HTTPS.

**Photos do not appear after upload** — in production, check that the three `CLOUDINARY_*` variables are set and that requests return `"storage": "cloudinary"`. Locally, without Cloudinary, check that `server/uploads` exists and that Vite proxies `/uploads` (it does by default).

**Need a clean local database** — drop the local `hobbyshare` database or point `MONGODB_URI` at a fresh one. The legacy `npm run seed` is destructive and still contains sample data that does not match the current Europe/EUR scope, so do not use it on the hosted database; create an admin with `npm run create-admin` and add real listings with the importer.

**Ports already in use** — change `PORT`, `CLIENT_ORIGIN` and the Vite proxy target together, or stop the conflicting process.

---

## Scope and limitations

Deliberately out of scope:

- Real payments, deposits and refunds
- Delivery and shipping
- Native mobile apps
- Public social feeds or open-ended chat outside a rental
- AI recommendations
- Subscriptions

Also note:

- Email notifications mirror in-app events. The default transport logs to the console and the admin outbox; real delivery uses the free Gmail API as your own address (`EMAIL_TRANSPORT=gmail`), or another HTTPS API provider. Push notifications are not implemented.
- Email is sent immediately from the API process. For high volume, replace this with a queue/worker so provider latency and retries are isolated from user requests.
- New listings are priced in EUR only. No exchange-rate feed or automatic legacy-price conversion is configured.
- Booking overlap protection uses a per-listing in-process lock, which is sufficient for a single API instance; a multi-instance deployment should use a database-level transaction or distributed lock.
- Uploaded images go to Cloudinary when `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` are set. Without them, uploads fall back to `server/uploads`, which is erased when a free Render instance restarts.
- The legacy seed dataset and legacy representative listings are not suitable for public European-market use; replace them only with accurately located, priced, and described listings.
- Email verification and password reset are implemented. Links are single-use, stored only as SHA-256 hashes, and expire after 24 hours (verification) or one hour (reset). They still require a working email transport, so configure Gmail or another provider before testing them on the live site.
- Map coordinates are resolved from the city (a built-in table for common cities, then OpenStreetMap Nominatim). If a city cannot be geocoded, the listing stays off the map but remains fully usable. Run `npm run geocode` to backfill older listings.
- Public legal pages live at `/terms`, `/privacy` and `/cookies`; their content is maintained in `client/src/pages/Legal.jsx` and the operator contact is `CONTACT_EMAIL` in `client/src/lib/constants.js`.
- AdSense is optional and served only in supported European countries: visitors elsewhere never load the AdSense library. Each page shows at most one manual unit (home, explore, guides, guide article, item detail); see **Advertising** above for setup and approval caveats.
- Admin moderation is role-based inside the app (owner → admins → members); there is no separate staff SSO.

---

## License

HobbyShare is an independent peer-to-peer marketplace project. Photography is loaded from Unsplash and avatars from randomuser.me under their respective terms.

# HobbyShare

A European peer-to-peer marketplace for renting hobby equipment. HobbyShare is a full-stack MVP built with **React + Vite**, **Express** and **MongoDB**. Owners list gear, renters request dates, and owners accept or decline every request.

> **Your next hobby starts here.**

---

## Features

- **Discovery** — landing page with search, categories, featured and recent listings, how-it-works, benefits and demo testimonials.
- **Explore** — full-text search, category, country, city and daily-price filters, sorting by newest or price, currency conversion and pagination.
- **Listing detail** — photo gallery, owner profile and rating, condition, availability window, blocked-date calendar, date picker, automatic inclusive-day total and similar items.
- **Rental workflow** — pending → accepted / rejected / cancelled → completed. Owners approve requests, overlapping pending requests are automatically declined, and accepted dates are blocked for everyone else.
- **Dashboards** — manage listings, incoming requests, outgoing requests, active rentals, history, reviews and profile settings.
- **Listing management** — create and edit listings with validated fields and up to six uploaded photos, previews and deletion protection while rentals are active.
- **Profiles** — public member profile with listings, reviews, rating and completed-rental count; avatar upload and editable bio, location, phone and preferred currency.
- **Reviews** — one review per completed rental, written by the renter about the owner.
- **European by design** — 27 supported countries, EUR / GBP / CHF / SEK / NOK / DKK / PLN / CZK / HUF / RON display currencies, indicative FX conversion, international phone normalisation.
- **Auth** — bcrypt password hashing, JWT in an `httpOnly` `SameSite=Lax` cookie, protected routes and rate-limited login/register.
- **Presentation** — responsive Tailwind layout, loading skeletons, empty states, error states, toasts, dialogs and accessible controls.

---

## Tech stack

| Layer      | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| Frontend   | React 19, Vite 6, React Router 7, Tailwind CSS 3, Lucide icons     |
| Backend    | Node.js 20+, Express 4, Mongoose 8, Zod, JWT, bcryptjs             |
| Database   | MongoDB (local or Atlas)                                           |
| Uploads    | Multer, stored in `server/uploads`                                 |
| Tooling    | npm workspaces, concurrently, nodemon                              |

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
```

Use a long random `JWT_SECRET` outside local development. For Atlas, replace `MONGODB_URI` with your cluster URI, for example:

```dotenv
MONGODB_URI=mongodb+srv://user:password@cluster.example.mongodb.net/hobbyshare
```

### 4. Seed demo data

```bash
npm run seed
```

This drops the `hobbyshare` database and recreates it with:

- 12 users across Europe
- 28 listings in 7 categories
- 30 bookings covering every status
- 14 reviews

Only run it against a development database — it is destructive.

### 5. Run the app

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:5000/api>
- Health check: <http://localhost:5000/api/health>

Vite proxies `/api` and `/uploads` to the API in development, so cookies and relative upload URLs work without extra configuration.

### Demo accounts

All seeded users share the password **`password123`**.

| Account           | Email                    | Location              |
| ----------------- | ------------------------ | --------------------- |
| Maya de Vries     | `demo@hobbyshare.eu`     | Amsterdam, Netherlands |
| Daan Bakker       | `daan@hobbyshare.eu`     | Utrecht, Netherlands   |
| Giulia Romano     | `giulia@hobbyshare.eu`   | Milan, Italy           |
| Jonas Weber       | `jonas@hobbyshare.eu`    | Berlin, Germany        |
| Inês Ferreira     | `ines@hobbyshare.eu`     | Lisbon, Portugal       |
| Camille Laurent   | `camille@hobbyshare.eu`  | Paris, France          |
| Oliver Bennett    | `oliver@hobbyshare.eu`   | London, United Kingdom |
| Freja Nielsen     | `freja@hobbyshare.eu`    | Copenhagen, Denmark    |
| Lukas Bauer       | `lukas@hobbyshare.eu`    | Vienna, Austria        |
| Alba Ruiz         | `alba@hobbyshare.eu`     | Barcelona, Spain       |
| Elin Lindqvist    | `elin@hobbyshare.eu`     | Stockholm, Sweden      |
| Noah Keller       | `noah@hobbyshare.eu`     | Zurich, Switzerland    |

Tip: use **Maya** to request gear and **Daan** to approve requests on his listings. The seed data gives both accounts pending, accepted and completed rentals out of the box.

---

## Scripts

Run these from the repository root:

| Command             | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `npm run dev`       | Start API and Vite dev server together                             |
| `npm run dev:server`| Start only the API with nodemon                                    |
| `npm run dev:client`| Start only the Vite frontend                                       |
| `npm run seed`      | Drop the database and recreate demo users, listings and bookings   |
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

## How the rental flow works

```
pending ──accept──▶ accepted ──complete──▶ completed
   │                  │
   ├──reject──▶ rejected
   └──cancel──▶ cancelled ◀──cancel── accepted
```

- Dates are **inclusive**: 1 June → 3 June is 3 rental days.
- Renters cannot request their own listing, dates in the past, dates outside the owner's availability window, or overlapping dates that are already accepted.
- A renter cannot have two pending requests for the same dates.
- When an owner accepts a request, any **pending** requests for overlapping dates on that listing are automatically rejected.
- Only the owner can accept, reject or complete; either party can cancel a pending or accepted rental.
- Only the renter can review a **completed** rental, and only once.
- Checkout is simulated. No payment provider is called and the UI says so.

The booking stores the listing owner's currency and the price at request time. Display currency is a presentation preference and never mutates the booking.

---

## Currencies and countries

- Listings have a currency chosen by the owner: **EUR, GBP, CHF, SEK, NOK, DKK, PLN, CZK, HUF or RON**.
- Users have a preferred display currency, stored with their profile.
- Explore and listing pages show converted prices with `≈` when the display currency differs from the listing currency.
- Conversion uses an indicative EUR-based rate table in `server/src/constants.js`, mirrored by the client. This is demo FX data, not a live feed.
- 27 European countries are supported with country codes, names and dialling codes. Phone numbers are normalised with `libphonenumber-js`.

---

## Project structure

```
.
├── client/
│   ├── public/
│   └── src/
│       ├── components/       # UI kit, layout, listing, booking, review components
│       ├── context/          # Auth, currency, toast providers
│       ├── lib/              # API client, formatting and date helpers
│       ├── pages/            # Landing, Explore, ItemDetail, Dashboard, auth, legal…
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── src/
│   │   ├── config/           # Environment and MongoDB connection
│   │   ├── controllers/      # Auth, users, listings, bookings, reviews
│   │   ├── middleware/       # Auth, validation, uploads, errors
│   │   ├── models/           # User, Listing, Booking, Review schemas
│   │   ├── routes/           # Express routers
│   │   ├── seed/             # Demo data and destructive seed runner
│   │   ├── utils/            # Dates, currency, locks, serialisation, phone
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

`name`, `email` (unique), `passwordHash` (select: false), `avatar`, `location { city, country, countryCode }`, `bio`, `phone`, `preferredCurrency`, `createdAt`.

### Listing

`ownerId → User`, `title`, `description`, `category`, `dailyPrice`, `currency`, `images[]` (1–6), `location { city, country, countryCode }`, `condition`, `availability { from, to }`, `featured`, `createdAt`.

### Booking

`listingId → Listing`, `renterId → User`, `ownerId → User`, `startDate`, `endDate`, `days`, `totalPrice`, `currency`, `status` (`pending`, `accepted`, `rejected`, `cancelled`, `completed`), `createdAt`.

### Review

`bookingId → Booking` (unique), `authorId → User`, `targetUserId → User`, `rating` (1–5), `comment`, `createdAt`.

---

## API

The API is documented in detail in **[docs/API.md](docs/API.md)**.

Base URL: `http://localhost:5000/api`

| Method | Endpoint                  | Purpose                                  |
| ------ | ------------------------- | ---------------------------------------- |
| GET    | `/health`                 | Service health                           |
| POST   | `/auth/register`          | Create account and start session         |
| POST   | `/auth/login`             | Start session                            |
| POST   | `/auth/logout`            | Clear session cookie                     |
| GET    | `/auth/me`                | Current user                             |
| GET    | `/listings`               | Search, filter, sort and paginate        |
| GET    | `/listings/mine`          | Listings owned by the current user       |
| GET    | `/listings/:id`           | Listing detail, owner stats, booked dates |
| POST   | `/listings`               | Create listing                           |
| PATCH  | `/listings/:id`           | Update own listing                       |
| DELETE | `/listings/:id`           | Delete own listing                       |
| GET    | `/bookings/mine`          | Bookings as renter or owner              |
| POST   | `/bookings`               | Request rental dates                     |
| PATCH  | `/bookings/:id/accept`    | Owner accepts request                    |
| PATCH  | `/bookings/:id/reject`    | Owner rejects request                    |
| PATCH  | `/bookings/:id/cancel`    | Renter or owner cancels                  |
| PATCH  | `/bookings/:id/complete`  | Owner completes rental                   |
| POST   | `/reviews`                | Review a completed rental                |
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
| `JWT_SECRET`    | `dev-only-secret-change-me`                 | JWT signing key — always override in production  |
| `JWT_EXPIRES_IN`| `7d`                                        | Session token lifetime                           |
| `CLIENT_ORIGIN` | `http://localhost:5173`                     | Allowed CORS origin                             |
| `UPLOAD_DIR`    | `uploads`                                   | Upload directory, relative to `server/`          |

### Client

The client calls `/api` by default and relies on the Vite dev proxy. To point at another API host, create `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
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

**Photos do not appear after upload** — check that `server/uploads` exists and that Vite is proxying `/uploads` (it is by default). In production, Express serves the same folder.

**Need a clean demo state** — run `npm run seed` again. This deletes all local data in the configured database, including QA accounts and test listings.

**Ports already in use** — change `PORT`, `CLIENT_ORIGIN` and the Vite proxy target together, or stop the conflicting process.

---

## Scope and limitations

This is an MVP. Deliberately out of scope:

- Real payments, deposits and refunds
- Delivery and shipping
- Native mobile apps
- Chat or social feeds
- AI recommendations
- Subscriptions

Also note:

- FX rates are indicative and static.
- Booking overlap protection uses a per-listing in-process lock, which is sufficient for a single API instance; a multi-instance deployment should use a database-level transaction or distributed lock.
- Uploaded images are stored on the local filesystem.
- Demo reviews and testimonials are fictional.
- Email verification and password reset are not implemented.

---

## License

Demo project for educational and portfolio use. Photography is loaded from Unsplash and avatars from randomuser.me under their respective terms.

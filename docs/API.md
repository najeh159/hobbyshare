# HobbyShare API

REST API for the HobbyShare marketplace.

- **Base URL (development):** `http://localhost:5000/api`
- **Content type:** `application/json` (file uploads use `multipart/form-data`)
- **Auth:** JWT stored in the `hs_token` `httpOnly` cookie
- **Currency:** amounts are numbers; each amount is accompanied by its currency code
- **Dates:** request dates use `YYYY-MM-DD`; timestamps are ISO 8601 strings

The API is served by Express. Vite proxies `/api` and `/uploads` to port 5000 during development.

---

## Contents

1. [Conventions](#conventions)
2. [Authentication](#authentication)
3. [Listings](#listings)
4. [Bookings](#bookings)
5. [Reviews](#reviews)
6. [Users](#users)
7. [Uploads](#uploads)
8. [Health](#health)
9. [Error reference](#error-reference)
10. [Smoke test](#smoke-test)

---

## Conventions

### Authentication

Login and register set a cookie:

```
Set-Cookie: hs_token=<jwt>; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800
```

The token is valid for `JWT_EXPIRES_IN` (default `7d`). When `NODE_ENV=production`, the cookie is also `Secure`, so the API must be served over HTTPS.

Requests that require authentication:

- `GET /auth/me`
- `GET /listings/mine`
- `POST /listings`, `PATCH /listings/:id`, `DELETE /listings/:id`
- all `/bookings` routes
- `POST /reviews`
- `PATCH /users/me`
- `POST /uploads`

Missing or invalid sessions return `401`.

### Currency conversion

Listings store the owner's currency. `GET /listings` accepts a `currency` query parameter and converts prices for filtering and sorting, returning `displayCurrency` alongside the results. Item detail and booking responses keep the listing's original amounts and currency. The frontend adds `≈` when displaying an indicative conversion.

Supported currencies: `EUR`, `GBP`, `CHF`, `SEK`, `NOK`, `DKK`, `PLN`, `CZK`, `HUF`, `RON`.

### Errors

```json
{
  "message": "Human-readable description.",
  "errors": [{ "path": "field.path", "message": "Field-level description." }]
}
```

`errors` is optional and appears for validation failures.

| Status | Meaning                                                        |
| ------ | -------------------------------------------------------------- |
| `200`  | OK                                                              |
| `201`  | Created                                                         |
| `400`  | Invalid request, validation error, or disallowed state change   |
| `401`  | Authentication required or invalid credentials                  |
| `403`  | Authenticated but not allowed                                   |
| `404`  | Resource or API route not found                                 |
| `409`  | Conflict: duplicate, overlap, inactive availability, etc.       |
| `429`  | Login/register rate limit exceeded                              |
| `500`  | Unexpected server error                                         |

### Date semantics

Rental and availability dates are inclusive:

```
days = endDate - startDate + 1
```

A request from `2027-01-15` to `2027-01-17` is **3 days**.

---

## Authentication

### POST `/auth/register`

Create an account and start a session.

**Body**

```json
{
  "name": "Maya de Vries",
  "email": "maya@example.com",
  "password": "password123",
  "location": { "city": "Amsterdam", "countryCode": "NL" },
  "phone": "+31612345678"
}
```

| Field                 | Rules                                                                 |
| --------------------- | --------------------------------------------------------------------- |
| `name`                | 2–60 characters                                                       |
| `email`               | Valid email, normalised to lowercase, unique                          |
| `password`            | 8–72 characters                                                       |
| `location.city`       | 2–60 characters                                                       |
| `location.countryCode`| One of the 27 supported country codes                                 |
| `phone`               | Optional, max 30 characters, normalised with `libphonenumber-js`      |

The user's `preferredCurrency` is derived from the country's currency.

**Response `201`**

```json
{
  "user": {
    "id": "6b17075c5ad784925cd39b7c",
    "name": "Maya de Vries",
    "email": "maya@example.com",
    "avatar": "",
    "bio": "",
    "phone": "+31612345678",
    "location": { "city": "Amsterdam", "country": "Netherlands", "countryCode": "NL" },
    "preferredCurrency": "EUR",
    "createdAt": "2026-12-07T19:00:00.000Z"
  }
}
```

**Errors:** `400` validation, `409` email already registered, `429` rate limited.

### POST `/auth/login`

**Body**

```json
{ "email": "demo@hobbyshare.eu", "password": "password123" }
```

**Response `200`**

```json
{
  "user": {
    "id": "6b1701bd71fe74b49193d22f",
    "name": "Maya de Vries",
    "email": "demo@hobbyshare.eu",
    "avatar": "https://randomuser.me/api/portraits/women/44.jpg",
    "bio": "Product designer, weekend photographer and serial hobby collector…",
    "phone": "+31612345678",
    "location": { "city": "Amsterdam", "country": "Netherlands", "countryCode": "NL" },
    "preferredCurrency": "EUR",
    "createdAt": "2025-10-13T19:00:00.000Z"
  }
}
```

**Errors:** `400` validation, `401` incorrect credentials, `429` rate limited.

### POST `/auth/logout`

Clears the session cookie. No authentication required.

```json
{ "message": "Logged out." }
```

### GET `/auth/me`

Requires authentication. Returns the current user in the same shape as login.

**Errors:** `401`.

---

## Listings

### Listing object

```json
{
  "id": "6b1701bd71fe74b49193d24f",
  "ownerId": "6b1701bd71fe74b49193d231",
  "owner": {
    "id": "6b1701bd71fe74b49193d231",
    "name": "Daan Bakker",
    "avatar": "https://randomuser.me/api/portraits/men/52.jpg",
    "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" }
  },
  "title": "Meta Quest 3 VR Headset",
  "description": "Full VR kit with…",
  "category": "Gaming",
  "dailyPrice": 29,
  "currency": "EUR",
  "images": ["https://images.unsplash.com/photo-…"],
  "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" },
  "condition": "Like new",
  "availability": { "from": "2026-11-23", "to": "2027-07-05" },
  "featured": true,
  "createdAt": "2026-11-30T10:00:00.000Z"
}
```

- Categories: `Skateboarding`, `Music`, `Photography`, `Camping & Outdoors`, `Sports`, `Gaming`, `Creative`
- Conditions: `New`, `Like new`, `Good`, `Fair`
- `owner` is included in list and detail responses; it may be omitted from create/update responses where only `ownerId` is known.

### GET `/listings`

Public. Search, filter, sort and paginate listings.

**Query parameters**

| Name        | Type    | Default  | Notes                                                              |
| ----------- | ------- | -------- | ------------------------------------------------------------------ |
| `q`         | string  | —        | Case-insensitive match on title or description, max 80 chars        |
| `category`  | string  | —        | Must be one of the categories above                                 |
| `country`   | string  | —        | ISO country code, e.g. `NL`                                         |
| `city`      | string  | —        | Case-insensitive partial match                                      |
| `minPrice`  | number  | —        | Minimum converted daily price                                       |
| `maxPrice`  | number  | —        | Maximum converted daily price                                       |
| `currency`  | string  | `EUR`    | Display currency for conversion, filtering and sorting              |
| `sort`      | string  | `newest` | `newest`, `price_asc`, `price_desc`                                 |
| `featured`  | boolean | —        | `featured=true` returns featured listings only                      |
| `page`      | integer | `1`      | 1-based page number                                                 |
| `limit`     | integer | `9`      | 1–24                                                                |

Unknown or invalid filter values are ignored rather than rejected.

**Example**

```
GET /api/listings?q=camera&category=Photography&country=NL&minPrice=10&maxPrice=80&sort=price_asc&currency=GBP&page=1&limit=9
```

**Response `200`**

```json
{
  "listings": [ /* listing objects */ ],
  "total": 4,
  "page": 1,
  "pages": 1,
  "limit": 9,
  "displayCurrency": "GBP"
}
```

`dailyPrice` in each returned listing is converted to `displayCurrency`; the original currency is not included in this list representation. Use `GET /listings/:id` when you need the stored amount and currency.

### GET `/listings/mine`

Requires authentication. Returns the current user's listings, newest first.

```json
{ "listings": [ /* listing objects */ ] }
```

No pagination is applied. `owner` is not populated in this response.

### GET `/listings/:id`

Public. Returns the item, the owner's aggregate stats and accepted future booked ranges.

**Response `200`**

```json
{
  "listing": { /* listing object, owner included */ },
  "ownerStats": {
    "rating": 4.7,
    "reviewCount": 6,
    "memberSince": "2026-05-31T18:58:05.781Z",
    "bio": "Cyclist and VR tinkerer…"
  },
  "bookedRanges": [
    { "startDate": "2026-12-08", "endDate": "2026-12-10" },
    { "startDate": "2027-01-15", "endDate": "2027-01-17" }
  ]
}
```

`bookedRanges` only includes **accepted** bookings whose end date is today or later.

**Errors:** `404` invalid id or missing listing.

### POST `/listings`

Requires authentication.

**Body**

```json
{
  "title": "Fujifilm X-T4 + 35mm lens",
  "description": "Mirrorless kit with two batteries, charger and a fast prime lens.",
  "category": "Photography",
  "dailyPrice": 32,
  "currency": "EUR",
  "images": ["/uploads/hs-1700000000000-abc123.jpg"],
  "location": { "city": "Amsterdam", "countryCode": "NL" },
  "condition": "Like new",
  "availability": { "from": "2027-01-01", "to": "2027-03-31" }
}
```

| Field              | Rules                                                              |
| ------------------ | ------------------------------------------------------------------ |
| `title`            | 4–100 characters                                                   |
| `description`      | 20–2000 characters                                                 |
| `category`         | Valid category                                                     |
| `dailyPrice`       | Number > 0, max 100000                                             |
| `currency`         | Supported currency code                                            |
| `images`           | 1–6 absolute `http(s)` URLs or `/uploads/...` paths                |
| `location.city`    | 2–60 characters                                                    |
| `location.countryCode` | Supported country code                                         |
| `condition`        | Valid condition                                                    |
| `availability.from`| `YYYY-MM-DD`                                                       |
| `availability.to`  | `YYYY-MM-DD`, today or later, not before `from`                    |

The server resolves the country name from the country code.

**Response `201`**

```json
{ "listing": { /* listing object */ } }
```

**Errors:** `400` validation, `401`, `409` invalid availability.

### PATCH `/listings/:id`

Requires authentication and ownership. Accepts any subset of the create-listing fields.

- Only `title`, `description`, `category`, `dailyPrice`, `currency`, `condition`, `images`, `location`, `availability` can be updated.
- `featured`, `ownerId` and `createdAt` cannot be set through the API.
- If `availability` changes, accepted rentals must fit inside the new window; otherwise `409`.
- An empty patch returns `400`.

**Response `200`**

```json
{ "listing": { /* updated listing object */ } }
```

**Errors:** `400`, `401`, `403` not the owner, `404`, `409`.

### DELETE `/listings/:id`

Requires authentication and ownership. Deletion is blocked while the listing has `pending` or `accepted` bookings.

**Response `200`**

```json
{ "message": "Listing deleted." }
```

**Errors:** `401`, `403`, `404`, `409` active or pending rentals.

---

## Bookings

### Booking object

```json
{
  "id": "6b1705b95ad784925cd39a49",
  "status": "pending",
  "startDate": "2027-01-15",
  "endDate": "2027-01-17",
  "days": 3,
  "totalPrice": 87,
  "currency": "EUR",
  "createdAt": "2026-12-07T18:00:00.000Z",
  "hasReview": false,
  "listing": {
    "id": "6b1701bd71fe74b49193d24f",
    "title": "Meta Quest 3 VR Headset",
    "image": "https://images.unsplash.com/photo-…",
    "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" },
    "dailyPrice": 29,
    "currency": "EUR"
  },
  "renter": {
    "id": "6b1701bd71fe74b49193d22f",
    "name": "Maya de Vries",
    "avatar": "https://randomuser.me/api/portraits/women/44.jpg",
    "location": { "city": "Amsterdam", "country": "Netherlands", "countryCode": "NL" }
  },
  "owner": {
    "id": "6b1701bd71fe74b49193d231",
    "name": "Daan Bakker",
    "avatar": "https://randomuser.me/api/portraits/men/52.jpg",
    "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" }
  }
}
```

`totalPrice` is fixed at request time using the listing's currency and inclusive day count. `hasReview` is `true` once the renter has reviewed the completed rental.

### Status lifecycle

```
pending ──accept──▶ accepted ──complete──▶ completed
   │                  │
   ├──reject──▶ rejected
   └──cancel──▶ cancelled ◀──cancel── accepted
```

### GET `/bookings/mine`

Requires authentication.

**Query parameters**

| Name     | Values                                                       | Default  |
| -------- | ------------------------------------------------------------ | -------- |
| `role`   | `renter` (requests you sent) or `owner` (requests you received) | `renter` |
| `status` | Comma-separated statuses, e.g. `pending,accepted`             | all      |

**Response `200`**

```json
{ "bookings": [ /* booking objects, newest first */ ] }
```

### POST `/bookings`

Requires authentication.

**Body**

```json
{
  "listingId": "6b1701bd71fe74b49193d24f",
  "startDate": "2027-01-15",
  "endDate": "2027-01-17"
}
```

Rules:

- The listing must exist.
- You cannot rent your own listing.
- Dates must be valid and the start date cannot be in the past.
- The range must fit inside the owner's availability window.
- It must not overlap an **accepted** booking.
- You cannot have another **pending** request for overlapping dates on the same listing.

**Response `201`**

```json
{ "booking": { /* booking object with status "pending" */ } }
```

**Errors:** `400` invalid dates/own listing, `401`, `404` listing, `409` overlap, outside availability, duplicate pending request.

### PATCH `/bookings/:id/accept`

Owner only. Accepts a pending request.

- The request must still be `pending`.
- No other accepted booking on the listing may overlap it.
- Overlapping **pending** requests are automatically set to `rejected` in the same operation.

**Response `200`**

```json
{ "booking": { /* status "accepted" */ } }
```

**Errors:** `401`, `403` not the owner, `404`, `409` wrong status or conflicting accepted booking.

### PATCH `/bookings/:id/reject`

Owner only. Rejects a pending request.

**Response `200`** — booking with status `rejected`.

**Errors:** `401`, `403`, `404`, `409` request is not pending.

### PATCH `/bookings/:id/cancel`

Renter or owner. Cancels a `pending` or `accepted` rental.

**Response `200`** — booking with status `cancelled`.

**Errors:** `401`, `403` unrelated user, `404`, `409` rental is already rejected, cancelled or completed.

### PATCH `/bookings/:id/complete`

Owner only. Marks an `accepted` rental as completed.

**Response `200`** — booking with status `completed`.

**Errors:** `401`, `403`, `404`, `409` rental is not accepted.

---

## Reviews

### Review object

```json
{
  "id": "6b1705c95ad784925cd39a60",
  "rating": 5,
  "comment": "Great handover and the gear was exactly as described.",
  "createdAt": "2026-11-22T09:00:00.000Z",
  "author": {
    "id": "6b1701bd71fe74b49193d22f",
    "name": "Maya de Vries",
    "avatar": "https://randomuser.me/api/portraits/women/44.jpg",
    "location": { "city": "Amsterdam", "country": "Netherlands", "countryCode": "NL" }
  }
}
```

### POST `/reviews`

Requires authentication. Only the renter of a **completed** booking can review it, once.

**Body**

```json
{
  "bookingId": "6b1705b95ad784925cd39a49",
  "rating": 5,
  "comment": "Great handover and the gear was exactly as described."
}
```

| Field       | Rules                 |
| ----------- | --------------------- |
| `bookingId` | Existing booking id   |
| `rating`    | Integer 1–5           |
| `comment`   | 4–600 characters      |

The review targets the booking's owner (`targetUserId`) and is unique per booking.

**Response `201`**

```json
{ "review": { /* review object */ } }
```

**Errors:** `400` rental not completed, `401`, `403` not the renter, `404` booking, `409` already reviewed.

---

## Users

### PATCH `/users/me`

Requires authentication. Updates the current user's profile.

**Body** (all fields optional)

```json
{
  "name": "Maya de Vries",
  "bio": "Product designer and weekend photographer.",
  "avatar": "/uploads/hs-1700000000000-abc123.png",
  "phone": "+31 6 12345678",
  "preferredCurrency": "GBP",
  "location": { "city": "Amsterdam", "countryCode": "NL" }
}
```

- `name`: 2–60 characters.
- `bio`: max 500 characters.
- `avatar`: empty, an `/uploads/...` path, or an absolute `http(s)` URL.
- `phone`: max 30 characters; empty string clears it. Normalised before storage.
- `preferredCurrency`: supported currency code.
- `location`: city and country code; the country name is resolved server-side.
- Email and password cannot be changed through this endpoint.

**Response `200`**

```json
{ "user": { /* self object, same shape as login */ } }
```

**Errors:** `400` validation, `401`.

### GET `/users/:id`

Public. Returns a member profile, their listings and recent reviews.

**Response `200`**

```json
{
  "user": {
    "id": "6b1701bd71fe74b49193d231",
    "name": "Daan Bakker",
    "avatar": "https://randomuser.me/api/portraits/men/52.jpg",
    "bio": "Cyclist and VR tinkerer…",
    "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" },
    "createdAt": "2026-05-31T18:58:05.781Z",
    "rating": 4.8,
    "reviewCount": 6,
    "listingCount": 2,
    "completedRentals": 4
  },
  "listings": [ /* listing objects */ ],
  "reviews": [ /* up to 24 review objects, newest first */ ]
}
```

**Errors:** `404` invalid id or missing user.

---

## Uploads

### POST `/uploads`

Requires authentication. Accepts `multipart/form-data` with up to **6** images in the `images` field.

```bash
curl -X POST http://localhost:5000/api/uploads \
  -b cookies.txt \
  -F "images=@photo-1.jpg" \
  -F "images=@photo-2.jpg"
```

- Accepted types: JPEG, PNG and WebP, up to 5 MB per file.
- Files are stored in `server/uploads` (configurable with `UPLOAD_DIR`).
- Returned URLs are relative paths that can be saved directly on a listing or avatar.

**Response `201`**

```json
{
  "urls": [
    "/uploads/hs-1700000000000-abc123.jpg",
    "/uploads/hs-1700000000001-def456.jpg"
  ]
}
```

**Errors:** `400` no files or invalid file type/size, `401`.

---

## Health

### GET `/health`

Public, unauthenticated.

**Response `200`**

```json
{
  "status": "ok",
  "service": "hobbyshare-api",
  "time": "2026-12-07T19:30:00.000Z"
}
```

---

## Error reference

| Status | Message examples                                                                 |
| ------ | -------------------------------------------------------------------------------- |
| `400`  | `Enter a daily price.` / `You cannot rent your own listing.`                      |
| `401`  | `Please log in to continue.` / `Email or password is incorrect.`                  |
| `403`  | `Only the owner can respond to this request.`                                     |
| `404`  | `This listing could not be found.` / `API route not found.`                       |
| `409`  | `This item is already booked for those dates. Try another window.`                |
| `409`  | `Another rental is already accepted for overlapping dates. Decline this request instead.` |
| `409`  | `This item has pending or active rentals. Resolve those requests before deleting it.` |
| `429`  | `Too many attempts. Please try again in a few minutes.`                           |

Validation errors include a field path:

```json
{
  "message": "The daily price must be greater than zero.",
  "errors": [
    { "path": "dailyPrice", "message": "The daily price must be greater than zero." },
    { "path": "images", "message": "Add at least one photo." }
  ]
}
```

---

## Smoke test

With the API running and demo data seeded:

```bash
npm run smoke
```

The script performs read-only checks against health, listings, listing detail, authentication, current user, my listings, renter/owner bookings, filtered queries and 404 handling. It logs in as `demo@hobbyshare.eu` and logs out at the end.

Environment overrides:

```bash
SMOKE_BASE_URL=http://localhost:5000/api
SMOKE_EMAIL=demo@hobbyshare.eu
SMOKE_PASSWORD=password123
```

Example with PowerShell:

```powershell
$env:SMOKE_BASE_URL = "https://api.example.com/api"
npm run smoke
```

---

## cURL cookbook

```bash
# Login and save the session cookie
curl -i -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@hobbyshare.eu","password":"password123"}' \
  http://localhost:5000/api/auth/login

# Current user
curl -b cookies.txt http://localhost:5000/api/auth/me

# Search listings in GBP
curl "http://localhost:5000/api/listings?q=camera&category=Photography&currency=GBP&sort=price_asc"

# Listing detail
curl http://localhost:5000/api/listings/6b1701bd71fe74b49193d24f

# Create a request
curl -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"listingId":"6b1701bd71fe74b49193d24f","startDate":"2027-01-15","endDate":"2027-01-17"}' \
  http://localhost:5000/api/bookings

# Owner accepts
curl -b cookies.txt -X PATCH http://localhost:5000/api/bookings/<booking-id>/accept

# Mark completed
curl -b cookies.txt -X PATCH http://localhost:5000/api/bookings/<booking-id>/complete

# Review the completed rental
curl -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"bookingId":"<booking-id>","rating":5,"comment":"Exactly as described."}' \
  http://localhost:5000/api/reviews
```

Use separate cookie jars when testing owner and renter actions simultaneously.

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
4. [Categories](#categories)
5. [Favorites](#favorites)
6. [Bookings](#bookings)
7. [Messages](#messages)
8. [Reviews](#reviews)
9. [Notifications](#notifications)
10. [Push notifications](#push-notifications)
11. [Reports](#reports)
12. [Admin](#admin)
13. [Users](#users)
14. [Uploads](#uploads)
15. [Health](#health)
16. [Error reference](#error-reference)
17. [Smoke test](#smoke-test)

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
- `PATCH /listings/:id/status`, `PUT /listings/:id/blocked-dates`
- all `/bookings` routes, including `/bookings/:id/messages`
- all `/favorites`, `/notifications` and `/reports` routes
- `POST /reviews`
- `PATCH /users/me`
- `POST /uploads`

Missing or invalid sessions return `401`. `GET /listings` and `GET /listings/:id` are public but accept the session cookie so they can include `isFavorite` per user.

### Abuse protection

- Login and register are rate limited per IP.
- State-changing API requests are limited to 60 per minute per IP.
- State-changing requests must come from the configured `CLIENT_ORIGIN` (or have no `Origin` header, as with `curl`). Cross-site `POST`, `PATCH`, `PUT` and `DELETE` requests are rejected with `403`.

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
    "emailVerified": false,
    "emailVerifiedAt": null,
    "createdAt": "2026-12-07T19:00:00.000Z"
  },
  "verificationSent": true
}
```

A verification email is sent from the same request. Registration is **non-blocking**: the account and session work immediately, and verification only unlocks the verified-email badge.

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
    "emailVerified": true,
    "emailVerifiedAt": "2026-12-07T19:02:11.000Z",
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

### POST `/auth/verify-email`

Consume an email-verification token. Public.

```json
{ "token": "3f1c…" }
```

**Response `200`**

```json
{ "message": "Email verified. Welcome aboard.", "user": null }
```

If a valid session cookie is present, the updated user is returned instead of `null`.
Tokens are random 32-byte values, stored only as SHA-256 hashes, single-use and valid for 24 hours.

**Errors:** `400` invalid or expired token, `429` rate limited.

### POST `/auth/resend-verification`

Requires authentication. Sends a fresh verification link to the current user's address if it is not verified yet. Always returns `200` so it cannot be used to probe accounts.

```json
{ "message": "If your email still needs verification, a new link is on its way." }
```

### POST `/auth/forgot-password`

Public. Request a password-reset link.

```json
{ "email": "maya@example.com" }
```

**Response `200`** — identical whether or not the address exists:

```json
{ "message": "If an account exists for that email, a reset link is on its way." }
```

Reset tokens are single-use, stored hashed and valid for one hour.

**Errors:** `400` validation, `429` rate limited.

### POST `/auth/reset-password`

Public. Set a new password with a reset token. The token cannot be reused, and `sessionValidAfter` is updated so every previously issued session cookie stops working.

```json
{ "token": "9ab2…", "password": "newpassword456" }
```

**Response `200`**

```json
{ "message": "Password updated. You can log in with your new password." }
```

**Errors:** `400` invalid, expired or reused token; `429` rate limited.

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
    "emailVerified": true,
    "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" }
  },
  "title": "Meta Quest 3 VR Headset",
  "description": "Full VR kit with…",
  "category": "Gaming",
  "dailyPrice": 29,
  "currency": "EUR",
  "images": ["https://images.unsplash.com/photo-…"],
  "location": {
    "city": "Utrecht",
    "country": "Netherlands",
    "countryCode": "NL",
    "coordinates": { "lat": 52.0907, "lng": 5.1214 }
  },
  "condition": "Like new",
  "availability": { "from": "2026-11-23", "to": "2027-07-05" },
  "blockedRanges": [
    { "startDate": "2026-12-24", "endDate": "2026-12-26", "note": "Holiday" }
  ],
  "status": "active",
  "hidden": false,
  "views": 19,
  "favoriteCount": 3,
  "isFavorite": false,
  "featured": true,
  "createdAt": "2026-11-30T10:00:00.000Z"
}
```

- Categories: `Skateboarding`, `Music`, `Photography`, `Camping & Outdoors`, `Sports`, `Gaming`, `Creative`
- Conditions: `New`, `Like new`, `Good`, `Fair`
- `status`: `active` or `paused`. Paused listings stay visible to their owner in `/listings/mine` but are excluded from public search and favorites.
- `hidden`: set by admin moderation. Hidden listings are excluded from public search.
- `views`: incremented when a non-owner opens the item detail page.
- `favoriteCount`: number of members who saved the listing.
- `isFavorite`: `true` when the authenticated caller has saved the listing.
- `blockedRanges`: owner-defined blackout dates. The range `note` is only returned to the owner (and admins); public responses omit it.
- `owner` is included in list and detail responses; it may be omitted from create/update responses where only `ownerId` is known.

### GET `/listings`

Public. Search, filter, sort and paginate listings.

**Query parameters**

| Name        | Type    | Default  | Notes                                                              |
| ----------- | ------- | -------- | ------------------------------------------------------------------ |
| `q`         | string  | —        | Case-insensitive match on title or description, max 80 chars        |
| `category`  | string  | —        | Built-in category or an approved member request (see Categories)    |
| `country`   | string  | —        | ISO country code, e.g. `NL`                                         |
| `city`      | string  | —        | Case-insensitive partial match                                      |
| `minPrice`  | number  | —        | Minimum converted daily price                                       |
| `maxPrice`  | number  | —        | Maximum converted daily price                                       |
| `currency`  | string  | `EUR`    | Display currency for conversion, filtering and sorting              |
| `sort`      | string  | `newest` | `newest`, `price_asc`, `price_desc`, `popular`                      |
| `featured`  | boolean | —        | `featured=true` returns featured listings only                      |
| `from`      | date    | —        | `YYYY-MM-DD` start of the requested rental window                    |
| `to`        | date    | —        | `YYYY-MM-DD` end of the requested window (inclusive)                 |
| `page`      | integer | `1`      | 1-based page number                                                 |
| `limit`     | integer | `9`      | 1–24, or 1–200 when `map=true`                                       |
| `map`       | boolean | —        | `map=true` is intended for map search; pair it with `limit=200` to load every marker in one request |

Unknown or invalid filter values are ignored rather than rejected. The exception is `from`/`to`: an invalid or reversed date range returns `400`. When both are supplied, only listings whose availability window covers the whole range, that have no accepted booking overlap and no owner-blocked date overlap are returned. Supplying only one of the two treats it as a single-day search.

**Example**

```
GET /api/listings?q=camera&category=Photography&country=NL&minPrice=10&maxPrice=80&sort=price_asc&currency=GBP&page=1&limit=9
GET /api/listings?from=2026-12-22&to=2026-12-24&city=Berlin
```

**Response `200`**

```json
{
  "listings": [ /* listing objects */ ],
  "total": 4,
  "page": 1,
  "pages": 1,
  "limit": 9,
  "displayCurrency": "GBP",
  "dates": { "from": "2026-12-22", "to": "2026-12-24" }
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
| `category`         | Built-in category or an approved member request                    |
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

### PATCH `/listings/:id/status`

Requires authentication and ownership. Pauses or reactivates a listing.

**Body**

```json
{ "status": "paused" }
```

`status` must be `active` or `paused`. Paused listings are removed from public search, saved gear and booking requests, but stay in `/listings/mine`.

**Response `200`**

```json
{ "listing": { /* updated listing object */ } }
```

**Errors:** `400`, `401`, `403` not the owner, `404`.

### PUT `/listings/:id/blocked-dates`

Requires authentication and ownership. Replaces the listing's blackout dates.

**Body**

```json
{
  "ranges": [
    { "startDate": "2026-12-24", "endDate": "2026-12-26", "note": "Holiday" },
    { "startDate": "2027-02-10", "endDate": "2027-02-12", "note": "" }
  ]
}
```

- Up to 60 ranges; each starts and ends on the same day or later.
- Ranges may not overlap each other.
- A range may not overlap an **accepted** booking; cancel or complete it first (`409`).
- Overlapping **pending** requests are automatically rejected and their renters are notified.
- The range `note` is private to the owner.

**Response `200`**

```json
{
  "listing": { /* updated listing object */ },
  "rejectedRequests": 1
}
```

**Errors:** `400`, `401`, `403`, `404`, `409` accepted rental overlap.

---

## Categories

The 14 built-in categories ship with the app. Members can request additional categories, which become available to every listing as soon as an admin approves them. `GET /categories` is the public source of truth for pickers and filters.

Built-in values: `Skateboarding`, `Music`, `Photography`, `Camping & Outdoors`, `Sports`, `Gaming`, `Creative`, `Cycling`, `Water Sports`, `Snow Sports`, `Fitness`, `Tools & DIY`, `Party & Events`, `Kids & Family`.

### GET `/categories`

Public. Returns built-in categories followed by approved member requests, without duplicates.

```json
{
  "categories": ["Skateboarding", "Music", "…", "Pottery & Ceramics"]
}
```

### POST `/categories/requests`

Requires authentication. Requests a new category. The request starts as `pending` and is reviewed in the admin console.

**Body**

```json
{
  "name": "Pottery & Ceramics",
  "note": "Kilns, wheels and clay tools for weekend workshops."
}
```

| Field  | Rules                          |
| ------ | ------------------------------ |
| `name` | 2–40 characters, unique        |
| `note` | Optional, max 300 characters   |

**Response `201`**

```json
{
  "request": {
    "id": "6b1705e05ad784925cd39aab",
    "name": "Pottery & Ceramics",
    "note": "Kilns, wheels and clay tools for weekend workshops.",
    "status": "pending",
    "requester": { "id": "…" },
    "reviewer": null,
    "resolutionNote": "",
    "reviewedAt": null,
    "createdAt": "2026-12-09T10:00:00.000Z"
  }
}
```

**Errors:** `400` validation, `401`, `409` the category already exists or is already awaiting review.

### GET `/categories/requests/mine`

Requires authentication. Returns up to 30 of the current member's requests, newest first.

```json
{ "requests": [ /* category request objects */ ] }
```

**Errors:** `401`.

---

## Favorites

Saved gear is private to each member and stored as a separate `Favorite` document, so a listing's save count is always accurate.

### GET `/favorites`

Requires authentication. Returns the member's saved listings, newest save first. Paused and hidden listings are omitted.

```json
{ "listings": [ /* listing objects with isFavorite: true */ ] }
```

### POST `/favorites/:id`

Requires authentication. Toggles the listing on or off the member's saved list.

```json
{ "favorited": true, "favoriteCount": 4 }
```

`favorited` reflects the new state. Missing or hidden listings return `404` unless the caller owns the listing or is an admin.

### DELETE `/favorites/:id`

Requires authentication. Removes the listing from the saved list. Idempotent.

```json
{ "favorited": false }
```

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
  "handover": {
    "owner": { "cleaned": "2026-12-07T18:02:00.000Z" },
    "renter": { "inspected": "2026-12-07T18:05:00.000Z" },
    "updatedAt": "2026-12-07T18:05:00.000Z"
  },
  "pickupReminderSentAt": null,
  "returnReminderSentAt": null,
  "messageCount": 3,
  "unreadMessages": 1,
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

`totalPrice` is fixed at request time using the listing's currency and inclusive day count. `hasReview` is `true` once the calling user has reviewed the completed rental, for either side. `messageCount` and `unreadMessages` are computed for the calling participant. `handover` stores the timestamp of each ticked checklist item per role; `pickupReminderSentAt` and `returnReminderSentAt` are set when the scheduler sends the one-time reminder for that booking.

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

### PATCH `/bookings/:id/handover`

Renter or owner of an `accepted` or `completed` rental. Ticks or unticks one item on the caller's own handover checklist. The role is derived from the authenticated user, so a renter cannot change an owner item.

**Body**

```json
{ "item": "cleaned", "done": true }
```

| Field  | Rules                                                        |
| ------ | ------------------------------------------------------------ |
| `item` | A key from the caller's checklist (`owner` or `renter` set)   |
| `done` | Boolean; `true` stores a timestamp, `false` deletes the entry |

Owner keys: `cleaned`, `accessories`, `condition`, `instructions`.
Renter keys: `inspected`, `accessories`, `return`.

**Response `200`** — the full booking object.

**Errors:** `400` unknown item, `401`, `403` not a participant, `404`, `409` rental is not accepted or completed.

---

## Messages

Every booking has one private thread between the renter and the owner. Messaging is available while the request is `pending`, `accepted` or `completed`; rejected and cancelled rentals are closed.

### Message object

```json
{
  "id": "6b1705d15ad784925cd39a75",
  "body": "Hi! Would 10:00 on the 15th work for pickup?",
  "createdAt": "2026-12-07T18:12:00.000Z",
  "readAt": "2026-12-07T18:20:00.000Z",
  "sender": {
    "id": "6b1701bd71fe74b49193d22f",
    "name": "Maya de Vries",
    "avatar": "https://randomuser.me/api/portraits/women/44.jpg",
    "location": { "city": "Amsterdam", "country": "Netherlands", "countryCode": "NL" }
  }
}
```

### GET `/bookings/:id/messages`

Requires authentication and booking participation. Marks the other participant's messages as read. Returns up to 300 messages, oldest first.

```json
{ "messages": [ /* message objects */ ], "bookingId": "6b1705b95ad784925cd39a49" }
```

**Errors:** `401`, `403` not a participant, `404` booking.

### POST `/bookings/:id/messages`

Requires authentication and booking participation. Sends a message and notifies the other participant in-app.

**Body**

```json
{ "body": "Hi! Would 10:00 on the 15th work for pickup?" }
```

`body` is 1–2000 characters.

**Response `201`**

```json
{ "message": { /* message object */ } }
```

**Errors:** `400` validation, `401`, `403`, `404`, `409` rental is rejected or cancelled.

---

## Reviews

### Review object

```json
{
  "id": "6b1705c95ad784925cd39a60",
  "rating": 5,
  "comment": "Great handover and the gear was exactly as described.",
  "authorRole": "renter",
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

Requires authentication. Both sides of a **completed** booking can review each other exactly once: the renter reviews the owner, and the owner reviews the renter.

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

The review targets the other participant (`targetUserId`) and stores `authorRole` as `renter` when the renter reviews the owner, or `owner` when the owner reviews the renter. There is a unique compound index on `{ bookingId, authorId }`, so each side can submit one review per rental.

**Response `201`**

```json
{ "review": { /* review object with authorRole */ } }
```

**Errors:** `400` rental not completed, `401`, `403` not a participant, `404` booking, `409` you already reviewed this rental.

---

## Notifications

Notifications are created for booking events, new messages, new reviews, listing moderation, content reports and new accounts. Each notification is also mirrored as a transactional email unless the member has disabled `emailNotifications` in their profile, and as a browser push when the member has a live subscription and the server has VAPID keys configured.

Email is best-effort: delivery happens asynchronously and a provider failure never fails the request that triggered it. Delivery is controlled server-side by `EMAIL_TRANSPORT`:

| Value     | Behaviour                                                                      |
| --------- | ------------------------------------------------------------------------------ |
| `console` | Default. Logs the message locally and records it in the admin outbox. No key.   |
| `gmail`   | Sends through the Gmail API as `EMAIL_FROM`; requires `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `GMAIL_REFRESH_TOKEN` (created by `npm run gmail-auth`). |
| `mailjet` | Delivers through the Mailjet HTTPS API; requires `MAILJET_API_KEY`, `MAILJET_API_SECRET` and a verified `EMAIL_FROM` sender/domain. |
| `brevo`   | Delivers through the Brevo HTTPS API; requires `BREVO_API_KEY` and a verified `EMAIL_FROM` sender. |
| `resend`  | Delivers through the Resend HTTPS API; requires `RESEND_API_KEY` and `EMAIL_FROM`.|
| `off`     | Sends nothing and records the message with status `skipped`.                    |

SMTP transports are intentionally omitted: free Render web services cannot reach ports 25, 465 or 587. The Gmail API is HTTP-based and works there; it sends from the authenticated Gmail account, so `EMAIL_FROM` must match it (or a configured alias).

Every attempt is stored as an `EmailMessage` for the admin outbox. Messages use the status `sent`, `failed` or `skipped`.

### Notification object

```json
{
  "id": "6b1705e05ad784925cd39a88",
  "type": "booking",
  "title": "New rental request",
  "body": "Someone wants to rent “Fender Stratocaster Electric Guitar”. Review the dates and respond.",
  "link": "/dashboard?tab=incoming",
  "read": false,
  "readAt": null,
  "createdAt": "2026-12-07T18:30:00.000Z"
}
```

Types: `booking`, `message`, `review`, `listing`, `system`.

### GET `/notifications`

Requires authentication.

| Name    | Type    | Default | Notes        |
| ------- | ------- | ------- | ------------ |
| `limit` | integer | `20`    | 1–50         |

```json
{
  "notifications": [ /* newest first */ ],
  "unreadCount": 3
}
```

### PATCH `/notifications/:id/read`

Requires authentication. Marks one notification as read.

```json
{ "notification": { /* updated notification */ }, "unreadCount": 2 }
```

**Errors:** `401`, `404` not found or not yours.

### POST `/notifications/read-all`

Requires authentication. Marks every unread notification as read.

```json
{ "unreadCount": 0 }
```

### DELETE `/notifications/read`

Requires authentication. Permanently deletes the member's read notifications.

```json
{ "message": "Read notifications cleared." }
```

---

## Push notifications

Optional free browser push. It is enabled only when both `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` are set on the server; without them the public key endpoint reports `enabled: false` and the app silently keeps in-app and email notifications.

Generate a key pair once with `npx web-push generate-vapid-keys --json`. Keep the private key secret. Changing the pair invalidates every existing device subscription.

Delivery is best-effort: a failed or expired subscription is removed automatically and never fails the request that triggered the notification.

### GET `/push/public-key`

Public. Returns the application server key used by the browser to create a subscription.

```json
{ "enabled": true, "publicKey": "BLqc6-…" }
```

### GET `/push/status`

Requires authentication. Reports whether push is configured and how many devices the member has subscribed.

```json
{ "enabled": true, "devices": 2 }
```

### POST `/push/subscribe`

Requires authentication. Stores or refreshes a browser `PushSubscription`.

```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/…",
  "keys": { "p256dh": "BN…", "auth": "k…" }
}
```

**Response `201`**

```json
{ "subscribed": true, "id": "6b1705f15ad784925cd39a99" }
```

**Errors:** `400` invalid subscription, `401`, `503` push not configured.

### POST `/push/unsubscribe`

Requires authentication. Removes the calling member's subscription for one endpoint.

```json
{ "endpoint": "https://fcm.googleapis.com/fcm/send/…" }
```

**Response `200`**

```json
{ "subscribed": false, "removed": 1 }
```

### POST `/push/test`

Requires authentication. Sends a test notification to every device the member has subscribed.

```json
{ "sent": 1 }
```

**Errors:** `401`, `409` no device accepted the notification, `503` push not configured.

---

## Reports

Members can report listings, profiles and reviews. Reports are visible only to trust & safety admins.

### POST `/reports`

Requires authentication. Creates an open report and notifies all admins.

**Body**

```json
{
  "targetType": "listing",
  "targetId": "6b1701bd71fe74b49193d24f",
  "reason": "Inaccurate listing",
  "details": "The photos appear to show a newer model than the description mentions."
}
```

| Field        | Rules                                                                 |
| ------------ | --------------------------------------------------------------------- |
| `targetType` | `listing`, `user` or `review`                                         |
| `targetId`   | Existing target id                                                    |
| `reason`     | One of the predefined reasons                                          |
| `details`    | Optional, max 600 characters                                          |

Reasons: `Prohibited or unsafe item`, `Scam or fraud`, `Inaccurate listing`, `Offensive content`, `Harassment`, `Spam`, `Something else`.

Members cannot report their own listing or profile, and cannot open a second report for the same target while one is still open.

**Response `201`**

```json
{ "report": { "id": "6b1705e05ad784925cd39a90", "status": "open" } }
```

**Errors:** `400` validation or own content, `401`, `404` target, `409` already reported.

### GET `/reports/mine`

Requires authentication. Returns the caller's 30 most recent reports.

```json
{
  "reports": [
    {
      "id": "6b1705e05ad784925cd39a90",
      "targetType": "listing",
      "reason": "Inaccurate listing",
      "status": "open",
      "createdAt": "2026-12-07T18:35:00.000Z"
    }
  ]
}
```

---

## Admin

All `/admin` routes require authentication, a staff role (`admin` or `owner`), and — for regular admins — the matching section permission. Non-staff receive `403`.

| Role | Meaning |
| --- | --- |
| `user` | Normal member |
| `admin` | Staff account with a subset of the sections below, granted by the owner |
| `owner` | Single account that manages admins. Always has every permission and cannot be demoted |

Permission keys: `stats`, `reports`, `members`, `categories`, `emails`. A missing key counts as allowed; set it to `false` to revoke.

| Route | Permission |
| --- | --- |
| `GET /admin/stats` | `stats` |
| `GET /admin/reports`, `PATCH /admin/reports/:id` | `reports` |
| `GET /admin/users` | `members` |
| `GET /admin/emails` | `emails` |
| `POST /admin/emails/test` | `emails` — sends one message to the signed-in staff account |
| `GET /admin/category-requests`, `PATCH /admin/category-requests/:id` | `categories` |
| `GET/POST/PATCH/DELETE /admin/admins` | owner only |

### GET `/admin/admins`

Owner only. Returns the owner plus every admin.

```json
{
  "admins": [
    {
      "id": "68b1…",
      "name": "Robin Meijer",
      "email": "robin@example.com",
      "role": "admin",
      "permissions": {
        "stats": true,
        "reports": true,
        "members": false,
        "categories": true,
        "emails": false
      },
      "grantedAt": "2026-12-10T10:00:00.000Z",
      "grantedBy": { "id": "68a0…", "name": "Najeh" }
    }
  ]
}
```

### POST `/admin/admins`

Owner only. Promotes an existing member (they must already have an account) and notifies them in-app and by email.

```json
{ "email": "robin@example.com", "permissions": { "reports": true } }
```

Omitted permission keys default to `true`. **Errors:** `400` already owner, `401`, `403` not the owner, `404` no member with that email.

### PATCH `/admin/admins/:id`

Owner only. Partial permission update; keys you omit keep their current value.

```json
{ "permissions": { "emails": false } }
```

**Errors:** `400` target is the owner or not an admin, `401`, `403`, `404`.

### DELETE `/admin/admins/:id`

Owner only. Demotes the admin back to `user` and notifies them. The owner account cannot be removed (`400`).

```json
{ "removed": true, "userId": "68b1…" }
```

### GET `/admin/stats`

```json
{
  "stats": {
    "users": 13,
    "listings": 28,
    "activeListings": 28,
    "bookings": 30,
    "activeBookings": 5,
    "openReports": 1,
    "reviews": 14,
    "newUsers": 2,
    "newBookings": 4,
    "topRevenue": { "_id": "EUR", "total": 3120 }
  }
}
```

`activeListings` excludes paused and hidden listings. `newUsers` and `newBookings` cover the last seven days. `topRevenue` is the highest completed-booking total grouped by currency, or `null`.

### GET `/admin/reports`

| Name     | Values                                      | Default |
| -------- | ------------------------------------------- | ------- |
| `status` | `open`, `resolved`, `dismissed`, `all`      | `open`  |
| `limit`  | 1–100                                       | `40`    |

```json
{
  "reports": [
    {
      "id": "6b1705e05ad784925cd39a90",
      "targetType": "listing",
      "targetId": "6b1701bd71fe74b49193d24f",
      "reason": "Inaccurate listing",
      "details": "…",
      "status": "open",
      "resolutionNote": "",
      "createdAt": "2026-12-07T18:35:00.000Z",
      "resolvedAt": null,
      "reporter": { "id": "…", "name": "Maya de Vries", "avatar": "…" },
      "target": {
        "label": "Meta Quest 3 VR Headset",
        "subtitle": "Owner: Daan Bakker · 19 views",
        "image": "https://images.unsplash.com/photo-…",
        "href": "/item/6b1701bd71fe74b49193d24f",
        "hidden": false,
        "status": "active"
      }
    }
  ]
}
```

`target` is a moderation snapshot. It is `{ "missing": true, "label": "Listing removed" }` when the target no longer exists.

### PATCH `/admin/reports/:id`

Resolves or dismisses a report and optionally applies a moderation action.

**Body**

```json
{
  "status": "resolved",
  "action": "hide_listing",
  "note": "Photos did not match the item."
}
```

| Field    | Rules                                                                       |
| -------- | --------------------------------------------------------------------------- |
| `status` | `open`, `resolved` or `dismissed`                                           |
| `action` | `none`, `hide_listing`, `restore_listing` or `remove_review`                |
| `note`   | Optional, max 400 characters                                                |

- `hide_listing` and `restore_listing` require a listing report; the owner is notified.
- `remove_review` requires a review report; the author is notified.
- `status: "open"` reopens a report and clears the resolution metadata.

**Response `200`**

```json
{ "report": { /* serialized report with target snapshot */ } }
```

**Errors:** `400` invalid action for target type, `401`, `403` not an admin, `404`.

### GET `/admin/users`

| Name | Type   | Notes                                 |
| ---- | ------ | ------------------------------------- |
| `q`  | string | Partial name or email, max 60 chars |

Returns up to 50 members, newest first, with listing counts.

```json
{
  "users": [
    {
      "id": "6b1701bd71fe74b49193d231",
      "name": "Daan Bakker",
      "email": "daan@hobbyshare.eu",
      "avatar": "…",
      "role": "user",
      "location": { "city": "Utrecht", "country": "Netherlands", "countryCode": "NL" },
      "listingCount": 2,
      "createdAt": "2026-05-31T18:58:05.781Z"
    }
  ]
}
```

### GET `/admin/emails`

Requires an admin session. Returns the transactional email outbox, newest first.

| Name    | Type    | Default | Notes |
| ------- | ------- | ------- | ----- |
| `limit` | integer | `50`    | 1–100 |

```json
{
  "emails": [
    {
      "id": "6b1705e05ad784925cd39a99",
      "to": "maya@example.com",
      "recipientName": "Maya de Vries",
      "subject": "New rental request — Fender Stratocaster Electric Guitar",
      "type": "booking",
      "status": "sent",
      "provider": "console",
      "error": "",
      "createdAt": "2026-12-07T18:30:00.000Z"
    }
  ]
}
```

`status` is `sent`, `failed` or `skipped`. `provider` is `console`, `gmail`, `mailjet`, `brevo`, `resend` or `off`. Failed deliveries include the provider error message; `providerId` carries the Gmail/Mailjet/Brevo message id when the provider returns one.

**Errors:** `401`, `403` not an admin.

### GET `/admin/category-requests`

Requires an admin session. Returns member category requests, newest first.

| Name    | Type    | Default   | Notes                                      |
| ------- | ------- | --------- | ------------------------------------------ |
| `status`| string  | `pending` | `pending`, `approved`, `rejected` or `all` |
| `limit` | integer | `50`      | 1–100                                      |

```json
{
  "requests": [
    {
      "id": "6b1705e05ad784925cd39aab",
      "name": "Pottery & Ceramics",
      "note": "Kilns, wheels and clay tools for weekend workshops.",
      "status": "pending",
      "requester": {
        "id": "6b1701bd71fe74b49193d231",
        "name": "Inês Ferreira",
        "email": "ines@hobbyshare.eu",
        "avatar": "…"
      },
      "reviewer": null,
      "resolutionNote": "",
      "reviewedAt": null,
      "createdAt": "2026-12-08T10:00:00.000Z"
    }
  ]
}
```

### PATCH `/admin/category-requests/:id`

Requires an admin session. Approves or rejects a pending request.

**Body**

```json
{ "status": "approved", "note": "Great fit for the Creative audience." }
```

- `status`: `approved` or `rejected`.
- `note`: optional, max 300 characters.
- Approving makes the category available in `GET /categories` and in listing create/update.
- The requester receives an in-app notification and email.
- Requests can only be reviewed once; repeat attempts return `409`.

**Response `200`**

```json
{ "request": { /* category request object */ } }
```

**Errors:** `400`, `401`, `403` not an admin, `404`, `409` already reviewed or the category already exists.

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
  "emailNotifications": true,
  "location": { "city": "Amsterdam", "countryCode": "NL" }
}
```

- `name`: 2–60 characters.
- `bio`: max 500 characters.
- `avatar`: empty, an `/uploads/...` path, or an absolute `http(s)` URL.
- `phone`: max 30 characters; empty string clears it. Normalised before storage.
- `preferredCurrency`: supported currency code.
- `emailNotifications`: boolean, defaults to `true`. When `false`, new notifications are still created in-app but no email is sent.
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
| `403`  | `Only the owner can respond to this request.` / `Admins only.`                    |
| `403`  | `This request did not come from an allowed origin.`                               |
| `404`  | `This listing could not be found.` / `API route not found.`                       |
| `409`  | `This item is already booked for those dates. Try another window.`                |
| `409`  | `Another rental is already accepted for overlapping dates. Decline this request instead.` |
| `409`  | `This item has pending or active rentals. Resolve those requests before deleting it.` |
| `409`  | `Those dates overlap an accepted rental. Cancel or complete it before blocking the dates.` |
| `409`  | `You already have an open report about this. Our team is reviewing it.`           |
| `429`  | `Too many attempts. Please try again in a few minutes.`                           |
| `429`  | `Too many changes at once. Please slow down and try again.`                       |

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

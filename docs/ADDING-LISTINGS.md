# Adding real listings

HobbyShare is only useful when the listings are real. This folder is the intake point for a batch of listings: real photos of the actual item, an honest description, and the owner's complete profile.

Do not use stock photos, someone else's listing copy, or an item you cannot hand over. A smaller catalogue of real gear is better than a large catalogue of maybes.

## Option B: representative photos, clearly labelled

The current live catalogue was filled with `content/listings.json`, built by `scripts/build-representative-pack.mjs` from free-license Unsplash photos. That is a deliberate, time-limited compromise:

- the photos show the *type* of gear, not the exact unit;
- every description ends with “The photos show this type of gear, not the exact unit: message me for current photos of the item you will receive before booking”;
- the listings avoid invented specs (no serial numbers, no “mint condition”, no made-up model years), so the copy stays true even before the photos are replaced.

Rebuild the same pack with a different city:

```powershell
$env:PACK_CITY = "Porto"; $env:PACK_COUNTRY = "PT"
node scripts/build-representative-pack.mjs
```

Replace the photos with your own as soon as you have them. The Terms ask members to keep photos accurate, so the labelled stock set is a stopgap, not a resting state. Swap the image paths in `content/listings.json`, then run the importer with `--update`.

## 1. Prepare the account

Sign in to the account that will own the listings. Complete the profile first:

- a real name or the name you want renters to see;
- a bio that says what you own and how you hand it over;
- city and country;
- a phone number if you want renters to be able to call;
- a preferred currency.

The import script can update the profile from the `profile` block in the JSON file.

## 2. Prepare photos

Put the photos in `content/photos/` (ignored by git so they are not committed) and use relative paths in the JSON:

```json
"images": ["photos/camera-front.jpg", "photos/camera-back.jpg"]
```

Photo rules:

- photograph the actual item, in daylight, on a tidy background;
- include the front, the back or underside, and everything that is included;
- show existing marks honestly instead of hiding them;
- use 2–4 photos per listing, up to 6;
- compress to roughly 1600 px on the long edge so uploads stay fast.

The first photo is the card image, so make it the clearest one.

## 3. Fill in the listings

Copy `content/listings.example.json` to `content/listings.json` and replace the examples. Each listing needs:

| Field         | Notes                                                              |
| ------------- | ------------------------------------------------------------------ |
| `title`       | Exact model and the important accessory, e.g. “with 18–55mm lens”   |
| `description` | What it is, what is included, condition, pick-up and return notes  |
| `category`    | One of the built-in categories                                     |
| `dailyPrice`  | A number greater than zero                                         |
| `currency`    | `EUR`, `GBP`, `CHF`, `SEK`, `NOK`, `DKK`, `PLN`, `CZK`, `HUF` or `RON` |
| `condition`   | `New`, `Like new`, `Good` or `Fair`                                |
| `location`    | `{ "city": "…", "countryCode": "NL" }`                             |
| `images`      | Relative paths under `content/`, or existing `https://` URLs       |

A good description answers, in plain language:

- what the item is and which model;
- what is in the box;
- the real condition, including marks and quirks;
- what the renter should bring;
- where and how pick-up and return work;
- anything the renter must not do.

The script warns about descriptions under 120 characters and blocks obvious placeholders such as `TODO` or `sdfsdf`.

## 4. Check the destination

Live photos need Cloudinary. Without `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`, Render stores uploads on a disk that disappears on the next restart. The importer refuses to continue when the API reports local storage, unless you pass `--allow-ephemeral`.

```powershell
# Local development
$env:HOBBYSHARE_EMAIL = "you@example.com"
$env:HOBBYSHARE_PASSWORD = "…"
npm run import:listings -- --base http://localhost:5000 --file content/listings.json --dry-run
```

If the API is remote, use its public origin:

```powershell
npm run import:listings -- --base https://hobbyshare.onrender.com --file content/listings.json --dry-run
```

`--dry-run` checks the JSON, the photo files and the required fields without changing anything. It still does not log in.

## 5. Import

```powershell
npm run import:listings -- --base https://hobbyshare.onrender.com --file content/listings.json
```

- Existing titles are skipped by default. `--update` updates them instead.
- The script pauses between listings, keeping under the write rate limit.
- For a single-photo item, use `--allow-one-photo`.
- If a listing fails, fix that entry and run again; the rest are not rolled back.

Reusing a signed-in browser session is possible but avoid pasting a password into shell history:

```powershell
$env:HOBBYSHARE_COOKIE = "hs_token=…"
```

## 6. Verify

1. Open `/explore` and check that each card uses the right photo.
2. Open a listing and read it as a renter would. Fix anything that sounds like marketing rather than a description.
3. Check the map: a city that cannot be geocoded leaves the item off the map.
4. Ask a friend to send a test booking request, accept it, and walk through the handover checklist and calendar export.
5. Complete the rental together and leave real reviews. Do not review your own listing from a second account you control.

## 7. A sensible first batch

Aim for 15–30 listings across at least six categories, with two or three owners rather than one account holding everything. A balanced first batch:

| Category            | Example items                                   | Target |
| ------------------- | ----------------------------------------------- | ------ |
| Photography         | camera body, lens, tripod, light                | 4      |
| Camping & Outdoors  | tent, sleeping pad, stove, lantern              | 4      |
| Music               | acoustic guitar, synth, small amp, microphone   | 4      |
| Cycling             | city bike, repair stand, bike trailer           | 3      |
| Sports              | tennis racket set, climbing gear, SUP           | 3      |
| Creative            | sewing machine, easel, pottery wheel            | 3      |
| Gaming              | console, VR headset, racing wheel               | 2      |
| Tools & DIY         | drill, sander, ladder                           | 2      |

Twenty real listings with clear photos and honest copy will do more for trust than sixty copied ones.

## Removing the old test listing

If the live database still contains a placeholder listing such as `sdfsdf`, replace it with real content or delete it. Do not leave gibberish in a public catalogue.

The importer can delete your own listings by exact title (or id), and refuses to touch anything that is not yours:

```powershell
$env:HOBBYSHARE_EMAIL = "you@example.com"
$env:HOBBYSHARE_PASSWORD = "…"
npm run import:listings -- --base https://hobbyshare.onrender.com --delete "sdfsdf"
```

Deletion is immediate; there is no dry run for `--delete`. It prints the deleted title and id, and exits non-zero if no listing of yours matches.

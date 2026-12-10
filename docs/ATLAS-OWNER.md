# Making yourself the owner in MongoDB Atlas

HobbyShare has a single **owner** account. It has every admin permission, can add or remove admins, and can never be demoted from the console. Everything here is a one-time setup; after it you manage admins from **Admin → Admins** in the app.

## 1. Open the collection

Atlas → **Database** → cluster → **Browse Collections** → database `hobbyshare` → collection `users` → find your account by email (`najehzayoud581@gmail.com`).

## 2. Paste this into the document

In **Edit document**, add these two fields to your existing document (keep everything else: `_id`, `passwordHash`, …):

```json
{
  "role": "owner",
  "adminPermissions": {
    "stats": true,
    "reports": true,
    "members": true,
    "categories": true,
    "emails": true
  }
}
```

Save. `role` must be exactly `owner`, lowercase.

## 3. Or run it in mongosh (Atlas → ">" Open Shell)

```js
db.users.updateOne(
  { email: "najehzayoud581@gmail.com" },
  {
    $set: {
      role: "owner",
      adminPermissions: {
        stats: true,
        reports: true,
        members: true,
        categories: true,
        emails: true
      }
    }
  }
)
```

Verify:

```js
db.users.findOne(
  { email: "najehzayoud581@gmail.com" },
  { role: 1, adminPermissions: 1, email: 1 }
)
```

Expected: `role: "owner"` and five `true` permissions.

Then log out and back in on the site (or hard-refresh) so the session picks up the new role.

## Permission keys

| Key | Section in the console |
| --- | --- |
| `stats` | Overview cards (members, listings, rentals, open reports) |
| `reports` | Report queue, hide/restore listings, remove reviews |
| `members` | Member directory |
| `categories` | Member-requested categories, approve/reject |
| `emails` | Transactional email outbox |

A missing key is treated as **allowed**; `false` revokes it. The owner always has all of them.

## Deleting the email test account (optional)

The delivery test created a member account. Remove it with:

```js
db.users.deleteOne({ email: "najehzayoud581+hsemailtest@gmail.com" })
```

If that user listed gear or booked anything, delete their documents from `listings`, `bookings`, `reviews`, `notifications` and `messages` too, filtering by their `_id`.

## Notes

- Promoting somebody requires them to have registered normally first. The owner cannot create passwords from the Admins tab.
- Removing an admin only changes `role` back to `user`; their listings, bookings and reviews are untouched.
- Never run `npm run seed` against Atlas: it drops the collections.
- Alternative to this page: `npm run make-owner` with `ADMIN_EMAIL` (and the usual `ADMIN_DB_*` values) promotes the existing account without touching its password.

# Political Sign Locator Pro — Firebase Edition

A Firebase-backed web PWA for placing, tracking, and recovering campaign yard
signs. Works offline in the field, syncs across volunteers in real time, and
builds an optimized pickup route.

## What's in the box

| File | Purpose |
|------|---------|
| `index.html` | App shell |
| `app.js` | All the logic (auth, Firestore, Leaflet map, route optimizer, photos, turfs) |
| `styles.css` | Theme |
| `firebase-config.js` | **You paste your Firebase config here** |
| `firebase-config.sample.js` | Reference copy |
| `firestore.rules` | Hardened security rules (role via membership subcollection) |
| `storage.rules` | Storage rules for sign photos |
| `firebase.json` | Hosting + rules deploy config |
| `manifest.json` | PWA manifest |
| `service-worker.js` | Offline app-shell cache |
| `icons/` | PWA icons (192 + 512 PNG) |
| `.replit` | Replit run config (static server) |

## Running on Replit

1. **Create a new Repl**, choose "Import from ZIP" or "HTML, CSS, JS", and drop
   all these files at the repo root (keep the `icons/` folder).
2. Open `firebase-config.js` and paste the six values from your Firebase web
   app config (Firebase Console → Project Settings → Your apps → Web).
3. Click **Run**. Replit will start `python3 -m http.server` and open the
   preview. The app must be served over http(s) — opening `index.html` from
   disk will NOT work because of ES module imports.
4. Click **Deploy** in Replit when you want a public URL.

## One-time Firebase setup

1. Create a Firebase project.
2. Register a **Web app** and copy the config into `firebase-config.js`.
3. **Authentication → Sign-in method:** enable **Email/Password**.
4. **Firestore Database:** create it in production mode.
5. **Storage:** enable Cloud Storage (required for sign photos).
6. Deploy rules. Easiest path:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use --add     # pick your project
   firebase deploy --only firestore:rules,storage
   ```
   (Or paste the contents of `firestore.rules` into the Firestore Rules tab,
   and `storage.rules` into the Storage Rules tab.)

## First-time use

1. Open the app, sign up (an email verification link is sent automatically).
2. Enter a display name.
3. **Create Campaign:** enter a campaign name and a short code like
   `payne-2026`. The creator becomes the manager.
4. Other volunteers sign up and **Join Campaign** using that same code.
5. Use **Load Demo Signs** to populate the dashboard immediately for testing.
6. Add real signs via the form (tap **Use GPS** to auto-fill coordinates,
   attach a photo if you like).
7. On election-day plus-one, tap **Optimize Route**. It will ask whether to
   start from your current GPS location.

## Security model

Role is stored in `campaigns/{code}/members/{uid}`, not on the user doc, so
volunteers **cannot** self-promote to manager by editing their own profile.

- **Campaign creator** automatically gets a `role: 'manager'` member doc.
- **Volunteers** can only create their own membership with `role: 'volunteer'`.
- **Managers** are the only ones who can promote, demote, delete members,
  delete signs, delete the campaign, clear all signs, or create/delete turfs.
- **Volunteers** can mark any sign collected (collection-only update is
  whitelisted in rules) but can only edit/delete signs they created
  themselves.
- All sign and turf writes are validated server-side (types, lat/lng ranges,
  text length caps, polygon size caps).

## Firestore layout

```
users/{uid}                              // profile, activeCampaign pointer
campaigns/{campaignCode}                 // metadata
campaigns/{campaignCode}/members/{uid}   // role, displayName, joinedAt
campaigns/{campaignCode}/signs/{signId}  // placement records
campaigns/{campaignCode}/turfs/{turfId}  // polygon zones with assigned team
```

## Offline support

- Firestore SDK uses IndexedDB persistence, so writes made with no signal are
  queued and synced when the device reconnects.
- The service worker caches the app shell so the UI still loads offline.
- Map tiles and Leaflet CDN are cached opportunistically on first view.

## Photos

Any volunteer can attach a photo to a sign (camera capture on mobile,
file picker on desktop). Images are compressed client-side to ~1280 px JPEG
before upload, so even a 12-megapixel phone shot typically ends up around
200-400 KB. Thumbnails render on the sign cards and open full-size in a
lightbox when clicked. Photos are deleted from Storage when the sign is
deleted (or when a manager clears all campaign signs).

**Storage rules caveat.** Firebase Storage rules can't read Firestore, so
the shipped `storage.rules` requires authentication + validates
size/content-type but does not cross-check campaign membership per photo.
Download URLs include a long random token that's hard to guess. If you need
strict per-campaign isolation, move uploads behind a Cloud Function or use
custom auth claims.

## Turf zones

Managers see a "Turf Zones" panel in the sidebar. Click **Draw New Turf**,
click around the map to place corners, then name the turf and assign it to a
team. Turfs render as colored overlays on the map. When a volunteer adds a
sign and leaves the "Assigned team" field blank, the app checks whether the
sign's coordinates fall inside any turf polygon and auto-fills the team.

## What's not included

- Admin-level multi-campaign reports.
- Per-volunteer activity dashboards.

## Changelog vs. the earlier build

- **Fixed:** `joinCampaign` used to read campaign docs before the user was a
  member, which the old rules denied. Rules now let any signed-in user read
  campaign metadata (required for join lookup).
- **Fixed:** users could self-promote to manager by editing their own user
  doc. Role is now membership-based and the user doc has a field allowlist.
- **Fixed:** any campaign member could edit any other volunteer's signs.
  Updates now limited to creator, manager, or collection-status-only.
- **Added:** IndexedDB persistence for offline writes.
- **Added:** password reset, email verification on signup, leave-campaign.
- **Added:** real Leaflet map with OpenStreetMap tiles (was a fake div map).
- **Added:** route optimizer can start from current GPS location.
- **Added:** confirm dialogs + loading overlay for destructive actions.
- **Added:** service worker with versioned cache and proper activate cleanup.
- **Added:** PWA icons so the install prompt actually appears.
- **Added:** photo uploads with client-side compression, lightbox viewer,
  storage cleanup on sign delete/clear.
- **Added:** turf zones (manager draws polygons, team auto-assigns by
  point-in-polygon when a sign is added).
- **Cleaned:** removed duplicated CSS selectors and media queries.

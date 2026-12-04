# Korea Trip Companion (korea-dex)

Offline-first PWA: Food Dex (24 voxel dishes, checked off by adding a photo) + a hex-tile Korea map with city boards for the Dec 5-13 trip. Shared across phones via Supabase (anonymous auth + trip passcode), works fully offline via Dexie + service worker.

## Run locally

```bash
cp .env.example .env.local   # fill in the two VITE_SUPABASE_* values
npm i
npm run dev                  # or: npm run build && npm run preview
```

Icons: `npm run icons` (source: `public/icon.svg`).

## Create the repo and deploy (GitHub Pages)

`korea-dex/` is a standalone project, so make it its own repo:

```bash
cd korea-dex
git init -b main
git add -A && git commit -m "Korea Trip Companion"
gh repo create korea-dex --public --source . --push   # or create it in the UI and `git remote add origin ... && git push -u origin main`
```

Then on GitHub:

1. Settings > Pages > Source: **GitHub Actions**.
2. Settings > Secrets and variables > Actions > **Variables** tab, add:
   - `VITE_SUPABASE_URL` = `https://wobqartzgcfostzjanai.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = the `sb_publishable_...` key (safe to expose; RLS does the gating)
3. Re-run the "Deploy to GitHub Pages" workflow (or push). App lives at `https://<user>.github.io/korea-dex/`.

The workflow passes the Pages base path to Vite as `BASE_PATH`, so a different repo name works without edits.

## Install on phones

Optional. Photos live on Supabase once they sync, so a normal browser tab is fine. Add to Home Screen (iOS Safari: Share > Add to Home Screen; Android Chrome: Install app) only if you want it fullscreen with no browser chrome. Open it once online per phone, enter the trip passcode, and let it sync. After that it works with no signal.

## Supabase

- Schema, RLS, `join_trip` RPC and storage policies: `supabase/schema.sql` (already applied to the project; reference copy, passcode hash not included).
- Photos live in the private `photos` bucket (JPEG, 10 MB cap). Everyone in the trip can read/add; deletes are soft (row flagged, object stays).
- Join is throttled globally (30 wrong codes / 10 min => locked).
- Change the passcode in the SQL editor:

```sql
insert into private.trip_secret (id, code_hash)
values (1, extensions.crypt('new-passcode', extensions.gen_salt('bf')))
on conflict (id) do update set code_hash = excluded.code_hash;
```

- Wipe test data before the trip (storage objects must be removed from the dashboard, Storage > photos):

```sql
delete from public.photos;
```

## Backup

Top bar menu > Export backup builds a ZIP with `data.json` (photos with eaters and notes) + full photos and opens the share sheet / downloads it.

## Notes

- UI only reads local Dexie; sync is outbox push (photo upload, then row upsert) + delta pull by server `updated_at`. Conflicts: last write wins by server time.
- Thumbnails sync eagerly; full-size images download lazily when opened.
- Places are generated hex boards (Catan style) from real lat/lng: a Korea overview, then a board per city. No tile server, zero map downloads, a handful of SVG paths per board.
- A dish counts as eaten once it has a photo. Each photo has a note (`photos.caption`). `dex_entries` is legacy and unused.
- Dish art is built from isometric boxes (`src/components/dex/art/models.ts`), rendered once to an SVG image per dish.
- Kakao/Naver links open in-app if installed, else the web.

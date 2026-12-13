# Vinyl Crate

A mobile-first web app for cataloging your owned vinyl records and keeping a wishlist, with barcode/text lookup via Discogs, cover art via Discogs + iTunes, CAD pricing, cross-device sync, and a shareable read-only wishlist link.

## Deploying to Netlify

1. Connect this repo to a new (or your existing) Netlify site: **Add new site → Import an existing project → GitHub** → pick `vinyl-crate`.
2. Build settings: no build command needed, publish directory `/` (root). Netlify auto-detects the `netlify/functions` directory from `netlify.toml`, and installs `@netlify/blobs` automatically from `netlify/functions/package.json`.
3. In **Site settings → Environment variables**, add:
   - `BLOBS_SITE_ID` — your Netlify Site ID (Site settings → General → Site details)
   - `BLOBS_TOKEN` — a Netlify Personal Access Token (User settings → Applications → New access token)

   These are required for cross-device sync and wishlist sharing (Netlify Blobs).
4. Deploy. On future pushes to `main`, Netlify redeploys automatically.

## Discogs token

Discogs now requires a personal access token for every API lookup (barcode/search). Get a free one at discogs.com → Settings → Developers → "Generate new token", then paste it into the app's Settings (gear icon). It's stored only on your device (localStorage), never sent anywhere but Discogs.

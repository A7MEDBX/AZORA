# Root Cause Analysis: Seeded Catalog Visible in Admin Dashboard, Missing on Public Website

**Date:** 2026-12-13  
**Affected Apps:** `vibes-of-egypt-api` (Public Layer) & `vibes-of-egypt-web`  
**Unaffected Apps:** `vibes-of-egypt-admin` & `/api/admin/*` (working normally throughout)

---

## Executive Summary

Seeded catalog records were stored in Supabase and displayed cleanly in `vibes-of-egypt-admin`, yet failed to appear on `vibes-of-egypt-web` due to **three compounding causes** uncovered via live API probing and headless Playwright browser diagnostics:

1. **Draft vs. Published Visibility Split (Initial Seeding State):** The catalog pipeline intentionally seeded records in `draft` mode (`is_published = false`, `is_active = false`), which also updated existing matching slugs (`cairo-giza`, `luxor`, `aswan`, etc.) to `draft`. Admin endpoints show drafts; public endpoints strictly filter `is_published = true`.
2. **CORS Block on `127.0.0.1:3000` and Local Network Dev Origins (Primary Live Browser Failure):** `vibes-of-egypt-web` runs Vite bound to `0.0.0.0:3000`, so opening the site via `http://127.0.0.1:3000` or a local LAN IP (`http://192.168.x.x:3000`) caused the browser to send cross-origin requests to `http://localhost:4000/api/*`, which `vibes-of-egypt-api` rejected with a CORS error—leaving every public catalog page blank while `vibes-of-egypt-admin` (on `http://localhost:5174`) worked normally.
3. **Hardcoded `localhost` API Host & `<Reveal>` Initial `opacity: 0` Risk:** The public web API client always pointed to `http://localhost:4000/api` regardless of the current dev hostname, and `Reveal.tsx` initialized section wrappers at `opacity: 0` without an immediate viewport check or fallback timer.

---

## Detailed Evidence & Root Causes

### 1. Draft Mode During Initial Seeding
- **What happened:** Running `npm run catalog:seed` without `--publish` upserted all 11 destinations, 14 tours, 10 packages, 7 cruises, 10 experiences, 6 special offers, and 5 journal articles with `is_published = false` (and `is_active = false` for special offers).
- **Why Admin showed data while Web did not:**
  - `vibes-of-egypt-admin` queries `/api/admin/*`, which returns both `draft` and `published` rows.
  - `vibes-of-egypt-web` queries `/api/*`, where every public service filters `.eq('is_published', true)` (and `.eq('is_active', true)` for special offers).
- **Resolution:** Executed `npm --prefix vibes-of-egypt-api run catalog:seed -- --publish` to publish all seeded records cleanly.

### 2. CORS Policy Blocking `http://127.0.0.1:3000` and LAN Dev Origins
- **What happened:** `vibes-of-egypt-web/vite.config.ts` binds to `host: '0.0.0.0'` on port `3000`. However, `vibes-of-egypt-api/.env` only allowed:
  ```env
  CORS_ORIGIN=http://localhost:3000,http://localhost:5173,http://localhost:5174
  ```
- **Live Playwright Browser Evidence (captured on `http://127.0.0.1:3000/destinations`):**
  ```text
  Access to fetch at 'http://localhost:4000/api/destinations' from origin 'http://127.0.0.1:3000'
  has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.

  FAILED REQUEST: GET http://localhost:4000/api/destinations -> net::ERR_FAILED
  Rendered Cards: 0
  ```
- **Why Admin still worked:** `vibes-of-egypt-admin` runs on `http://localhost:5174`, which was explicitly whitelisted in `CORS_ORIGIN`.
- **Resolution:**
  - Updated `vibes-of-egypt-api/src/app.ts` so non-production environments (`NODE_ENV !== 'production'`) automatically allow local loopback and private LAN dev origins (`localhost`, `127.0.0.1`, `192.168.x.x`, `10.x.x.x`), while production continues to enforce the strict `CORS_ORIGIN` allowlist.
  - Added `http://127.0.0.1:3000`, `http://127.0.0.1:5173`, and `http://127.0.0.1:5174` to `vibes-of-egypt-api/.env`.

### 3. Client API Host Resolution, Cache & `<Reveal>` Safety
- **Dynamic Dev API Host (`vibes-of-egypt-web/src/api/client.ts`):** When `VITE_API_BASE_URL` is unset and the site is opened via `127.0.0.1` or a LAN IP, the client now derives `http://<hostname>:4000/api` automatically instead of hardcoding `localhost`.
- **Scroll Reveal Fallback (`vibes-of-egypt-web/src/components/ui/Reveal.tsx`):** Added an immediate bounding-box viewport check plus a `1200ms` visibility fallback so sections wrapping large async card grids can never remain stuck at `opacity: 0`.
- **In-Memory Cache Note:** `vibes-of-egypt-api/src/utils/catalogCache.ts` caches public list reads for **60 seconds** inside the running API server process. Because CLI scripts (`seedCatalog.ts`) run in a separate Node process, running a CLI seed against an already-running API server requires waiting up to 60 seconds (or restarting `vibes-of-egypt-api`) and hard-refreshing the browser (`Ctrl+Shift+R`) to see new data immediately.

---

## Files Modified

| File | Purpose of Change |
| :--- | :--- |
| `vibes-of-egypt-api/src/app.ts` | Allow local loopback & LAN dev origins in non-production CORS middleware (production allowlist unchanged) |
| `vibes-of-egypt-api/.env` | Add `127.0.0.1` dev origins to `CORS_ORIGIN` |
| `vibes-of-egypt-web/src/api/client.ts` | Match `127.0.0.1` / LAN hostname for default dev API URL when `VITE_API_BASE_URL` is unset |
| `vibes-of-egypt-web/src/components/ui/Reveal.tsx` | Immediate viewport check + `1200ms` visibility safety fallback |

*(Zero files inside `vibes-of-egypt-admin/` or `/api/admin/*` were modified.)*

---

## Post-Fix Live Verification (Playwright)

| Route | `localhost:3000` Cards | `127.0.0.1:3000` Cards | API Response | Console / API Errors | Broken Images |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `/` | 23 | 23 | `200 OK` | `0 / 0` | `0` |
| `/destinations` | 21 | 21 | `200 OK` (21) | `0 / 0` | `0` |
| `/tours` | 22 | 22 | `200 OK` (22) | `0 / 0` | `0` |
| `/packages` | 15 | — | `200 OK` (15) | `0 / 0` | `0` |
| `/nile-cruises` | 10 | — | `200 OK` (10) | `0 / 0` | `0` |
| `/experiences` | 16 | — | `200 OK` (16) | `0 / 0` | `0` |
| `/special-offers` | 10 | — | `200 OK` (10) | `0 / 0` | `0` |
| `/journal` | 9 | — | `200 OK` (9) | `0 / 0` | `0` |

- **Static & Unit Checks:** `vibes-of-egypt-api` (`typecheck`, `29/29` tests, `build`) and `vibes-of-egypt-web` (`typecheck`, `17/17` tests, `build`) all passed with **0 errors**.

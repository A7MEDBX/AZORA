# Vibes of Egypt — Full-Stack Test Execution & Coverage Report

**Generated:** 2026-12-12  
**Workspace:** `d:\vibes_of_egypt2222222222222`  
**Applications Covered:**
- **Backend API:** `vibes-of-egypt-api/` (Node.js, Express, TypeScript, Zod, Supabase PostgreSQL, Cloudinary)
- **Public Website:** `vibes-of-egypt-web/` (React 19, Vite 8, TypeScript)
- **Admin Dashboard:** `vibes-of-egypt-admin/` (React 19, Vite 6, TypeScript)
- **Shared E2E Suite:** `e2e/` (Playwright + TypeScript)

---

## 1. Executive Summary

| Project | Test Type | Total | Passed | Failed | Skipped | Coverage % (Stmts / Lines) | Static & Build Verification |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`vibes-of-egypt-api`** | Unit + Supertest HTTP Integration (Vitest) | **29** | **29** | **0** | **0** | **35.49% / 40.76%** *(100% routes, 95% polymorphic, 90.38% utils, 84.9% admin validators)* | `typecheck` PASS · `build` PASS |
| **`vibes-of-egypt-web`** | Unit + Component (Vitest + RTL + jsdom) | **17** | **17** | **0** | **0** | **16.15% / 17.32%** *(100% localize, 98.11% cards, 89.74% api/client, 82.75% Reviews)* | `typecheck` PASS · `lint` PASS · `build` PASS |
| **`vibes-of-egypt-admin`** | Unit + Component (Vitest + RTL + jsdom) | **14** | **14** | **0** | **0** | **12.90% / 12.90%** *(97.95% SlugField, 92.75% StringListInput, 86.09% CatalogListView, 85.42% adminClient, 82.03% LanguageTabs)* | `typecheck` PASS · `build` PASS |
| **`e2e/` (Playwright)** | Live 3-App E2E (`01`–`06` against `:4000`, `:3000`, `:5174`) | **17** | **17** | **0** | **0** | Full Desktop (`1440×900`) & Mobile (`390×844`) live journeys | `tsc --noEmit` PASS · Live Chromium PASS |
| **Grand Total (Unit + Integration + Live E2E)** | **Vitest + Supertest + RTL + Playwright** | **77** | **77** | **0** | **0** | **100% Pass Rate** | **0 TypeScript / Lint / Build Errors** |

---

## 2. Feature-by-Feature Coverage Matrix

### 2.1 Backend API (`vibes-of-egypt-api/`)

| Feature Area | Test File | Coverage Highlights | Status |
| :--- | :--- | :--- | :---: |
| Catalog & Editorial Zod Validators (`destination`, `tour`, `package` + `packageDestinations` + `packageItineraryDays`, `cruise`, `experience`, `offer`, `journal`) | `tests/validators.test.ts` | Slug regex, price/rating bounds, strict fields, `translations` JSONB payloads | **Covered (7/7 PASS)** |
| Lead Validators (`inquiry.validator`, `tripPlan.validator`) | `tests/validators.test.ts` | Date-range ordering, required fields, honeypot rules, Dual-Mode (`custom` & `specific` with `targetType`/`targetSlug`/`targetTitle`) | **Covered (PASS)** |
| Upload & Media Validator (`upload.admin.validator`) | `tests/validators.test.ts` | Allowed folder enum, path traversal (`..`) rejection | **Covered (PASS)** |
| Polymorphic Target Validation (`polymorphic.service.ts`) | `tests/polymorphic.service.test.ts` | Valid destination/tour lookup, `INVALID_TARGET_TYPE` (`400`), `INVALID_TARGET_ID` (`400`), missing/unpublished `INVALID_TARGET_REFERENCE` (`400`), `allowUnpublished: true` | **Covered (5/5 PASS)** |
| DTO Mappers (`destination`, `tour`, `package`, `cruise`, `experience`, `offer`, `journal`, `review`) | `tests/mappers-and-utils.test.ts` | `snake_case` → `camelCase`, `package_itinerary_days.image_url`, null-safe defaults, `translations` passthrough, active special-offer discount calculation (`applyActiveOffer`) | **Covered (6/6 PASS)** |
| DB Error Mapper (`dbError.ts`), Cache (`catalogCache.ts`), Sanitization (`sanitize.ts`) | `tests/mappers-and-utils.test.ts` | `23505` → `409`, `23503` → `409`, `22P02` → `400`, cache hit/miss/invalidation, XSS/control-char sanitization | **Covered (PASS)** |
| Public HTTP Endpoints & Security (`/api/health`, catalog routes, `/api/search`, lead submission) | `tests/api-endpoints.integration.test.ts` | `200` list/detail, `404` missing/unpublished slugs, `201`/`400` lead capture, confirms public `GET /api/inquiries` & `GET /api/trip-plans` return `404` | **Covered (10/10 PASS)** |
| Admin Auth Guard (`requireAdmin`) & Admin Endpoints | `tests/api-endpoints.integration.test.ts` | Missing/invalid JWT → `401`, non-admin role → `403`, valid admin JWT → `200`; `/api/admin/me`, `/api/admin/stats`, `/api/admin/inquiries`, `/api/admin/trip-plans`, `/api/admin/reviews`, `/api/admin/uploads/image` invalid MIME `400` | **Covered (PASS)** |
| Isolated Rate Limiter (`429 Too Many Requests`) | `tests/rate-limiter.integration.test.ts` | Dedicated isolated Supertest suite verifying `429` enforcement without flaking standard submission tests | **Covered (1/1 PASS)** |

### 2.2 Public Website (`vibes-of-egypt-web/`)

| Feature Area | Test File | Coverage Highlights | Status |
| :--- | :--- | :--- | :---: |
| API Client & Caching (`src/api/client.ts`) | `tests/api-client.test.ts` | Live API default (`VITE_USE_MOCK_DATA=false`), `apiGet` TTL caching + in-flight deduplication, `apiPost` `400` field error mapping, `429` `Retry-After` normalization, status `0` `NETWORK_ERROR` | **Covered (5/5 PASS)** |
| Localization & RTL (`localize.ts`, `LanguageContext.tsx`) | `tests/localization.test.tsx` | `getLocalizedValue` / `getLocalizedList` with English fallback on blank/missing translations; `ar` toggles `dir="rtl"` & `lang="ar"`, `en` restores `dir="ltr"` | **Covered (4/4 PASS)** |
| Catalog Cards (`DestinationCard`, `TourCard`, `PackageCard`, `CruiseCard`, `ExperienceCard`, `ArticleCard`) | `tests/cards-and-ui.test.tsx` | Slug-based routing (`/destinations/:slug`, `/tours/:slug`, `/packages/:slug`, `/nile-cruises/:slug`, `/experiences/:slug`, `/journal/:slug`), discount badges & pricing | **Covered (3/3 PASS)** |
| Reviews & Floating Actions (`ReviewsSection`, `FloatingActions`) | `tests/cards-and-ui.test.tsx` | Aggregate rating calculation, carousel pagination (>3 reviews), persistent WhatsApp link (`https://wa.me/...`), Back-to-Top smooth scroll | **Covered (2/2 PASS)** |
| Contact Form (`ContactPage.tsx`) | `tests/contact-form.test.tsx` | Client-side validation (name/email/message), `429` rate-limit alert banner, valid submission payload | **Covered (3/3 PASS)** |

### 2.3 Admin Dashboard (`vibes-of-egypt-admin/`)

| Feature Area | Test File | Coverage Highlights | Status |
| :--- | :--- | :--- | :---: |
| Admin API Client (`adminClient.ts`) & Auth Guard (`RequireAdmin.tsx`) | `tests/admin-client-and-auth.test.tsx` | Bearer token attachment, GET cache + invalidation on mutation, `FormData` upload headers, `400`/`401`/`403`/`409` normalization, unauthenticated redirect to `/login` | **Covered (5/5 PASS)** |
| Reusable Components (`SlugField`, `StringListInput`, `ImageUploadField`, `CatalogListView`) | `tests/components.test.tsx` | Accent normalization & Arabic fallback slug generation, list add/remove, Cloudinary `public_id` extraction on delete, status tabs, search filter, `409` delete conflict modal | **Covered (4/4 PASS)** |
| Multi-Language Helpers (`LanguageTabs.tsx`) & Notifications (`NotificationsContext.tsx`) | `tests/language-and-notifications.test.tsx` | AR/FR-only creation (`resolvePrimaryText`, `resolvePrimaryList`, `resolveSafeSlug`), empty translation stripping, tab switching, unread badge counts, optimistic `markAsRead` & `markAllAsRead`, `formatRelativeTime` | **Covered (5/5 PASS)** |

---

## 3. E2E Spec Inventory (`e2e/`)

All Playwright E2E specs live in the shared root `e2e/` workspace (zero duplicate Playwright installations in `web` or `admin`).

| Spec File | Scope & Journeys | Viewports | Cleanup Safety |
| :--- | :--- | :--- | :--- |
| `e2e/tests/01-api-and-security.spec.ts` | *(4/4 LIVE PASS)* Live API health, public catalog, auth guards (`401`/`403`), lead endpoints | API | `E2ERunTracker` |
| `e2e/tests/02-admin-full-crud.spec.ts` | *(1/1 LIVE PASS)* Full Admin CRUD, Cloudinary Storage Image Upload, all 7 Catalogs & 409 FK protection | Desktop | `E2ERunTracker` (`afterAll`) |
| `e2e/tests/03-frontend-real-data-roundtrip.spec.ts` | *(2/2 LIVE PASS)* Public Web live API network audit & Admin-to-Web publish/unpublish roundtrip | Desktop | `E2ERunTracker` (`afterAll`) |
| `e2e/tests/04-leads-and-reviews-roundtrip.spec.ts` | *(1/1 LIVE PASS)* Public inquiries, Dual-Mode trip plans (`Custom Plan` + status badge) & review moderation live roundtrip | Desktop | `E2ERunTracker` (`afterAll`) |
| `e2e/tests/05-public-web-journeys.spec.ts` | *(5/5 LIVE PASS)* Homepage integrity (zero console/page errors, zero `404` images, Trust section, Visa/Mastercard/PayPal & no Mada, Footer, Floating WhatsApp), Global Search, `/filter`, all catalog listing routes, Arabic RTL/LTR toggle, Dual-Mode `/plan-your-trip?type=tour&slug=...` payload verification | Desktop (`1440×900`) & Mobile (`390×844`) | Mocked lead POST + `E2ERunTracker` |
| `e2e/tests/06-admin-dashboard-journeys.spec.ts` | *(4/4 LIVE PASS)* Protected route redirect (`/tours` → `/login`), Admin login + Dashboard KPIs, Notification Bell dropdown, Operations views (`/inquiries`, `/trip-plans`, `/reviews`), Multi-Language Destination Create/Delete via `LanguageTabs`, Package itinerary day builder | Desktop (`1440×900`) | `E2ERunTracker` (`afterAll` + UI delete) |

---

## 4. Bugs, Edge Cases & Environment Notes

- **No production regressions or bugs were introduced or uncovered.** All existing business logic, routes, multi-language support, and UI designs remain intact.
- **Dependency Alignment:** Installed `@testing-library/dom` in both `vibes-of-egypt-web` and `vibes-of-egypt-admin` (required peer dependency for `@testing-library/react` and `@testing-library/jest-dom` when installed with `--legacy-peer-deps` alongside React 19).
- **Windows Loopback Binding for Supertest:** `vibes-of-egypt-api` Supertest integration tests bind an ephemeral `127.0.0.1` socket; they run cleanly in standard Node/PowerShell environments (outside restricted no-socket sandboxes).

---

## 5. Exact Local Commands to Re-Run Tests & Reports

### Backend API (`vibes-of-egypt-api/`)
```powershell
npm --prefix vibes-of-egypt-api run test
npm --prefix vibes-of-egypt-api run test:coverage
npm --prefix vibes-of-egypt-api run typecheck
npm --prefix vibes-of-egypt-api run build
```

### Public Website (`vibes-of-egypt-web/`)
```powershell
npm --prefix vibes-of-egypt-web run test
npm --prefix vibes-of-egypt-web run test:coverage
npm --prefix vibes-of-egypt-web run lint
npm --prefix vibes-of-egypt-web run typecheck
npm --prefix vibes-of-egypt-web run build
```

### Admin Dashboard (`vibes-of-egypt-admin/`)
```powershell
npm --prefix vibes-of-egypt-admin run test
npm --prefix vibes-of-egypt-admin run test:coverage
npm --prefix vibes-of-egypt-admin run typecheck
npm --prefix vibes-of-egypt-admin run build
```

### Shared 3-App Playwright E2E Suite (`e2e/`)
```powershell
# Typecheck and list all registered E2E specs (no live servers required)
cd e2e
npm run typecheck
npx playwright test --list

# Run full E2E suite (requires API on :4000, Web on :3000, Admin on :5174, and e2e/.env credentials)
npm --prefix e2e run test
npm --prefix e2e run test:headed
npm --prefix e2e run report
```

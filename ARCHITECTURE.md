# VIBES OF EGYPT — FRONTEND ARCHITECTURE & ENGINEERING SPECIFICATION

## 1. Project Overview
**Vibes of Egypt** is a premium Egypt tourism web application showcasing destinations, tours, travel packages, Nile cruises, and curated experiences, with conversion-focused inquiry and custom trip-planning flows.

- **Design Source of Truth:** Approved Google Stitch screens + `DESIGN.md`
- **Current Phase:** Full-Stack Production Architecture (`vibes-of-egypt-web` + `vibes-of-egypt-admin` + `vibes-of-egypt-api` backed by Supabase PostgreSQL & Cloudinary CDN; see `docs/DISASTER_RECOVERY_RUNBOOK.md` for operational procedures)
- **Market:** Egypt exclusively
- **Brand:** Vibes of Egypt (preserve the official supplied logo across all implementations)

---

## 2. Core Architectural Rules (Strict)
1. **Data-Driven Templates Only:** Never hardcode separate page files for individual catalog items (e.g., no separate `CairoPage.tsx` and `GizaPage.tsx`). Use one reusable template per entity type populated via dynamic routes (`:slug` / `[slug]`).
2. **Preserve Visual Fidelity:** Refactoring must NOT degrade or alter the approved Stitch visual design (layout, typography, colors, photography, spacing, card compositions).
3. **Component Reusability:** Shared UI elements (Header, Footer, MegaMenu, MobileNavigation, Cards, Buttons, Forms, Galleries, Accordions, Breadcrumbs, Modals) must live in `src/components/` and be reused across pages.
4. **Separation of Concerns:** Keep UI components, page templates, TypeScript interfaces, and static/mock data strictly separated.
5. **Styling Discipline:** Use centralized design tokens (CSS variables) for colors, typography, and spacing. Avoid duplicated CSS, massive inline styles, or raw HTML dumps (`dangerouslySetInnerHTML`, iframes).
6. **Responsive by Default:** All pages and navigation must be intentionally adapted and verified across `1440px`, `1280px`, `768px`, `390px`, and `375px`.
7. **Asset Preservation:** Preserve the official logo and approved Stitch destination photography. Do not reuse the same hero image for unrelated destinations. Maintain aspect ratios and lazy-load below-the-fold images.

---

## 3. Design System Tokens (Verify Against `DESIGN.md` & Stitch)
Centralize all visual tokens in `src/styles/tokens.css`:

| Token | Proposed Value | Usage |
| :--- | :--- | :--- |
| `--color-midnight-black` | `#171714` | Primary dark surfaces / headings |
| `--color-egyptian-gold` | `#C99A43` | Brand accents / primary CTAs |
| `--color-desert-ivory` | `#F5F0E6` | Warm light backgrounds |
| `--color-nile-teal` | `#176B68` | Secondary accents / links |
| `--color-desert-sand` | `#A66C46` | Earthy highlights / borders |
| `--color-pure-white` | `#FFFFFF` | Clean cards / contrast text |

- **Typography:** `Playfair Display` (editorial headings), `Inter` (body & interface text), decorative script only where explicitly approved in Stitch.

---+

## 4. Information Architecture & Required Routes
All routes must map cleanly to either a listing/static page or a dynamic detail template:

### Core Catalog Routes
- `/` — Homepage
- `/destinations` — Destinations Index (Master design: `DestinationsIndex.html`)
- `/destinations/:slug` — **DestinationDetailTemplate** (Supports 19 destinations: Cairo & Giza, Luxor, Aswan, Abu Simbel, Alexandria, Hurghada, Sharm El Sheikh, Dahab, Marsa Alam, Fayoum, Siwa Oasis, White Desert, Black Desert, Edfu, Kom Ombo, Saint Catherine, Wadi El Natrun, Nuweiba, Ain Sokhna)
- `/tours` — Tours Listing (Filters: Daily, Cairo, Luxor, Aswan, Multi-Day, Private, Shore Excursions, Historical & Cultural, Adventure & Safari, Family)
- `/tours/:slug` — **TourDetailTemplate**
- `/packages` — Packages Listing (Categories: Classic, Luxury, Nile & Red Sea, Family, Honeymoon, Custom)
- `/packages/:slug` — **PackageDetailTemplate**
- `/nile-cruises` — Nile Cruises Listing (Categories: Classic Nile Cruises, Luxury Nile Cruises, Dahabiya Cruises, Lake Nasser Cruises)
- `/nile-cruises/:slug` — **CruiseDetailTemplate**
- `/experiences` — Experiences Hub (Categories: Hot Air Balloon, Desert Safari, Felucca Sailing, Snorkeling & Diving, Nubian, Cultural, Food)
- `/experiences/:slug` — **ExperienceDetailTemplate**

### Conversion, Content & Utility Routes
- `/plan-your-trip` — Dedicated Multi-Step Trip Planner Inquiry Flow (**P0**)
- `/contact` — Dedicated Contact Us Page (**P0**)
- `/about` — About Vibes of Egypt (Why Choose Us, Our Team, Guest Reviews)
- `/journal` & `/journal/:slug` — Travel Journal & Blog Article Template
- `/special-offers` — Special Offers
- `/search` — Standalone Search Results (searches Destinations, Tours, Packages, Cruises, Experiences, Journal)
- `/faq` — Frequently Asked Questions
- `/privacy-policy`, `/terms-and-conditions`, `/cancellation-policy` — Legal Pages
- `*` / `404` — Dedicated Not Found Page

---

## 5. Target Directory Structure
*(Adapt routing folder to match the project's setup: `src/app/` for Next.js, or `src/pages/` + React Router for Vite/React)*

```text
src/
├── components/
│   ├── layout/        # Header, Navigation, MegaMenu, MobileNavigation, Footer
│   ├── ui/            # Button, Container, SectionHeading, Breadcrumbs, Accordion, Modal, FormField, ImageGallery
│   └── cards/         # DestinationCard, TourCard, PackageCard, CruiseCard, ExperienceCard
├── templates/         # DestinationDetailTemplate, TourDetailTemplate, PackageDetailTemplate, CruiseDetailTemplate, ExperienceDetailTemplate
├── features/          # Feature-specific logic (trip-planner, search, filters)
├── data/              # Typed local data (destinations.ts, tours.ts, packages.ts, cruises.ts, experiences.ts, navigation.ts)
├── types/             # Shared TypeScript interfaces (API-ready)
├── styles/            # tokens.css, typography.css, utilities.css, globals.css
└── lib/               # Helper functions, data-fetching wrappers, constants
```

---

## 6. Reusable Detail Templates Contract
Each template must accept structured props from typed data files:

1. **`DestinationDetailTemplate`:** `name`, `slug`, `heroImage`, `shortDescription`, `description`, `highlights`, `gallery`, `relatedTours`, `practicalInfo`.
2. **`TourDetailTemplate`:** `title`, `slug`, `destination`, `category`, `duration`, `highlights`, `itinerary`, `included`, `excluded`, `images`, `price` (optional), `inquiryInfo`.
3. **`PackageDetailTemplate`:** `title`, `slug`, `category`, `durationDays`, `destinations`, `dailyItinerary`, `accommodation`, `inclusions`, `exclusions`, `images`, `price` (optional).
4. **`CruiseDetailTemplate`:** `title`, `slug`, `cruiseType`, `shipInfo`, `route`, `duration`, `cabins`, `itinerary`, `images`, `price` (optional).
5. **`ExperienceDetailTemplate`:** `title`, `slug`, `location`, `category`, `duration`, `highlights`, `description`, `gallery`, `practicalInfo`, `inquiryCta`.

---

## 7. High-Priority Interactive Flows (P0)
- **Header & Navigation:** Logo, main nav links, Destinations dropdown, Tours & Packages dropdown, Cruises, Experiences, Search trigger, Language selector, and primary `Plan Your Journey` CTA.
- **Mobile Navigation:** Accessible drawer navigation, expandable submenus, search input, main CTA, proper keyboard/focus handling.
- **Plan Your Journey (`/plan-your-trip`):** Multi-step inquiry workflow (Welcome -> Destinations -> Travel Dates -> Duration -> Travelers -> Interests -> Travel Style -> Budget -> Contact Details -> Review -> Submit -> Confirmation). Must include progress indicator, Back/Continue controls, validation, and submission/error states (no fake payment processing).

---

## 8. Data & API-Readiness Rules
- All catalog data must be strictly typed in `src/types/` and stored in `src/data/`.
- Pages and templates must consume data through clean helper functions (e.g., `getDestinationBySlug(slug)`, `getToursByCategory(category)`), so swapping local data for REST/Backend APIs later requires zero UI refactoring.
- Do not introduce a database or backend API prematurely.

---

## 9. Acceptance Criteria for Frontend Refactoring
- Visual output matches approved Stitch screenshots at `1440px` and `1280px`.
- Responsive layouts verified at `768px`, `390px`, and `375px` with zero horizontal overflow.
- Zero hardcoded duplicate pages for destinations, tours, packages, or cruises.
- All navigation links, mega menus, mobile drawer, filters, search, and form validations function cleanly.
- TypeScript compiles with zero errors and production build succeeds cleanly.

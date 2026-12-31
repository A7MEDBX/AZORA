# Vibes of Egypt — Disaster Recovery & Database Operations Runbook

## 1. Recovery Objectives

| Metric | Target | Enforcement Mechanism |
| :--- | :--- | :--- |
| **RPO (Recovery Point Objective)** | **≤ 15 minutes** (with Supabase PITR) / **≤ 24 hours** (daily backup) | Supabase Pro Daily Backups + PITR + `.github/workflows/db-backup.yml` encrypted daily `pg_dump` |
| **RTO (Recovery Time Objective)** | **≤ 1 hour** | Clean-room replayable migrations (`001`–`010`), encrypted off-site `pg_dump`, version-controlled Vercel configs (`vercel.json`) |

---

## 2. Production Cloud Setup Checklist (One-Time Operator Verification)

### A. Supabase Dashboard
1. **Apply Pending Migrations (in order):**
   - `vibes-of-egypt-api/supabase/migrations/008_restrict_reviews_author_email.sql`
   - `vibes-of-egypt-api/supabase/migrations/009_phase2_indexes_and_atomic_rpcs.sql`
   - `vibes-of-egypt-api/supabase/migrations/010_phase6_reconcile_and_hardening.sql`
2. **Verify Applied Migrations via Read-Only SQL:**
   ```sql
   -- Confirm 008 PII restriction (must return FALSE / TRUE)
   SELECT
     has_column_privilege('anon', 'public.reviews', 'author_email', 'SELECT') AS anon_can_read_email,
     has_column_privilege('anon', 'public.reviews', 'author_name', 'SELECT')  AS anon_can_read_public;

   -- Confirm 009 RPCs (must return JSONB KPI payload)
   SELECT public.get_admin_dashboard_stats();

   -- Confirm 010 reconciliation & outbox
   SELECT to_regclass('public.notification_outbox') AS outbox_table,
          count(*) FILTER (WHERE translations ? '_gallery') AS remaining_legacy_gallery_offers
   FROM public.special_offers;
   ```
3. **Verify Automated Backups & PITR:**
   - Navigate to **Supabase Dashboard → Project Settings → Database → Backups**.
   - Confirm plan tier is **Pro or higher** with Daily Automated Backups enabled (enable **Point-in-Time Recovery** for ≤ 15 min RPO).

### B. Vercel Project Settings (`vibesofegypt-api`)
1. Confirm **Environment Variables (Production)**:
   - Remove any `NODE_ENV=development` override (set `NODE_ENV=production`).
   - `TRUST_PROXY=1`
   - `JWT_SECRET` = strong random ≥ 64-char secret (no placeholders).
   - `CORS_ORIGIN` = explicit HTTPS-only allowlist (`https://vibesofegypt.com,https://www.vibesofegypt.com,https://vibes-of-egypt.vercel.app,https://vibes-of-egypt-dash.vercel.app`).
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` set.
   - *(Recommended)* Enable **Vercel Firewall / WAF Rate Limiting** rules at the edge for `/api/admin/auth/login`, `/api/inquiries`, `/api/trip-plans`, and `/api/reviews` (no Redis required; admin logout revocation persists in Supabase `public.revoked_admin_tokens`).
   - *(Recommended)* `DEEPL_API_KEY` or `GOOGLE_TRANSLATE_API_KEY` for official production auto-translation.
2. Confirm **Function Region** matches `vibes-of-egypt-api/vercel.json` (`fra1` Frankfurt) for minimal latency to Egypt/Europe visitors.

### C. GitHub Repository Secrets (Off-Site Encrypted Backups)
1. Add `SUPABASE_DB_URL` (direct PostgreSQL read connection URI with `sslmode=require`).
2. Add `BACKUP_ENCRYPTION_PASSPHRASE` (strong random 32+ char passphrase stored in a password manager).
3. Trigger **Actions → Scheduled Database Backup → Run workflow** once to confirm green execution.

---

## 3. Database Restoration Procedure (Isolated Staging or DR Project)

> **Never execute restoration commands against a live healthy production database without first snapping a fresh backup.**

### Step 1 — Decrypt & Verify Backup Checksum
```bash
sha256sum -c vibes-of-egypt-<TIMESTAMP>.dump.enc.sha256
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 \
  -in vibes-of-egypt-<TIMESTAMP>.dump.enc \
  -out restore.dump
```

### Step 2 — Clean-Room Schema Replay (if restoring into a brand-new database)
```bash
for file in $(ls -1 vibes-of-egypt-api/supabase/migrations/*.sql | sort); do
  psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 -f "$file"
done
```

### Step 3 — Restore Data & Verify Row Counts
```bash
pg_restore --dbname="$TARGET_DB_URL" --data-only --disable-triggers --no-owner --no-acl restore.dump
rm -f restore.dump
```

### Step 4 — Smoke-Test Readiness & Core Endpoints
```bash
curl -sS https://vibesofegypt-api.vercel.app/api/health/ready
curl -sS "https://vibesofegypt-api.vercel.app/api/search?q=egypt&lang=en"
```
Confirm `/api/health/ready` returns HTTP `200` with `"database": "up"` and `"atomicRpcsDeployed": true`.

---

## 4. Quarterly Restore Drill Checklist
- [ ] Download latest encrypted backup artifact from GitHub Actions.
- [ ] Verify SHA-256 checksum and decrypt cleanly.
- [ ] Replay `001`–`010` + `pg_restore` into an isolated staging Supabase project or local Docker `postgres:16-alpine`.
- [ ] Verify row counts across all 15 tables (`destinations` through `notification_outbox`), `anon` email privilege lockdown, and `get_admin_dashboard_stats()`.
- [ ] Record elapsed RTO and sign off in operations log.

---

## 5. Media Orphan Audit Procedure
Run dry-run audit periodically (never deletes by default):
```bash
npm --prefix vibes-of-egypt-api run media:audit-orphans
```
To normalize inconsistent `media_assets.folder` values:
```bash
npm --prefix vibes-of-egypt-api run media:audit-orphans -- --normalize-folders
```
To prune confirmed unreferenced Cloudinary assets (only after reviewing dry-run output):
```bash
npm --prefix vibes-of-egypt-api run media:audit-orphans -- --delete --confirm
```

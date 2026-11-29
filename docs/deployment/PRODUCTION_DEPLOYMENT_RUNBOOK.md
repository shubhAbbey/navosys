# NAVOSYS Production & Staging Deployment Runbook

## 1. Environment Separation & Suggested Domains

| Environment | Frontend Domain | Strapi CMS Domain | Notes |
| --- | --- | --- | --- |
| **Development** | `http://localhost:3000` | `http://localhost:1337` | Local Docker PostgreSQL on `127.0.0.1:5434` (`npm run db:up`) |
| **Staging** | `https://staging.navosys.in` | `https://staging-cms.navosys.in` | Mirrors production TLS, Strapi PostgreSQL schema, and pre-release QA |
| **Production** | `https://navosys.in` | `https://cms.navosys.in` | Strict HSTS, CSP, private Postgres network, automated daily backups |

> All domain names remain configurable via `NEXT_PUBLIC_SITE_URL`, `STRAPI_URL`, `CORS_ALLOWED_ORIGINS`, and Nginx `server_name`.

---

## 2. Environment Secrets & Security Hardening

Never commit `.env`, `apps/web/.env.local`, or `cms/.env`. Provision distinct, cryptographically random secrets per environment:

- **`cms/.env`:** `APP_KEYS` (4 comma-separated keys), `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY`, `DATABASE_PASSWORD`, and `CORS_ALLOWED_ORIGINS=https://navosys.in,https://cms.navosys.in`.
- **`apps/web/.env.local`:** `NEXT_PUBLIC_SITE_URL`, `STRAPI_URL=http://cms:1337` (internal Docker network), `STRAPI_API_TOKEN` (least-privilege token from Strapi Admin), `STRAPI_PREVIEW_SECRET`, `STRAPI_REVALIDATE_SECRET`, optional `SMTP_*` + `LEAD_NOTIFICATION_TO`, and optional cookieless `NEXT_PUBLIC_ANALYTICS_ENDPOINT`.
- **Database Isolation:** `infrastructure/docker/docker-compose.prod.yml` exposes PostgreSQL strictly on the private Docker `internal` bridge network (`expose: "5432"`, never host-bound `ports`).
- **Lead Storage Privacy:** `api::lead.lead` retains zero public Strapi permissions (`seed-p17.ts`); only the Next.js server `POST /api/leads` submits with Bearer `STRAPI_API_TOKEN`.
- **Security Headers:** Next.js sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and production `Strict-Transport-Security` via `apps/web/lib/security/headers.ts` and `apps/web/next.config.ts`.

---

## 3. Reverse Proxy (Nginx), TLS & Container Orchestration

1. Review and adjust server names in `infrastructure/deployment/nginx/navosys.conf`.
2. Obtain initial TLS certificates with Certbot / Let's Encrypt for `navosys.in`, `www.navosys.in`, and `cms.navosys.in` (and `staging.*` on the staging VPS).
3. Build and launch all containers cleanly:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.prod.yml up -d --build
   ```
4. Verify container health and endpoints:
   - `GET https://navosys.in/api/health` → `200 { "ok": true, "status": "ok", "cmsReachable": true }`
   - `GET https://navosys.in/api/health?strict=true` → fails with `503` if Strapi is unreachable
   - `GET https://cms.navosys.in/_health` → `204 No Content`

---

## 4. Persistent Storage, Backups & Restore Drills

- **Persistent Docker Volumes:**
  - `navosys_pgdata` → PostgreSQL 16 database storage (`/var/lib/postgresql/data`)
  - `navosys_cms_uploads` → Strapi Media Library uploaded files (`/app/public/uploads`)
- **Automated Backup (daily cron / systemd timer):**
  ```bash
  BACKUP_DIR=/var/backups/navosys RETENTION_DAYS=14 ./scripts/backup-postgres-and-uploads.sh
  ```
- **Restore & Integrity Verification Drill (test quarterly on staging):**
  ```bash
  ./scripts/restore-postgres-and-uploads.sh /var/backups/navosys/<TIMESTAMP>
  ```

---

## 5. CI/CD Release Workflow & Rollback

1. Run pre-release checks before tagging:
   - `npm --prefix cms run typecheck` (with `--noEmit --incremental false`)
   - `npm --prefix apps/web run lint`
   - `npm --prefix apps/web run typecheck`
   - `npm --prefix apps/web run test`
   - `npm --prefix apps/web run build`
2. Deploy commit/tag to **Staging** (`staging.navosys.in`), run smoke tests on SEO (`/sitemap.xml`, `/robots.txt`), forms (`/api/leads`), and `/api/health?strict=true`.
3. Tag approved release and roll out to **Production**:
   ```bash
   git pull origin main
   docker compose -f infrastructure/docker/docker-compose.prod.yml up -d --build
   ```
4. **Rollback Procedure:**
   - Check out previous stable release tag (`git checkout <previous-tag>`).
   - If schema migrations were forward-incompatible, restore database + uploads via `./scripts/restore-postgres-and-uploads.sh <pre-release-backup>`.
   - Rebuild and restart containers:
     ```bash
     docker compose -f infrastructure/docker/docker-compose.prod.yml up -d --build
     ```
   - Verify `/api/health?strict=true` returns HTTP `200`.

---

## 6. Pre-Launch Checklist

- [ ] `NEXT_PUBLIC_SITE_URL` matches canonical HTTPS domain (`https://navosys.in`).
- [ ] All published CMS pages, services, industries, case studies, and articles verified in `/sitemap.xml`.
- [ ] Draft/test routes excluded from search indexing and `robots.txt`.
- [ ] `STRAPI_API_TOKEN` rotated and scoped cleanly in `apps/web/.env.local`.
- [ ] Lead submission (`POST /api/leads`) verified end-to-end with SMTP App Password / verified domain relay.
- [ ] Lighthouse (Performance, Accessibility, Best Practices, SEO) audited against staging deployment prior to DNS cutover.
- [ ] Backup & restore tested on staging and automated backup schedule active on VPS.

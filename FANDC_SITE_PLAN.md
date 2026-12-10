# FandC (Founders & Coders) — Full-Stack Platform, Login & Admin CMS Plan

> **Owner:** Sairaj M. Nadaf · Solo Founder, **FandC (Founders & Coders)**  
> **Flagship Product #1:** **TERMINUS** (`v0.6.0` — CLI, TUI & VS Code Extension)  
> **Goal:** A production-grade, security-hardened startup website + content platform where visitors explore FandC products, read engineering build logs/blogs, browse versioned docs, and download verified releases—and where the founder logs into `/login` to control **all** products, releases, blog posts, docs, and site settings from `/admin` with zero code redeploys.

---

## 1. Visual & Brand Direction (Zero AI Slop)

Carry forward the exact editorial luxury identity established in `Terminus_landing`:
- **Dual Theme (Persistent Light ↔ Dark Toggle, Zero FOUC):**
  - **Light (Warm Alabaster):** `#F5F1EB` paper canvas, `#ECE6DC` stone, `#FAF8F4` parchment cards, `#171513` espresso ink, `#A8643E` terracotta copper accent.
  - **Dark (Espresso Obsidian):** `#0C0B0A` void canvas, `#151311` stone, `#161412` cards, `#F4EFE8` warm ivory ink, `#C57E56` luminous copper accent.
- **Typography:** Self-hosted `Newsreader` (editorial serif headlines & italics), `Geist` (UI & body), and `Geist Mono` (`tabular-nums` for versions, hashes, timestamps, code blocks, and admin tables).
- **Signature Visual Motif:** `1px` architectural wireframe doodles (isometric planes, orbital arcs, geometric node diagrams) + macOS-chromed dark terminal/policy windows. Never use purple neon gradients, generic SaaS stock illustrations, or emoji feature grids.

---

## 2. Recommended Pragmatic Stack

- **Framework:** Next.js 15 (App Router, TypeScript strict mode, Server Components + Server Actions / Route Handlers)
- **Database:** SQLite / LibSQL via **Drizzle ORM** (runs locally as a single WAL `.db` file with zero external setup; 1-line switch to Turso/Postgres in production)
- **Authentication:** Custom fail-closed session auth (`Argon2id` / `scrypt` password hashing + optional TOTP 2FA, `crypto.randomBytes(32)` session tokens stored SHA-256 hashed in DB, `HttpOnly; Secure; SameSite=Lax` cookies, IP rate limiting)
- **Content Engine:** Markdown / GFM (`remark` + `rehype-pretty-code` / `shiki` + `rehype-sanitize` to eliminate stored XSS) with live split-pane preview in `/admin`
- **Validation:** `zod` schemas enforced on every login, API, upload, and CMS mutation boundary

---

## 3. Target Folder Structure (`/Users/sahil/Desktop/HACKATHON/FandC_site`)

```text
FandC_site/
├── drizzle.config.ts
├── package.json
├── next.config.ts
├── public/
│   ├── fonts/                     # Self-hosted Newsreader, Geist, Geist Mono (.woff2)
│   └── uploads/                   # Release binaries (.vsix, .tgz) & blog assets
├── scripts/
│   └── seed-admin.ts              # Bootstraps founder account & imports TERMINUS v0.6.0 docs/releases
└── src/
    ├── db/
    │   ├── index.ts               # SQLite WAL / LibSQL connection
    │   └── schema.ts              # Drizzle tables (users, sessions, products, releases, posts, docs, media, audit_logs)
    ├── lib/
    │   ├── auth.ts                # Session minting, cookie helpers, Argon2/scrypt, timingSafeEqual, rate-limiter
    │   ├── markdown.ts            # Sanitized GFM + syntax highlighting + TOC extractor
    │   ├── validators.ts          # Strict Zod schemas for every form & API payload
    │   └── audit.ts               # Append-only admin action logger
    ├── middleware.ts              # Protects /admin/* & /api/admin/*, injects CSP & security headers
    ├── components/
    │   ├── layout/                # SiteHeader (with Light/Dark toggle), SiteFooter, Doodles.tsx
    │   ├── markdown/              # CodeBlock (copy button), Callout, TableOfContents
    │   └── admin/                 # AdminSidebar, SplitMarkdownEditor, ReleaseUploader, StatusBadge
    └── app/
        ├── (public)/
        │   ├── page.tsx                         # FandC Studio Home + Featured Products + Latest Build Logs
        │   ├── products/
        │   │   ├── page.tsx                     # All FandC Products catalog
        │   │   └── [slug]/page.tsx              # Dedicated Product Landing (e.g. /products/terminus) + Downloads
        │   ├── blog/
        │   │   ├── page.tsx                     # Engineering Build Logs & Essays (tag filter + search)
        │   │   └── [slug]/page.tsx              # Article view with TOC, reading time, share & next/prev
        │   ├── docs/
        │   │   ├── page.tsx                     # Documentation Hub by Product
        │   │   └── [product]/[...slug]/page.tsx # Versioned Docs & User Guide with sticky sidebar + instant search
        │   ├── changelog/page.tsx               # Unified release stream across all FandC products
        │   └── about/page.tsx                   # FandC Manifesto, Founder Story & Live Commit/Ship Timeline
        ├── login/
        │   └── page.tsx                         # Minimal Luxury Founder Sign-In (/login)
        ├── admin/
        │   ├── layout.tsx                       # Auth-gated Admin Shell + command bar (Cmd+K)
        │   ├── page.tsx                         # Overview Dashboard (counts, downloads, drafts, recent audit log)
        │   ├── products/
        │   │   ├── page.tsx                     # Manage Products (TERMINUS + upcoming FandC tools)
        │   │   └── [id]/page.tsx                # Edit product copy, status, repo links & attach .vsix/.tgz releases
        │   ├── blog/
        │   │   ├── page.tsx                     # Posts table (Draft / Published / Archived, pinned, views)
        │   │   └── [id]/page.tsx                # Split-pane Markdown Editor + live preview + SEO slug/tags
        │   ├── docs/
        │   │   ├── page.tsx                     # Tree organizer (sections, order, product version selector)
        │   │   └── [id]/page.tsx                # Split-pane Docs Editor + sidebar order & parent section
        │   ├── media/page.tsx                   # Upload images, .vsix, .tgz with automatic SHA-256 hash & copy URL
        │   └── settings/page.tsx                # Site settings, announcement banner, password rotation & Audit Log
        └── api/
            ├── auth/{login,logout}/route.ts
            ├── downloads/[releaseId]/route.ts   # Streams .vsix/.tgz, increments download counter & verifies file
            └── admin/{products,releases,posts,docs,media,settings}/route.ts
```

---

## 4. Database Schema Specification (`src/db/schema.ts`)

1. **`users`**: `id`, `email` (unique), `name`, `passwordHash`, `totpSecret` (nullable), `role` (`founder`), `createdAt`
2. **`sessions`**: `id`, `tokenHash` (SHA-256 of cookie token — raw token never stored!), `userId`, `ipAddress`, `userAgent`, `expiresAt`, `createdAt`
3. **`login_attempts`**: `ipAddress`, `email`, `attemptedAt`, `succeeded` (enforces 5 failures / 15 min lockout)
4. **`products`**: `id`, `slug` (`terminus`), `name`, `tagline`, `summary`, `heroMarkdown`, `status` (`live` | `beta` | `in_progress`), `latestVersion`, `repoUrl`, `npmPackage`, `featured` (bool), `sortOrder`, `updatedAt`
5. **`product_releases`**: `id`, `productId`, `version` (`0.6.0`), `channel` (`stable` | `beta`), `changelogMarkdown`, `artifactName` (`terminus-vscode-0.6.0.vsix`), `artifactPath`, `artifactType` (`vsix` | `tgz` | `script` | `binary`), `sizeBytes`, `sha256`, `downloadCount`, `publishedAt`
6. **`posts` (Blog / Build Logs)**: `id`, `slug` (unique), `title`, `excerpt`, `contentMarkdown`, `coverImage`, `category` (`build-log` | `security` | `release` | `manifesto`), `tagsJson`, `status` (`draft` | `published`), `pinned` (bool), `readingTimeMin`, `publishedAt`, `updatedAt`
7. **`doc_pages`**: `id`, `productId`, `version` (`0.6.0`), `section` (`Getting Started` | `CLI Reference` | `Security v2` | `IDE Extension`), `slug` (`quickstart`), `title`, `contentMarkdown`, `sortOrder`, `status` (`draft` | `published`), `updatedAt`
8. **`media_assets`**: `id`, `filename`, `storagePath`, `mimeType`, `sizeBytes`, `sha256`, `uploadedAt`
9. **`site_settings`**: `key` (PK — e.g. `announcement_bar`, `hero_headline`, `social_links`, `founder_bio`), `valueJson`, `updatedAt`
10. **`audit_logs`**: `id`, `actorId`, `action` (`LOGIN_OK`, `LOGIN_FAIL`, `POST_PUBLISH`, `RELEASE_UPLOAD`, `DOC_UPDATE`), `targetType`, `targetId`, `metadataJson`, `ipAddress`, `createdAt`

---

## 5. `/login` & `/admin` UX + Security Spec

### A. Login Page (`/login`)
- **Design:** Minimal centered card on the warm alabaster / obsidian canvas with a subtle geometric wireframe doodle watermark, FandC monogram, email + password inputs (`>=44px` targets), optional 2FA code step, clear inline error state (generic *"Invalid credentials"* — never leaks whether the email exists), and `"← Back to FandC"`.
- **Security Invariants (Non-Negotiable):**
  - Fail closed on startup if `AUTH_SECRET` or `ADMIN_PASSWORD_HASH` / seed is missing.
  - Hash passwords with `node:crypto` `scryptSync` (cost `N=16384, r=8, p=1`, 16-byte random salt) or Argon2id, compared strictly via `timingSafeEqual`.
  - Session cookies: `HttpOnly; SameSite=Lax; Path=/; Max-Age=604800` (`Secure` in production), CSRF Origin/Host header verification on every `POST`/`PUT`/`DELETE`.
  - Rate limit: max 5 failed attempts per 15 minutes per IP, logged to `audit_logs`.

### B. Admin Control Center (`/admin`)
- **Persistent Left Rail:** `Overview`, `Products & Releases`, `Blog / Build Logs`, `Documentation`, `Media & Binaries`, `Settings & Audit`, plus quick `"View Live Site ↗"`, Light/Dark toggle, and `"Sign Out"`.
- **Overview (`/admin`):** Total downloads across `.vsix` & `.tgz`, published posts vs drafts, doc pages count, quick `"New Build Log"` / `"Upload Release"` actions, and live security `audit_logs` feed.
- **Split-Pane Markdown Studio (Blog & Docs):**
  - Left pane: Monospace Markdown editor with toolbar shortcuts (headings, code block, table, callout, insert uploaded media/file link) + `Cmd+S` instant save.
  - Right pane: Pixel-accurate live preview using the exact public `Newsreader` + `Geist` + `Geist Mono` typography.
  - Status bar: `Draft` ↔ `Published` toggle, URL slug editor, SEO description, tags, and instant cache revalidation (`revalidatePath`) on publish.
- **Product & Release Uploader (`/admin/products/[id]`):**
  - Drag-and-drop `.vsix` / `.tgz` / `.sh` upload that streams to disk, computes **real SHA-256** and byte size automatically, creates a `product_releases` record, and immediately updates the public download page and checksum display.

---

## 6. Phased Implementation Plan

1. **Phase 1 — Project Bootstrap & Design System:** Scaffold `/Users/sahil/Desktop/HACKATHON/FandC_site`, copy self-hosted `Newsreader`, `Geist`, and `Geist Mono` fonts from `Terminus_landing`, configure Light/Dark CSS tokens, architectural SVG doodles, header, and footer.
2. **Phase 2 — Database & Seed Migration:** Set up Drizzle + SQLite WAL schema and `scripts/seed-admin.ts` that seeds the founder account + imports **TERMINUS `v0.6.0`** (product page, `.vsix` & `.tgz` releases with SHA-256 hashes, full User Guide, CLI/Security v2 Docs, and initial FandC founder build-log post).
3. **Phase 3 — Hardened Auth & `/login`:** Implement `scrypt` + `timingSafeEqual` auth, hashed DB sessions, rate limiting, CSRF check, security headers middleware, `audit_logs`, and the luxury `/login` page.
4. **Phase 4 — Admin CMS (`/admin`):** Build Overview dashboard, Products & Release `.vsix`/`.tgz` SHA-256 uploader, Split-Pane Blog Studio, Hierarchical Docs Manager, Media Vault, and Settings/Audit view.
5. **Phase 5 — Public FandC Site:** Build FandC Home (`/`), Products catalog & `/products/terminus`, `/blog` & `/blog/[slug]`, `/docs` & `/docs/[product]/[...slug]` with live search, `/changelog`, and `/about` — all reading live from SQLite so every `/admin` edit reflects immediately.
6. **Phase 6 — Security & Browser QA Verification:** Run SAST checks, auth boundary tests (unauthenticated `/admin` & `/api/admin` must fail closed with `401`/`302`), and headless browser QA across desktop & mobile in both Light and Dark themes.

---

## 7. Copy-Paste Master Prompt to Start Execution

Copy and paste the prompt below to start building the entire **FandC** platform immediately:

```text
Build the complete FandC (Founders & Coders) startup website, hardened founder /login, and full /admin CMS at /Users/sahil/Desktop/HACKATHON/FandC_site following /Users/sahil/Desktop/HACKATHON/Terminus_landing/FANDC_SITE_PLAN.md end to end.

Requirements:
1. Aesthetic & Craft:
   - Reuse the self-hosted Newsreader, Geist, and Geist Mono fonts and brand assets from /Users/sahil/Desktop/HACKATHON/Terminus_landing/src/assets/.
   - Implement the exact Warm Alabaster (#F5F1EB / #171513 / #A8643E) <-> Deep Espresso Dark (#0C0B0A / #F4EFE8 / #C57E56) persistent theme toggle with zero FOUC, 1px architectural wireframe SVG doodles, tabular-nums, and zero generic AI-slop gradients or emoji grids.

2. Stack & Database (Local-First, Production-Ready):
   - Next.js (App Router, strict TypeScript) + SQLite WAL (better-sqlite3 or bun/node sqlite with Drizzle ORM) + Zod validation on every route/action boundary.
   - Create scripts/seed-admin.ts to seed:
     a) Founder admin account from env (ADMIN_EMAIL, ADMIN_PASSWORD — hashed with scrypt + random salt, never stored plaintext).
     b) Flagship Product #1: TERMINUS v0.6.0, importing its real .vsix and .tgz artifacts (with computed SHA-256 checksums and tracked download endpoint), full User Guide, CLI/Security v2 Documentation pages, changelog entries, and an inaugural FandC founder build-log post ("The start, with no ending").

3. Security-First /login & Middleware:
   - Build /login with minimal editorial luxury styling.
   - Enforce scrypt + crypto.timingSafeEqual password checks, SHA-256 hashed session tokens in SQLite, HttpOnly + SameSite=Lax cookies, CSRF Origin verification on all mutations, IP/email brute-force rate limiting (5 failed attempts / 15m), CSP/nosniff/X-Frame-Options headers, and append-only audit_logs for every login and admin mutation.
   - Unauthenticated requests to /admin/* must redirect to /login, and unauthenticated /api/admin/* calls must return 401 JSON.

4. Full /admin Control Center:
   - /admin: Overview metrics (downloads, published/draft posts, docs count, recent audit logs).
   - /admin/products & /admin/products/[id]: Create/edit FandC products, toggle status (live/beta/in_progress), and upload release binaries (.vsix, .tgz, .sh) with automatic SHA-256 & file-size calculation.
   - /admin/blog & /admin/blog/[id]: Create/edit/delete/publish build logs & blog posts with a live split-pane sanitized Markdown editor, Cmd+S save, tags, category, and pin toggle.
   - /admin/docs & /admin/docs/[id]: Create/edit/reorder versioned product documentation pages by product and section with live Markdown preview.
   - /admin/media & /admin/settings: Asset manager (with SHA-256 & one-click URL copy), global site announcement/settings editor, password change, and security audit log viewer.

5. Public Pages (Driven Live from DB):
   - / (FandC Studio hero, philosophy, featured TERMINUS showcase, latest build logs, architecture doodles)
   - /products and /products/[slug] (full product landing + verified SHA-256 downloads)
   - /blog and /blog/[slug] (tag filters, search, reading time, TOC)
   - /docs and /docs/[product]/[...slug] (product/version switcher, sticky sidebar tree, instant search)
   - /changelog and /about (Sairaj M. Nadaf · Solo Founder of FandC story + real timeline)

6. Verification:
   - Run seed script, typecheck, build, security/auth boundary tests (verify unauthenticated /api/admin/* returns 401, XSS payloads in Markdown are sanitized, and admin CRUD updates public pages immediately), and headless browser QA across desktop and mobile in both light and dark modes.
```

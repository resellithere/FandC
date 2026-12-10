# FandC (Founders & Coders) — Platform, Login & Admin CMS

Local-first startup website, verified binary distribution hub, and hardened founder CMS built for **FandC (Founders & Coders)** by **Sairaj M. Nadaf**, showcasing **TERMINUS v0.6.0**.

## Stack

- **Next.js 15** (App Router, strict TypeScript, Server Components + Route Handlers)
- **SQLite WAL + Drizzle ORM** (`./data/fandc.db`)
- **Hardened Session Auth** (`node:crypto` `scryptSync` + `timingSafeEqual`, SHA-256 hashed session tokens in SQLite, HMAC-SHA256 signed `HttpOnly; SameSite=Lax` cookies, CSRF `Origin` checks, 5-attempt/15m lockout, append-only `audit_logs`)
- **Sanitized Markdown Engine** (`remark-gfm` + `rehype-slug` + `rehype-sanitize`)
- **Editorial Design System** — Self-hosted `Newsreader`, `Geist`, and `Geist Mono`, persistent Warm Alabaster (`#F5F1EB`) ↔ Deep Espresso (`#0C0B0A`) theme toggle with zero FOUC, and `1px` architectural wireframe SVGs.

## Quickstart

1. Copy `.env.example` to `.env.local` and set strong `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
2. Seed the founder account and TERMINUS `v0.6.0` releases/docs/build logs:
   ```bash
   npm run seed
   ```
3. Run development or production server:
   ```bash
   npm run dev
   # or
   npm run build && npm start
   ```
4. Verify security boundaries, XSS sanitization, and CRUD live updates:
   ```bash
   npm run test:security
   ```

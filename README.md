# FandC (Founders & Coders) — Platform, Login & Admin CMS

Local-first and Vercel-ready startup website, verified binary distribution hub, and hardened founder CMS built for **FandC (Founders & Coders)** by **Sairaj M. Nadaf**, showcasing **TERMINUS v0.6.0**.

## Stack

- **Next.js 15** (App Router, strict TypeScript, Server Components + Route Handlers)
- **SQLite WAL + Drizzle ORM** (`./data/fandc.db` locally; `/tmp/fandc.db` with automatic cold-start bootstrap on Vercel Serverless)
- **Hardened Session Auth** (`node:crypto` `scryptSync` + `timingSafeEqual`, SHA-256 hashed session tokens in SQLite, HMAC-SHA256 signed `HttpOnly; SameSite=Lax` cookies, CSRF `Origin` checks, 5-attempt/15m lockout, append-only `audit_logs`)
- **Sanitized Markdown Engine** (`remark-gfm` + `rehype-slug` + `rehype-sanitize`)
- **Editorial Design System** — Self-hosted `Newsreader`, `Geist`, and `Geist Mono`, persistent Warm Alabaster (`#F5F1EB`) ↔ Deep Espresso (`#0C0B0A`) theme toggle with zero FOUC, and `1px` architectural wireframe SVGs.

## Local Quickstart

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

## Deploying to Vercel

This repository includes [vercel.json](./vercel.json), [.vercelignore](./.vercelignore), and Next.js serverless file-tracing configuration in [next.config.ts](./next.config.ts):

1. Import the repository into Vercel (or run `npx vercel`).
2. Add three Environment Variables in **Vercel Project Settings → Environment Variables**:
   - `AUTH_SECRET` — 64-character random hex string (`openssl rand -hex 32`)
   - `ADMIN_EMAIL` — Founder sign-in email (e.g. `sairaj@fandc.dev`)
   - `ADMIN_PASSWORD` — Strong founder passphrase (`>= 12` characters)
3. Deploy (`npx vercel --prod` or push to `main`). On Vercel (`VERCEL=1`), the platform automatically initializes `/tmp/fandc.db`, seeds TERMINUS `v0.6.0` releases/docs/build logs + your hashed founder account on cold start, and stores runtime binary uploads in `/tmp/fandc-uploads` (Note: `/tmp` is ephemeral across serverless container recycling; switch Drizzle to Turso/LibSQL + Vercel Blob if cross-instance runtime persistence is needed).

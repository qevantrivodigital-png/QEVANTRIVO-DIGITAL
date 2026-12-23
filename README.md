# QEVANTRIVO — Website + Private Admin Dashboard

Full-stack Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · Framer Motion · PostgreSQL.

* **Public website** `/` — hero, about, 5 services, why choose, portfolio, process, inquiry form, FAQ, CTA, footer, `/privacy`, `/terms`.
* **Private admin** `/admin` — overview, inquiries, clients, projects, services, portfolio, FAQ, website content, contact settings, admin settings.
* Everything in the dashboard is backed by the database. Public content is read live from it (no rebuild needed).

## 1. Quick start

```bash
npm install
cp .env.example .env          # then edit it (see below)
docker compose up -d          # optional: local Postgres (or point DATABASE_URL at your own)
npm run db:setup              # creates tables, seeds the 5 services + default FAQs, creates the admin
npm run dev                   # http://localhost:3000   · admin: http://localhost:3000/admin
```

Required in `.env`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `APP_URL` | Public URL (used for password-reset links, SEO) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | **One-time** admin bootstrap read by `npm run db:seed` (min. 10 chars). Remove the password from `.env` afterwards. No credentials exist in source code and there is no public registration. |

Production: `npm run build && npm start` behind HTTPS. Set `TRUST_PROXY=true` if a reverse proxy sets `x-forwarded-for` (needed for correct per-IP rate limiting).

### Using Supabase
Schema, services, FAQs and RLS are already applied to the `qevantrivo` project. You only need to connect the app:
1. Supabase Dashboard → **Connect** → copy the **Session pooler** connection string into `DATABASE_URL` (use your database password).
2. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then run `npm run db:seed` once to create the admin (safe to re-run; it never overwrites data).
3. `npm run dev`.
All tables have Row Level Security enabled with no policies, so Supabase's public API keys cannot read or write them. Only this server (direct Postgres role) can.

## 2. Optional integrations (honest by design)

Email is **off until you configure it**. Without `SMTP_*`:
* the inquiry form still saves everything to the database and the admin gets an in-dashboard notification;
* the "Email reply" box on an inquiry explains it is disabled and **nothing is reported as sent**;
* "Forgot password" writes the reset link to the **server log** (never to the browser). Set SMTP to receive it by email.

To enable: fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (and `SMTP_SECURE=true` for port 465).
WhatsApp: the dashboard offers click-to-chat links (`wa.me`) that open WhatsApp on *your* device. No message is ever sent automatically.

## 3. Security summary

* Server-side sessions: random 256-bit token in an **HttpOnly, SameSite=Lax** cookie (Secure in production); only a SHA-256 hash is stored; 7-day expiry; logout and "sign out other devices".
* Passwords hashed with bcrypt (cost 12); strength rules on change/reset; reset tokens are single-use, 30 min.
* Login rate limit: 8 failures / 15 min per IP and per email (Postgres-backed, works across instances). Inquiry form: honeypot, minimum fill time, 5/hour & 15/day per IP.
* `middleware.ts` redirects anonymous `/admin/*` requests; **every** admin page and API route re-validates the session on the server. Mutations also check the request `Origin`.
* All SQL is parameterised; all input validated with Zod; uploads are sniffed by magic number (PNG/JPEG/WebP only, 4 MB) and stored in Postgres; unpublished images are not publicly reachable.
* Security headers, `noindex` on `/admin`, `robots.txt` disallows `/admin` and `/api`.

## 4. Where things live

```
db/schema.sql            database schema        scripts/seed.ts   seed + admin bootstrap
src/lib/                 db, auth, rate limit, mail, schemas, settings
src/app/api/             public + admin REST endpoints
src/app/admin/           login / forgot / reset + (dash) protected pages
src/components/site/     public website sections & animations
src/components/admin/    dashboard shell and UI kit
public/brand/            QEVANTRIVO logo files (transparent PNG)
```

Design tokens (solid colours only — no gradients anywhere) are in `tailwind.config.ts`.
Animations use Framer Motion + CSS, and respect `prefers-reduced-motion`.

## 5. Deploying

Any Node 20+ host with PostgreSQL (VPS, Render, Railway, Fly, etc.). Run `npm run db:migrate` on deploy; it is idempotent.
Because images are stored in Postgres, no file storage volume is required. For very image-heavy portfolios, switch `src/app/api/admin/upload` to S3/R2.

## 6. Notes / limitations

* The legal pages are generic templates — have them reviewed before launch.
* Contact details and social links stay hidden until you enter them under **Contact Settings**.
* Fonts use a system/Inter stack (no external font request).


## Team module

- Admin: **Team** in the sidebar (`/admin/team`): add, edit, publish/unpublish, reorder, delete, leader toggle, photo upload, search and filters.
- Website: an **Our Team** section (leaders first) appears only when at least one member is published. Heading and text are editable in **Website Content**.
- Each published member has a profile page at `/team/<slug>` (SEO metadata, `Person` JSON-LD, sitemap entry). Empty blocks are hidden; skill bars show only when a level was entered.
- Draft members, their photos and `internal_notes` are never public.
- Database: `db/team.sql` (also included in `db/schema.sql`) creates the `team_profile*` tables with RLS. Run `npm run migrate` on an existing database to add them.
- Note: if your Supabase project already contains older `team_members`, `team_member_projects` or `team_feedback` tables, this app does not use or modify them.


## Project Showcase, Registrations & Reviews

- **Admin:** *Project Showcase* (draft / publish / archive / delete with confirmation, preview, gallery, features, tech specs, delivery, optional starting price), *Registrations* (search, filters, status, assignment, internal notes, client-visible replies) and *Reviews* (approve, reject, edit, publish).
- **Public:** `/projects` (search, filters, sorting, pagination, no page reloads) and `/projects/<slug>` (architecture, delivery, features, gallery, benefits, verified reviews, registration). Drafts and archived projects are never public (pages, images, sitemap).
- **Client accounts:** Google sign-in at `/login`. The ID token is verified on the server (signature, issuer, audience, expiry, verified email). Dashboard at `/account`.
- **Honest statistics:** client counts, completed deliveries, active projects and ratings are computed from real registrations and approved reviews. Nothing is typed in by hand. Reviews require a completed registration (one per registration) and admin approval.
- **Setup:** create an OAuth *Web* client in Google Cloud Console, add your site URL under *Authorised JavaScript origins*, then set `GOOGLE_CLIENT_ID` in `.env`. Without it, the login page says Google sign-in is not configured and registration stays unavailable.
- **Database:** `db/showcase.sql` (also in `db/schema.sql`) adds new tables only (`showcase_*`, `client_*`, `registration_*`), all with RLS and no policies. Existing tables and data are not modified. Apply with `npm run migrate`.
- Reference images in registrations are private (PNG/JPEG/WebP only, 4 MB).

## Admin panel redesign (dark enterprise UI)

- Dark theme is applied only inside `/admin` (`.admin-dark` in `globals.css`, colours are CSS variables). The public site palette is unchanged; the showcase preview uses `.theme-public`.
- Grouped, collapsible sidebar with live badges (`/api/admin/nav-counts`), breadcrumbs, **Ctrl/Cmd+K** command palette, notification centre, profile menu, mobile drawer. Respects `prefers-reduced-motion`.
- New pages: Analytics, Media Library, SEO Management, Notifications, Activity Logs, Security Center.
- Charts are hand-built SVG (no new dependency) and lazy-loaded. All numbers come from real records; no revenue card because no payment data exists.
- **No database changes.** Image alt text (`media_alt`) and SEO overrides (`seo`) are stored in the existing `settings` table.
- Not built (would need new data/backend): Reports, Email Management, Client Messages, Project Categories, Admin Accounts. The activity log only stores text + time.
- Admin login is email + password. There is no Firebase / Google admin sign-in / Supabase SDK in this codebase.

## Client portal (Smart Client Portal)

Signed-in clients (existing Google sign-in + `qv_client_session`; no second auth system) get a dashboard at `/account`:
Home analytics, My Projects, per-project Workspace (overview, milestones, tasks, activity, files, messages), Invoices (+ printable PDF), Subscription, Messages, Files, Book a Call, Support Center, Notifications and Settings.

- **Database:** `db/portal.sql` (also appended to `db/schema.sql`) adds tables: `registration_details`, `registration_milestones`, `registration_tasks`, `registration_files`, `portal_messages`, `client_notifications`, `client_profiles`, `invoices`, `client_subscriptions`, `meetings`. Idempotent, additive, RLS on. Run `npm run migrate` to apply. Existing tables are untouched.
- **Admin side:** registration → "Manage client portal" (`/admin/portal/[id]`), plus `/admin/billing`, `/admin/meetings` (availability + confirm), `/admin/support`.
- **Security:** every client query is filtered by the session's account id in SQL; files are served only through ownership-checked APIs; internal notes are never exposed; uploads are type-sniffed (PDF/PNG/JPEG/WebP, 5 MB).
- **Payments:** no payment provider is connected. Invoices are created by an admin and marked *Paid* manually; "Overdue" is computed from the due date.
- **Styling:** the portal theme lives in `src/app/account/(portal)/portal.css`. It is the only place CSS gradients are used (requested for the analytics cards).

## Pricing & Offers

- **Public pages:** `/pricing` and `/offers` (linked in the header and footer navigation). Visitors can filter by service with `?service=<slug>`; plans and live offers are grouped per service.
- **Admin:** *Pricing Plans*, *Offers* and *Plan Requests* under Business Management. Plans and offers have draft / published / archived status; offers can have start and end dates, a code, terms and a percent or fixed discount. An offer discounts a plan's displayed price only when it is explicitly linked to that plan.
- **Registration:** a client registers for a plan or offer from the public pages. It requires the existing Google client sign-in (identity and email come from the server session, never from the form). The request appears in *Admin → Plan Requests*, where the status (New, Contacted, In Discussion, Converted, Closed) and an internal note can be set; the client sees the status in their portal (never the internal note) and gets an in-portal notification.
- **Database:** tables `pricing_plans`, `offers`, `plan_registrations` live in `db/pricing.sql` (also in `db/schema.sql`); run `npm run migrate`. **No sample data is inserted**, so the pages show empty states until you publish plans in the admin.
- Email/WhatsApp notifications are not sent; notifications are in-portal only. Final scope and price are always confirmed by the team.

## AI Project Assistant

A floating chat widget (public pages only; lazy-loaded) that guides a visitor through six service journeys, recommends published pricing packages and live offers from the database, and registers the project.

- **Flow:** service → business → features (multi-select) → budget → timeline → follow-ups → confirm (editable) → package recommendation → "Your Project Plan Is Ready" → **Register This Project**. Free-text questions (offers, prices, services, reviews, FAQs, confusion, "talk to a person") are answered from published records only. English and Roman Urdu are supported.
- **Nothing is invented:** prices, offers and reviews are read from `pricing_plans`, `offers`, `showcase_reviews` and `faqs` (published / live only). Budget ranges, delivery estimates and questions are admin-managed (none are pre-filled). The optional LLM (`ANTHROPIC_API_KEY`, model via `AI_MODEL`) only rephrases answers to free-text questions from the retrieved records; replies that contain a figure not present in those records are discarded. Without a key everything still works with the rule-based engine.
- **Registration:** requires the existing Google client sign-in (the conversation is kept and resumed after login). It reuses `plan_registrations` (shown in *Admin → Plan Requests*, flagged by `conversation_id`) and the client's portal.
- **Human handover:** with the client's consent an escalation is created, the admin is notified, and from *Admin → AI Project Assistant → Conversations* the team can take over, reply, send/approve/reject custom offers, and resolve. Only **approved** custom offers are ever shown to the client; the AI stays silent while a person is handling the chat.
- **Admin:** AI Overview, Conversations, Service & Pricing Config (services, features, questions, budgets, delivery estimates), AI Settings (name, welcome, personality, language, limits, keywords, availability), Lead & Conversion Analytics. All figures come from real records.
- **Database:** `db/assistant.sql` (also in `db/schema.sql`) adds `ai_conversations`, `ai_messages`, `ai_escalations`, `ai_custom_offers` (RLS on, no policies) and an additive `plan_registrations.conversation_id`. Settings reuse the `settings` table. Run `npm run migrate`. No data is seeded. **Applied to the local database only; Supabase has not been touched.**
- **Security:** conversations are bound to an HttpOnly session token or the owning signed-in account (never a client-supplied id); all mutations check Origin; rate limits per IP and conversation; admin routes use the server-side admin session; no secrets reach the browser.


## SEO (Master SEO implementation)
* **Pages:** new `/services/[slug]` pages (one per visible service) with Service, WebPage and BreadcrumbList JSON-LD. Home has Organization, WebSite, WebPage. Projects have WebPage, BreadcrumbList, CreativeWork (rating only from real approved reviews). Team profiles have ProfilePage, Person, BreadcrumbList.
* **Shared helpers:** `src/lib/site.ts` (canonical, Open Graph, Twitter via `pageMeta`), `src/components/site/JsonLd.tsx`, `Breadcrumbs.tsx`, `src/lib/service-seo.ts` (service page copy).
* **Technical:** dynamic `sitemap.xml` (published, indexable URLs only, real `lastmod`), `robots.txt` (public images allowed, admin/account/login/private API blocked), `X-Robots-Tag: noindex` on admin, account, login and API (public media excluded), correct HTTP 404 for unknown project/team/service slugs.
* **Admin SEO fields:** projects (title, description, keywords, canonical, OG image, noindex), team (alt text, title, description, noindex), services (title, description, keywords, noindex). Run `npm run migrate` to apply `db/seo.sql` (additive, nullable columns).
* **GA4:** optional, consent-based (`NEXT_PUBLIC_GA_MEASUREMENT_ID`). See `docs/SEO-SETUP.md` for Search Console and GA4 steps.
* Original logos are kept in `design-assets/` (the site serves optimized copies from `public/brand`).


## Smart Project Collaboration Hub
A deliverable, review and approval workflow built on top of the client portal milestones.
1. Admin sets up the project and milestones (Admin, Client portal, Milestones).
2. Client follows live progress in the portal (Project, Deliverables tab: "x of n milestones approved", timeline).
3. Admin submits a deliverable for a milestone (Admin, Client portal, Deliverables tab): title, note and up to 5 files. The client is notified.
4. Client approves, or requests changes with a comment (required).
5. Admin sees the feedback (Admin, Collaboration Hub queue, nav badge for revision requests), fixes the work and submits the next version (v2, v3). Old versions stay visible.
6. When every milestone is approved the admin presses **Complete project**. Final files (added any time under "Final files") are released to the client only after that.

* **Database:** `db/hub.sql` (also appended to `db/schema.sql`, run `npm run migrate`): tables `milestone_deliverables`, `deliverable_files`, `project_activity`; additive columns `registration_milestones.review_status/approved_at` and `registration_files.is_final`. Nothing existing is changed or removed.
* **Security:** all client actions check project ownership in SQL, all admin actions use the admin session and CSRF/origin checks, files are validated by content (PDF/PNG/JPEG/WebP, 5 MB), stale versions cannot be reviewed twice, and final files are not downloadable or listed until the project is Completed. Internal admin notes are never part of the timeline.
* **Notifications:** in-portal notifications for both sides. No email is sent by this feature.
* **APIs:** `/api/admin/hub`, `/api/admin/hub/[id]` (+ `/deliverables`, `/final-files`, `/complete`, `/files/[id]`), `/api/account/hub/[id]/review`.

## Team Member Portal & Employee Dashboard

Private employee area at `/team/*` (login, onboarding, dashboard, tasks, projects, messages, files, attendance, performance, notifications, profile, settings) plus **Team Management** in the admin sidebar (`/admin/team-hub`).

**Flow:** admin adds a member -> a single-use invitation link is shown to copy (72 h, only its SHA-256 hash is stored; email is sent only if SMTP is configured) -> member sets a password and completes their profile (status *Profile Incomplete*) -> *Pending Approval* -> admin approves/rejects -> *Approved* members use the portal. Suspended/rejected/archived members cannot sign in and all their sessions are revoked.

**Security:** bcrypt passwords, server-side sessions (`qv_team_session`, httpOnly), login rate limiting, per-request status check, CSRF origin check, ownership checks on every task/project/file/message, private files (content-sniffed PDF/PNG/JPEG/WebP/ZIP/DOCX/XLSX/PPTX, 8 MB) served only through authenticated APIs, internal admin notes never sent to members, role/permission/status editable by admins only.

**Roles:** *Member* (own tasks/projects only) and *Team Lead* (also read-only teammate task status inside shared projects). Permission flags: see client name, project discussions.

**Database:** `db/team-portal.sql` (also appended to `db/schema.sql`) is additive: new `team_*` tables, new columns on `registration_tasks`, and a wider task status check. It was applied to the LOCAL database only. **Supabase has not been touched** - review the file and run `npm run migrate` (or apply it yourself) when you approve.

**Tasks** reuse `registration_tasks`: Pending -> Accepted -> In Progress -> Under Review -> Revision Required -> Completed. Only an admin review can set *Completed*. Each submission is a new versioned deliverable.

The portal uses its own stylesheet `src/app/team/team-portal.css`; `/team/login|forgot|reset|onboarding|dashboard|...` are reserved and cannot be used as public team-profile slugs. Private routes are `noindex`, disallowed in `robots.txt`, and hide the AI widget and analytics.

## AI Smart Workforce & Project Intelligence

One integrated feature connecting Admin, Team Member and Client. It reuses the existing three sessions (admin, team, client); no second auth system.

**Admin** (sidebar group "AI Workforce"): Workforce Command Center (`/admin/workforce`), AI Task Assignment (`/assign`; AI only *recommends*, an admin must approve), Project Intelligence (`/projects`; health + admin-approved client summaries), Employee Analytics (`/employees`; leave, capacity), Communication Insights (`/communication`).
**Team member**: `/team/workspace` (overview, AI assistant, daily planner, productivity, task intelligence, communication insights).
**Client**: "AI Assistant" tab inside a project (published progress updates + project-only assistant).

**How it works.** Health (On Track / Needs Attention / At Risk / Delayed / Completed), workload, recommendations and plans are computed by documented rules from recorded tasks, milestones and dates (`src/lib/workforce.ts`). The assistants (`src/lib/workforce-ai.ts`) answer from server-side, role-scoped queries. If `ANTHROPIC_API_KEY` is set (optionally `AI_MODEL`), Claude only rephrases those facts; replies containing numbers not in the facts are discarded. Without a key everything works rule-based. Predictions and estimates are labelled. AI never changes assignments or deadlines; it never sees raw SQL or credentials; questions are sanitized, prompt-injection attempts are flagged and audited (`ai_workforce_logs`), and each user is limited to 40 AI requests/hour. No keystroke/screen monitoring.

**Database.** `db/workforce.sql` (also appended to `db/schema.sql`) is idempotent and was applied to the LOCAL database only. Supabase has NOT been modified. Review the file, then run `npm run db:migrate` against your target database when you approve.

**Not implemented / limits.** Claude API path needs your key (not exercised in tests). Email/WhatsApp are not sent (SMTP not configured). No streaming responses. No `lint`/`test` npm scripts exist in the project; `npm run typecheck` and `next build` pass.

## Google sign-in for Admin, Team Member and Client + Admin Management

- **One Google endpoint** (`POST /api/auth/google`). The role is decided on the server from the database, never from the browser: (1) email is an *Active* row in `admins` → admin session; (2) email belongs to an *Approved* team account → team session; (3) anyone else → client. `intent` (`admin`/`team`) sent by `/admin/login` and `/team/login` can only make the check stricter: a non-authorized Google account gets 403 and no session or client account is created. Nobody can choose or promote themselves to admin.
- **Primary Admin.** The first admin (seeded from `ADMIN_EMAIL`, or the oldest admin row when migrating) is marked `is_primary`. Set `ADMIN_EMAIL` to the owner's real **Google** email. The Google account id (`sub`) is bound on the first Google sign-in and must match afterwards. A DB trigger prevents the Primary Admin from being deleted, revoked or demoted, and a unique index allows only one primary.
- **Admin Management** (`/admin/admins`, Primary Admin only, enforced in the API): add an admin by Google email, revoke (signs them out immediately), restore, remove, change the Primary Admin's Google email (password required), and view the permission audit log (`admin_audit`). No email is sent automatically; tell the person to sign in with that Google account.
- Password admin login is kept (revoked admins cannot use it). New admins have no usable password.
- **Config:** `GOOGLE_CLIENT_ID` only (public by design). No OAuth client secret is used or stored. In Google Cloud add your site origin under "Authorized JavaScript origins".
- **DB:** `db/google-roles.sql` (idempotent, also appended to `db/schema.sql`). Applied to the LOCAL database only; run `npm run db:migrate` on your target DB after review.
- **Header:** one shared `Navbar` (landing) / `SiteHeader` wrapper (all other public pages): "Explore" dropdown (Projects, Offers, Pricing) and "Get Started" (→ `/login`). `/login` renders without header or footer. Team cards use a count-independent centered flex grid.

## Performance & database optimisation

- **Public-content cache** (`src/lib/cache.ts`): site content, services, FAQs, portfolio, team cards, SEO settings and showcase facets are cached on the server with `unstable_cache` (tag `public-content`, 120 s safety TTL). Every successful non-GET admin API call invalidates the tag (`admin()` in `lib/api.ts`), so admin edits show on the public site immediately. Only public, already-published content is cached; nothing per-user or private is ever cached. DB errors are never cached (fallback defaults are served uncached). Changes made directly in SQL (bypassing the admin API) appear after the TTL.
- **Media** (`/api/media/[id]`): authorisation is still checked on every request, but the image bytes are read only when needed; ETag + `If-None-Match` → 304; `Cache-Control: public, max-age=300, stale-while-revalidate=3600`. Unpublished media returns 404.
- **Brand assets** (`/brand/*`) are cached for 7 days.
- **Indexes** — `db/performance.sql` (idempotent, additive only: notifications, activity, active inquiries, showcase registrations). Also appended to `db/schema.sql`. It was applied to the LOCAL Postgres only; Supabase has not been touched — review it, then run `npm run db:migrate`.
- **Payload fixes**: `/api/admin/invoices` no longer returns every client/registration (the billing form uses a debounced picker via `/api/admin/invoices/options`, ≤30 matches); `/api/admin/workforce/projects` accepts `limit` (default 100, max 500) and returns `total`.
- Not done / known limits: `ILIKE '%q%'` searches would need `pg_trgm` (not added); polling intervals are unchanged; Lighthouse CLI was not run (Playwright metrics were used instead).

## Website Control Center (CMS)

Admin → **Website Control** gives the owner a no-code way to run the whole site:

| Area | Where | What it does |
|---|---|---|
| Overview | `/admin/website` | Real counts (pages, services, menus, subscribers) and quick actions |
| Pages | `/admin/website/pages` | Page builder: 19 section types, drag-and-drop, desktop/tablet/mobile preview, draft / publish / unpublish / duplicate / archive / restore, revision history |
| Navigation | `/admin/website/navigation` | Header, footer, mobile and sidebar menus, dropdowns, 3 levels, drag-and-drop. Links to unpublished pages/services or switched-off modules hide themselves |
| Homepage | `/admin/website/homepage` | Reorder, hide (all / mobile / desktop) and add custom sections |
| Services | `/admin/services` | Unlimited services; delete is blocked while inquiries, projects, plans, offers, etc. use it; built-in five cannot be deleted |
| Appearance | `/admin/website/appearance` | Colour presets/hex colours (contrast-checked), font, button/card roundness, page width, motion |
| AI Knowledge | `/admin/ai/knowledge` | What the chatbot may know. Published services/packages/offers/FAQs/portfolio/reviews sync automatically; add policies/Q&A; enable/disable; preview answers; sync history incl. failures; rebuild |
| SEO Center | `/admin/website/seo` | Metadata health report, duplicate detection, broken internal links, redirects, robots.txt + sitemap rules, structured-data coverage |
| Media | `/admin/media` | Rename, alt text, replace (keeps the same ID everywhere), usage tracking across pages/services/team/showcase/settings, in-use files cannot be deleted |
| Features | `/admin/website/features` | Registry of real modules; Projects, Pricing and Offers can be hidden |
| Privacy & Terms | `/admin/website/legal` | Edit legal text (empty = built-in template) |
| Website analytics | `/admin/website/traffic` | First-party, cookie-less page-view counts (no IP/UA stored, honours DNT/GPC) |
| Change history | `/admin/website/history` | Who changed what, when, previous/new value (secrets redacted) |

### Database files (reviewed, not auto-run on Supabase)
`db/cms.sql`, `db/cms-services.sql`, `db/cms-ai.sql`, `db/cms-seo.sql`, `db/cms-analytics.sql` — all idempotent and also appended to `db/schema.sql` (`npm run db:migrate`). They were applied to the **local** development database only; the Supabase project was not touched. Only new tables/columns are added, with one exception to review first: `cms-services.sql` drops the old CHECK that limited `services.slug` to five values (needed for unlimited services) and replaces it with a format check.

### Notes and limits
- Redirects accept `/old-page` and `/services/old-name` sources; Next.js answers with 308/307 (permanent/temporary equivalents of 301/302).
- External links are listed but not fetched by the broken-link check.
- The guided "project consultant" steps of the assistant cover its configured project types; new services are answered through the Knowledge Center and handover.
- Public dark mode, global shadow/spacing systems and header/footer redesign are not offered in Appearance (per-section spacing exists in the builder).
- SEO tools cannot guarantee rankings. FAQPage schema is intentionally not emitted (Google limits FAQ rich results to government/health sites).
- Analytics counts start when the tracker is deployed; there is no historical data.

## Force HTTPS
Set `APP_URL=https://your-domain` in production. The app then (1) sends a `Strict-Transport-Security` header and (2) redirects plain-http requests (detected via `x-forwarded-proto`) to https with a 308. Localhost and development are never redirected. The SSL certificate itself comes from your hosting provider.

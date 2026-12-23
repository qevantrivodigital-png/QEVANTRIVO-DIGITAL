# QEVANTRIVO: SEO setup and monitoring

Everything below needs YOUR accounts. The code is ready, but nothing here has been verified with Google, and no ranking or indexing is promised.

## 1. Production values (`.env`)
| Variable | Purpose |
| --- | --- |
| `APP_URL` | The one public address, e.g. `https://www.yourdomain.com` (no trailing slash). Used for canonicals, sitemap, robots, Open Graph and JSON-LD. |
| `GOOGLE_SITE_VERIFICATION` | Token from Search Console "HTML tag" verification (the `content` value only). |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | GA4 ID `G-XXXXXXXXXX`. Public by design. Empty = analytics fully off. Needs a rebuild because Next.js inlines it. |

Run `npm run migrate` once so the SEO columns (`db/seo.sql`) exist in the database you use. They are additive and nullable.

## 2. Search Console
1. Add a **Domain** property (DNS TXT, covers www/non-www/http/https), or a URL-prefix property and set `GOOGLE_SITE_VERIFICATION`, redeploy, then press Verify.
2. Sitemaps, submit `https://YOUR-DOMAIN/sitemap.xml`.
3. URL Inspection: inspect `/`, one `/services/...` page and one project page, check "User-declared canonical" equals "Google-selected canonical", then Request indexing.
4. Check Pages (indexing), Sitemaps, Core Web Vitals and Enhancements weekly for the first month.

## 3. GA4
Create a GA4 property and web data stream, copy the measurement ID into `NEXT_PUBLIC_GA_MEASUREMENT_ID`, rebuild. Visitors see a consent banner; analytics storage stays denied until they accept. Events sent: `page_view`, `inquiry_submit` (service only), `plan_register`, `project_register` (project slug), `assistant_open`. No names, emails, phone numbers, chat text or payment data are ever sent. Mark `inquiry_submit`, `plan_register` and `project_register` as key events in GA4.

## 4. Editing SEO in the admin
* Admin, SEO: home, projects, pricing, offers, privacy, terms overrides.
* Admin, Services: SEO title, description, keywords, noindex for each `/services/<slug>` page.
* Admin, Projects (SEO section): title, description, keywords, canonical, noindex.
* Admin, Team (SEO section): photo alt text, title, description, noindex.
Noindex items are also removed from `sitemap.xml`. Drafts and unpublished items are never listed.

## 5. What is deliberately NOT in the code
* No LocalBusiness / address / opening hours markup: add only after you have verified business details.
* No FAQ, Review or rating markup unless real approved data exists (reviews are used only when real approved reviews exist).
* No blog, no mass-generated pages.

## 6. Ongoing checks
Re-run Lighthouse on `/`, a service page and a project page after big design changes; keep one H1 per page, unique titles and descriptions, and meaningful alt text for every new image.

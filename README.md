# Clear/Growth — landing page

Static lead-gen landing page for paid ad traffic. No build step, no framework —
just `index.html` + `assets/`. Fast to load (matters for ad quality score) and
easy to hand-edit.

## Structure
```
landing/
├── index.html            # the page
├── assets/
│   ├── css/styles.css     # all styles (palette + type tokens at top)
│   └── js/main.js         # preloader, scroll progress, reveal, mobile menu
├── netlify.toml           # deploy + caching + security headers
└── README.md
```

## Run locally
Open `index.html` directly, or serve it:
```bash
npx serve landing
```

## Deploy to Netlify
This whole folder is self-contained (~0.5 MB). Two ways:
- **Drag & drop:** drag the `landing/` folder onto the Netlify "Sites" page.
- **Git-based:** set **Base directory** = `landing`, **Publish directory** =
  `landing`, build command empty.

## Where to add new files
- **Images** (client logos, OG share image, more screenshots) →
  `assets/img/`
- Everything stays inside this `landing/` folder so it deploys as one unit.

## Design
**Mobile-first.** Base CSS targets phones; a single `@media (min-width: 900px)`
block in `assets/css/styles.css` layers on the desktop layout. Most ad traffic
is mobile, so the phone experience is the priority (full-width hero CTA,
collapsed nav, stacked before/after phones, no horizontal scroll).

## Built so far
Preloader → Nav → Hero → Client-logo marquee → **Website/recent-builds slider**
→ **CTA band** → Featured case study (before/after scrollable phones) →
**Testimonials slider** → **Contact form** → Footer.

## Contact form (Netlify Forms)
The lead form (`name="audit-request"`) uses Netlify Forms — **no backend needed**.
- It's auto-detected on deploy because of `data-netlify="true"` + the hidden
  `form-name` input. Nothing else to configure.
- Submissions land in **Netlify dashboard → Forms → audit-request**.
- To get pinged on each lead: **Forms → Settings & notifications** → add an
  email and/or Slack notification.
- Spam protection: a hidden honeypot (`bot-field`) is built in. For more, enable
  reCAPTCHA in the Netlify form settings.
- Submits via AJAX and shows an inline success message (no page reload). This
  **only works on the deployed Netlify site** — locally the POST has no handler.

## Placeholders to replace (search for `TODO` in the code)
- **Client logos** in the marquee (`index.html` → `.marquee__track`).
- **Case-study screenshots** — swap the `.mock__frame` placeholders for
  `<img>` tags.
- **Numbers** — hero stats, case-study stats, and the preloader revenue target
  (`REV_TARGET` in `main.js`) are placeholders. Use real, verifiable figures
  before running ads.
- **OG share image** — add `assets/img/og.jpg` (1200×630) and uncomment the
  `og:image` tag in `index.html`.

## Notes
- Preloader shows once per browser session (`sessionStorage`); it's skipped for
  visitors with `prefers-reduced-motion`.
- The two performance traps from the reference design (scroll-animated
  `backdrop-filter` and blanket `will-change`) were intentionally dropped.

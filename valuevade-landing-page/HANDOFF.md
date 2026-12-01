# Valuevade · Finance AI OS landing page: handoff

This repository is a **finished** one-page marketing site for Finance AI OS by Valuevade. It is plain HTML, CSS and JavaScript: no framework, no build step, no packages, and no requests to any other site except the link to valuevade.com. Open `index.html` and it works.

## The one rule

**Keep the page exactly as it is.** Do not redesign it, restyle it, rewrite it in React, Tailwind or anything else, rename classes, reorder sections, or change any text, figure, colour, font, spacing, image or animation. The design, copy and numbers have been approved. The only changes allowed are the ones under "What to connect" below.

## Files

```
index.html                  all content and markup (design-system icons inlined at the top)
assets/css/tokens.css       Valuevade design-system tokens (colours, type, spacing). Unchanged from the design system
assets/css/site.css         all page styles
assets/js/site.js           all behaviour, one self-contained script (no globals, no dependencies), loaded with defer
assets/fonts/               Inter (variable WOFF2, with a TTF fallback) and JetBrains Mono (one URL in the chat mock-up)
assets/img/                 logo, wordmark, favicons, the 3D mark, the cube lattice
assets/img/hero/            the hero scenery: scene-back.webp (background) and scene-front.webp (the near stone, transparent)
assets/img/og-image.jpg     1200 x 630 share image (see "What to connect")
screenshots/                how the page must look: the whole page on desktop and phone, and hero close-ups
README.md                   the designer's project notes (sections, design-system rules, content checks)
serve.js                    optional local server: node serve.js, then http://127.0.0.1:5191/
tools/                      how some assets were made, not needed to run the site: the scenery renderer (needs Playwright and a local server) and the font converter
extras/brain.js             an earlier hero (WebGL particle brain), no longer used by the page. Do not load it
```

All paths inside the page are **relative** (`assets/...`), so keep `index.html` and `assets/` together, in the same relative positions.

## How to serve it

**Best:** serve the folder as a static site with `index.html` as the homepage of the marketing domain (for example valuevade.com). Any static host works: Netlify, Vercel, Cloudflare Pages, S3, nginx, or the static-files folder of whatever server you run.

**If it must sit inside an app project** (for example a React app that also holds the product): put the site in its own folder that is served as plain static files, for example `frontend/public/landing/` (copy `index.html` and `assets/` in together), and send the homepage to it (a redirect from `/` to `/landing/`). Put the product app on its own route or subdomain (for example `/app` or app.valuevade.com). Do not turn the page into components or JSX, and do not load it inside another page's layout, styles or scrolling container.

Why it must stay on its own page:
- Its class names are global (`.btn`, `.nav`, `.container`, `.app`, `.kpi`, `.dash__*` and more). Global CSS from an app (Tailwind's preflight, a CSS reset, a component library) would change how it looks.
- Several sections pin to the screen while you scroll (`position: sticky` and the window's scroll position). They stop working if the page is wrapped in an element that scrolls by itself (`overflow: auto` or `overflow: hidden` on a parent).

## What to connect

These are the only edits to make, and only when the owner gives you the details:

1. **"Book a demo" destination.** The nav pill and the mobile menu link go to `#demo` (the closing section). The closing section's button (`#demo .cta__actions a`) currently opens https://valuevade.com. When there is a booking page or form, put its URL in that button's `href`. Keep the wording and styling.
2. **Domain-specific tags**, once the final domain is known: add `<link rel="canonical" href="https://<domain>/">`, `<meta property="og:url" content="https://<domain>/">` and `<meta property="og:image" content="https://<domain>/assets/img/og-image.jpg">` in the `<head>`. Social sites need the image as a full URL.
3. **Analytics**, if wanted: one script tag before `</body>`. Nothing else.

Do not invent contact details (email, phone, address, booking links). The page deliberately has none until the owner provides real ones.

## How it must behave (check after integrating)

Compare with `screenshots/`: `desktop-full-page.png` (1440 x 900, 27 scroll positions), `phone-full-page.png` (390 x 844, the same positions), `problem-desktop-1440x900.png` and `product-desktop-1440x900.png` (the two new sections), `hero-desktop-1440x900.png`, `hero-desktop-scrolled.png` (the hero after scrolling) and `hero-phone-390x844.png`.

- **Hero:** a centred two-tone headline (first line grey, second navy) over stones in mist. Underneath is the "Today" screen of the product in a glass frame; it is HTML, not an image. The near stone overlaps the frame's right edge. Scrolling pins the hero: the headline fades away, the screen rises into full view and the stones drift apart. Moving the mouse shifts the scenery slightly. "Scroll to explore" goes to the problem section.
- **01 The problem** (brochure page 2): five pain cards and a dark "The result" card wipe in. Then the screen pins: nine small tool windows float apart in 3D, scrolling flies them together into one deck, the big counter drops from 9 to 1, and the navy "Finance AI OS" card takes their place.
- **02 The product** (brochure page 3): the five parts with their bullets. On wide screens a 3D stack of five slabs sits beside them and stays in view; the slabs spread apart as the section comes in, and the part you are reading slides out of the stack. On tablets and phones the stack sits above the parts. The section ends with the dark "And one clean, premium, modern interface" band.
- **03 Overview:** a "Works with" strip; the paragraph lights up word by word as you scroll; three cards wipe in; a line draws through the four steps.
- **04 Modules:** a 3D cylinder of 12 cards. It turns with scroll and can also be dragged, stepped with the arrow buttons or moved with the arrow keys.
- **05 Proof:** clicking a figure on the client card draws a line to its source, and the source panel wipes open.
- **07 AI:** the dark band opens as a growing circle, and the chat types its answer.
- **08 Client app:** the phone tilts with scroll, and the colour swatches recolour it.
- **09 Time and cost:** the figures count up; the before/after slider sweeps and can be dragged or moved with the keyboard.
- **Phones:** a Menu button replaces the links; nothing scrolls sideways at 390 px wide.
- **Reduced motion** (the system setting): nothing pins or animates and everything is visible; the modules become a grid, the nine tools become a row of chips beside the Finance AI OS card, and the product stack stands spread apart.
- **No errors** in the browser console.

## Content

- Every figure is **sample data** for a fictional firm ("Example Wealth Advisors", the Mehta and Kapoor families), taken from the Finance AI OS brochure. The page says "Illustrative" wherever it shows them; keep those labels.
- Like the brochure, the page describes the full product in the present tense. The "Good to know" note near the end carries the brochure's line about confirming what is ready in a demo; keep it.
- The footer credits GPT, Claude, Gemini, BSE StAR MF, NSE NMF II, CAMS, KFintech, NSDL, CDSL and AMFI to their owners; keep it.
- The hero scenery is an original render made for this page (see `tools/scene/`), not a stock photo, so there is no image licence to track.

## Technical notes

- First load is about 1 MB: Inter WOFF2 365 KB, the hero images 58 KB, the script 36 KB, the styles 87 KB. The 877 KB Inter TTF is only a fallback for browsers without WOFF2 support, so modern browsers never download it.
- Tested in Chrome on desktop sizes from 1024 to 2560 px wide, short laptop windows, a 768 x 1024 tablet and a 390 x 844 phone, with and without reduced motion. **Safari and Firefox have not been tested yet: please check both.**
- Accessibility: there is a skip link, the product screenshot has a hidden text description for screen readers, decorative layers are hidden from them, the carousel and slider work from the keyboard, and the motion respects the reduced-motion setting.

## Change log

- **2026-12-01:** added 01 The problem and 02 The product (brochure pages 2 and 3) between the hero and the overview, with their 3D scroll scenes. The later sections are renumbered 03 to 10, "Scroll to explore" now goes to the problem, and the phone menu and footer list the two new sections. Only `index.html`, `assets/css/site.css` and `assets/js/site.js` changed (plus these notes, the README and the screenshots); no new images, fonts or packages.

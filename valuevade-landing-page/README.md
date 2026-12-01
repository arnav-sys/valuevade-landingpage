# Valuevade · Finance AI OS landing page

A one-page marketing site for Finance AI OS, built from the 15-page brochure (`../valuevade brochure/`) on the Valuevade design system (`../valuevade design system/`). Static HTML, CSS and plain JavaScript: no framework, no build step, no third-party code. Built 30 Nov 2026.

## Open it

- Double-click `index.html`, or
- run `node serve.js` and open http://127.0.0.1:5191/ (a tiny local server, no dependencies).

To put it online, upload the whole folder to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3). Nothing needs compiling.

## What is on the page

| # | Section | Interaction |
| --- | --- | --- |
| Hero | "The AI operating system for mutual fund and wealth managers" | A centred, two-tone headline (the first line grey, the second navy) over stone and morning mist, with the product underneath: the Finance AI OS "Today" screen for the sample firm in a glass frame (built in HTML, so it stays sharp, with bars that grow in). The near stone is a separate layer in front of the screenshot's edge, so the product sits inside the scene. Scrolling lifts the screenshot into full view while the headline leaves and the stones drift apart; the pointer adds a small parallax between the layers. "Scroll to explore" goes to the problem section. On a phone the screenshot drops its sidebar and shows the working area. |
| 01 | The problem (brochure page 2) | "Most wealth practices run on too many tools": the brochure's five pain cards and the dark "The result" card wipe in. Then a pinned 3D scene: the nine tools from "Today: a stack of separate tools" float apart in depth as small app windows (each with its own login and bill, and the same Mehta family typed into each); scrolling flies them together into one deck, the counter drops from 9 to 1, and the deck gives way to the navy Finance AI OS card ("One platform, one login, one set of data and one bill"). |
| 02 | The product (brochure page 3) | "One platform in five parts, nothing left out": the five parts with every bullet from the brochure, each linking to the section that shows it. Beside them, a 3D stack of five slabs on a navy base ("one set of data"); the slabs spread apart as the section comes in, and the part you are reading slides out of the stack like a drawer. Phones and tablets show the stack above the parts. Ends with the dark "And one clean, premium, modern interface" band (one login, one set of data, one bill). |
| 03 | Overview | A quiet strip of the seven systems it works with (CAMS, KFintech, NSDL, CDSL, AMFI, BSE StAR MF, NSE NMF II) opens the section. The brochure's overview paragraph lights up word by word as you scroll; "One login, two workspaces" cards clip in; the four steps get a line that draws with the scroll. |
| 04 | Twelve modules | A cylinder carousel of all 12 modules, each card with a real sample snippet. Scroll turns it one card at a time, or drag it, use the arrow buttons, or the arrow keys. |
| 05 | Proof: "Every number, proven." | Click a figure on the Mehta family card and a path draws from it to its proof: the feed rows, the calculation or the model check, which then wipes open. |
| 06 | Three rules | AI / Code / People set very large, each revealed by a clip from below, plus the "Can't verify" rule. |
| 07 | AI brain (dark band) | The band opens as a growing circle. The "Ask anything" chat types its answer; the firm insights sit beside it. |
| 08 | Client app | A phone mock-up of the white-label app that tilts with scroll; the colour swatches recolour it to show "your brand". |
| 09 | Time and cost | Count-up figures and a before/after slider: a divider sweeps across the task chart, cutting 1,380 hours down to 222 (drag it, or use the keyboard). |
| 10 | Book a free demo | The 3D mark on the cube lattice (its one hero moment, on a light ground), the demo, pilot and numbers steps, and "Good to know". |
| Footer | | The full-width wordmark reveals with a clip. |

## Files

| Path | What it is |
| --- | --- |
| `index.html` | All content and markup, with the design-system icons inlined |
| `assets/css/tokens.css` | The design system's tokens, unchanged |
| `assets/css/site.css` | Page styles, built only from those tokens |
| `assets/js/brain.js` | The earlier particle-brain hero (procedural WebGL brain). Kept for reuse; the page no longer loads it. `qa/brain-test.html` shows it alone |
| `assets/js/site.js` | Scroll loop, the hero (screenshot scaling, the scroll lift, pointer parallax), the problem's tools-to-one scene (`mergeFrame`), the product stack (`platScroll`), reveals, cylinder, proof paths, circular reveal, chat, swatches, slider, count-ups |
| `assets/fonts/` | Inter variable as WOFF2 (365 KB), with the full TTF (877 KB) as fallback; both have the rupee sign |
| `assets/img/` | Logo, wordmark, 3D mark, lattice and favicons from the design system; `hero/scene-back.webp` (42 KB) and `hero/scene-front.webp` (16 KB), the hero scenery; `og-image.jpg`, a 1200 × 630 share image (add the og:image tag with the full URL once the domain is known) |
| `tools/ttf2woff2.js` | Rebuilds the WOFF2 from the TTF with Node's built-in Brotli: `node tools/ttf2woff2.js assets/fonts/Inter-var-full.ttf assets/fonts/Inter-var.woff2` |
| `tools/scene/` | The renderer that made the hero scenery: `scene.html` raymarches the stones, moss and mist in a shader; `render.js` runs it in headless Chrome and saves the layers (see "The hero scenery" below) |
| `serve.js` | Local preview server |
| `qa/` | Checks and screenshots (below); `_hero.js` holds the shared pixel measurements for the hero |

## Checks

These use the Playwright install from `../valuevade reels/25-models/` (the same one the brochure uses), driving your installed Chrome. Run them with `node serve.js` running.

```bash
node qa/interact.js                 # 54 interaction checks on desktop, phone and reduced motion: the hero in pixels, the tools-to-one scene (qa/_merge.js), the product stack, and everything below
node qa/hero-fit.js                 # the hero at 16 window sizes, phone to 2560 wide: centring, product above the fold, near stone only on the frame edge, no overlaps, the scroll lift (shots=1 saves pictures)
node qa/hero.js sizes=1440x900 times=4 scrolls=0.5,1   # hero frames over time and along the scroll
node qa/shoot.js                    # screenshots at 27 scroll stops, desktop and phone, into qa/
node qa/contact.js desktop          # one contact sheet of the desktop shots (or mobile)
node qa/fontcheck.js                # WOFF2 decodes, and figures render in Inter
```


## Design system: followed, and the deliberate exceptions

Followed: the five brand colours and their ramps, Inter only (JetBrains Mono for the one URL in the chat), weights 400/500/600, sentence case, hairlines instead of shadows (shadows only on floating objects: the hero screenshot and its scroll pill, the phone, the slider grip and the 3D mark), radius by role, the system's own icons, no gradients (the only fills with gradients are the logo's cube faces), no stock imagery, no emoji, true minus signs, Indian digit grouping, and "Illustrative" on every block of sample data. Reduced motion turns everything static: no pinning, the modules become a grid, the nine tools become a row of chips beside the Finance AI OS card, the product stack stands spread apart, and everything is visible at once. Without JavaScript the copy still reads top to bottom; only the brain and the hours chart need it.

Exceptions, because the brief asked for these effects:
- Motion: the system caps transitions at 520 ms. Reveals here take 640 to 1,100 ms, the hero screenshot settles over 1.5 s, the product stack's drawer slides over 760 ms, and the hero, the tools-to-one scene, the cylinder and the AI band are driven by scroll.
- The "9" counter in the problem scene is 96 to 152 px, above display-xl.
- Type: "AI", "Code" and "People" go up to 196 px, above display-xl (72 px). The hero headline is 62 px at most.
- The hero scenery is a rendered landscape, so its stone greys and moss greens are not brand colours; everything placed on it (headline, screenshot, buttons) is. The nav's "Book a demo" is a navy pill rather than the electric-blue button, to match the calm of the new hero; every other call to action keeps the electric blue.
- The app swatches (teal, amber, plum) are not Valuevade colours. They stand in for a client firm's own brand, and each passes 5:1 or better with white text.

## Content: check before it goes live

- **Copy and figures** come from the brochure. Every figure is sample data from the brief v6.1 model (Example Wealth Advisors, Mehta and Kapoor families), and the page says so wherever it appears. Two figures are derived rather than copied: "18 more folios: 1,31,93,551" (₹6,57,45,820 minus the five folios shown) and the XIRR panel's formula.
- **Built vs vision.** As in the brochure, the page describes the full product in the present tense. Billing and GST, BSE and NSE orders, the white-label client app, CRM and automatic emails are not in the demo yet; "Good to know" carries the brochure's line "We confirm exactly what is ready for you in the demo."
- **Hero screenshot.** Every figure in the "Today" screen is the brochure's sample firm: AUM ₹386 crore (up 2.4% on October), SIP book ₹74.2 lakh, 6 to approve (2 urgent), 312 clients, the Mehta family's drift to 58.2% against 50%, three bounced SIPs worth ₹85,000, and the Kapoor family's order batch (₹6,20,000 and ₹2,80,000, units allotted). The weekly AUM bars before October are an illustrative curve ending on those figures. The screen carries an "Illustrative" tag, and a hidden caption describes it for screen readers. The "Works with" strip repeats the brochure's list of the systems the product connects to; AMFI is in the footer's credit line with the others.
- **The problem and the product** (sections 01 and 02) are brochure pages 2 and 3, word for word, with two small changes for the web: the product lead says "Each part is shown in detail further down this page" instead of "on the pages that follow", and each part links to the section of this page that shows it instead of brochure page numbers (Part 1 and Part 5 to the modules, Part 2 to the client app, Part 3 to Proof, Part 4 to the AI brain). The brochure's footnotes are kept under each section. The "Mehta family" line inside the tool windows is the brochure's sample client, used to show the same data typed into every tool.
- **Contact.** Every "Book a demo" button leads to the closing section, whose button opens valuevade.com. No email, phone or booking link exists in your files, so none was invented. Swap in a booking link when you have one. The founder line is the brochure's.
- **Names.** GPT, Claude, Gemini, BSE StAR MF, NSE NMF II, CAMS, KFintech, NSDL and CDSL are credited to their owners in the footer. Scheme, client and firm names are fictional.

## Notes

- The hero loads two small images (58 KB together) and no WebGL; the screenshot is HTML and CSS.
- Opening `index.html` straight from Finder works, but the font preload logs a harmless console warning (browsers block preloads over `file://`). Over http there is none.
- Tested in Chrome: the hero at 16 window sizes from a 390 px phone to 2560 wide, including short windows (1440×780, 1280×650, 1920×950), plus reduced motion. Safari and Firefox were not available to test here.

## The hero scenery

The stones and mist are an original render, not a photograph: `tools/scene/scene.html` builds them from noise-shaped blocks in a fragment shader (soft overcast light, moss on the upper faces, distance and ground mist) and `tools/scene/render.js` saves two layers at 2400 × 1500, supersampled 2×: the background, and the near stone on its own with transparency so it can sit in front of the screenshot.

```bash
node tools/scene/render.js w=2400 h=1500 ss=2 layer=back  out=assets/img/hero/scene-back.png  webp=0.86
node tools/scene/render.js w=2400 h=1500 ss=2 layer=front out=assets/img/hero/scene-front.png webp=0.9
```

(`w=960 h=600` renders a quick preview; `moss=0..1` changes the moss; the PNGs can be deleted once the WebPs exist.)

To use a real photograph instead, replace `assets/img/hero/scene-back.webp` with it (2400 × 1500 or larger, misty and light at the top so the headline reads) and either replace `scene-front.webp` with a cut-out of a foreground element or remove that `<img>` from the hero.

# Umesh Jadhav — Portfolio

Static portfolio for **Umesh Jadhav — Cloud Native Software Developer** (Nashik, India). Built with plain HTML, CSS, and JavaScript with zero build step and zero third-party runtime dependencies.

Live site: [umeshportfolio-theta.vercel.app](https://umeshportfolio-theta.vercel.app/)

## Design & Architecture

- **Grid & spacing**: 12 columns desktop, 8 tablet, 4 mobile, on an 8px spacing scale.
- **Typography**: Self-hosted Schibsted Grotesk (`400–800` variable latin `.woff2`) and IBM Plex Mono (`400`, `500` latin `.woff2`) with `font-display: swap` and preload hints for the two main files.
- **Themes**: Light (`#F4F5F2`, `#101314`, `#2747E8`, `#F2A900`) and dark (`#0E1116`, `#ECEEF0`, `#7C93FF`), initialized in `<head>` to prevent flash, synced to `<meta name="theme-color">`, follows OS theme changes while no preference is saved, and uses a circular View Transition when toggling (with instant fallback).
- **Interactive SVG diagrams**:
  - **RCAgen**: Separate horizontal (desktop) and vertical (mobile) SVG architecture diagrams showing Browser → CloudFront → S3 (frontend) and Browser → API Gateway → Lambda → Amazon Bedrock / DynamoDB inside the AWS CloudFormation provisioning boundary. Includes clickable `01–06` step controls that lock cleanly against scroll jitter, desktop pinned scroll story, mobile unpinned scroll steps, Replay flow button, tap/keyboard handlers, and static step-through fallback under reduced motion or when GSAP is unavailable.
  - **DevOps lifecycle pipeline**: `code → build → test → deploy → monitor` rail with travelling packet and stage highlights on both desktop SVG and mobile vertical pipeline, paired with an Experience timeline rail.
- **Hero & navigation polish**: `TE Topper · CGPA 9.86` highlight badge linking to Achievements, balanced 2-photo Achievements grid (`ach-3.webp` + `ach-1.webp`), sticky navbar with reading progress hairline and live desktop section readout (`01 Projects`–`07 Contact`), staggered mobile drawer entrance, subtle JalRakshya frame scroll depth, and footer back-to-top button.
- **Motion system (`motion.js`)**: Shared CSS/JS tokens, `gsap.matchMedia()` for desktop, mobile, and reduced motion, hero letter/line mask choreography finishing within 1.4s, pointer parallax and magnetic CTAs on desktop, clip-path reveals, stack icon stroke draws, FLIP-style lightbox open/close, CGPA count-up, fine-pointer card spotlights, and automatic visibility fallback if JS or GSAP fails to load.
- **Accessibility**: Focus-trapped lightbox using `inert` on background landmarks with touch swipe and Escape support, mobile drawer scroll lock and focus management, clear active navigation state (including `#profiles`), WCAG-friendly button labels, and full `prefers-reduced-motion` parity.
- **SEO & security**: Self-hosted GSAP 3.12.5 + ScrollTrigger, `Person` JSON-LD, `robots.txt`, `sitemap.xml`, branded `404.html`, and `vercel.json` security and caching headers (no long immutable cache on unhashed files).

## Structure

```text
umesh-portfolio/
├── index.html
├── 404.html
├── style.css
├── script.js
├── motion.js
├── robots.txt
├── sitemap.xml
├── vercel.json
├── .gitattributes
├── README.md
└── assets/
    ├── fonts/
    │   ├── schibsted-grotesk-latin.woff2
    │   ├── ibm-plex-mono-400-latin.woff2
    │   └── ibm-plex-mono-500-latin.woff2
    ├── vendor/
    │   ├── gsap.min.js
    │   └── ScrollTrigger.min.js
    ├── umesh-cutout.webp
    ├── og-image.png
    ├── favicon.png
    ├── apple-touch-icon.png
    ├── Umesh_Jadhav_Resume.pdf
    ├── projects/
    │   └── jalrakshya.webp
    └── achievements/
        ├── ach-1.webp
        └── ach-3.webp
```

## Run locally

```bash
npx serve .
# or: python3 -m http.server 8000
```

## Deploy

Hosted on Vercel from `DevUmeshh/umesh.portfolio` (`main` branch).

```bash
vercel          # preview deploy from a feature branch
vercel --prod   # production deploy to existing project
```

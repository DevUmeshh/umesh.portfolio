# Umesh Jadhav — Portfolio

Static portfolio for **Umesh Jadhav — Cloud Native Software Developer** (Nashik, India). Built with plain HTML, CSS, and JavaScript with zero build step.

Live site: [umeshportfolio-theta.vercel.app](https://umeshportfolio-theta.vercel.app/)

## Design & Architecture

- **Grid & spacing**: 12 columns desktop, 8 tablet, 4 mobile, on an 8px spacing scale.
- **Typography**: Schibsted Grotesk (headings and body) and IBM Plex Mono (dates and tech labels), with fluid `clamp()` sizing.
- **Themes**: Light (`#F4F5F2`, `#101314`, `#2747E8`, `#F2A900`) and dark (`#0E1116`, `#ECEEF0`, `#7C93FF`), initialized in `<head>` to avoid theme flash. Defaults to light when no preference is stored or set by the system.
- **Interactive SVG diagrams**:
  - **RCAgen**: Browser → CloudFront → S3 (frontend) and Browser → API Gateway → Lambda → Amazon Bedrock / DynamoDB, with AWS CloudFormation shown as the provisioning boundary. Includes a replay button and tap-to-replay support.
  - **DevOps lifecycle pipeline**: `code → build → test → deploy → monitor` line that draws with scroll.
- **Motion**: GSAP 3.12.5 + ScrollTrigger from cdnjs animating `transform`, `opacity`, and SVG stroke only, with full `prefers-reduced-motion` and no-JS visibility fallbacks.

## Structure

```text
umesh-portfolio/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── umesh-cutout.webp
    ├── og-image.png
    ├── favicon.png
    ├── apple-touch-icon.png
    ├── Umesh_Jadhav_Resume.pdf
    ├── projects/
    │   └── jalrakshya.webp
    └── achievements/
        ├── ach-1.webp
        ├── ach-2.webp
        └── ach-3.webp
```

## Sections

1. **Hero** — name, role (`Cloud Native Software Developer`), location, availability, projects and résumé actions, cutout portrait.
2. **Projects** — RCAgen (animated SVG architecture diagram) and JalRakshya (live screenshot, demo link, and public GitHub repo).
3. **Experience** — Arrow Technologies and Solutions and Sumago Infotech Pvt. Ltd., plus scroll-drawn DevOps pipeline.
4. **Stack** — Cloud & DevOps, Full-Stack, and Core CS rows with inline SVG icons.
5. **Achievements** — editorial gallery with accessible keyboard lightbox (arrow keys and Escape).
6. **About & Education** — SPPU B.E. AI & Data Science (2024–2027), Gold Medalist, certifications, languages.
7. **Coding Profiles** — LeetCode and HackerRank links.
8. **Contact** — email with copy button, GitHub, LinkedIn, Instagram.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Hosted on Vercel from `DevUmeshh/umesh.portfolio` (`main` branch).

```bash
vercel          # preview deploy from a feature branch
vercel --prod   # production deploy to existing project
```

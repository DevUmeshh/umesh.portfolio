# Umesh Jadhav — Cloud Console Portfolio

Static portfolio for **Umesh Jadhav — Software Developer · Cloud & DevOps** (Nashik, Maharashtra, India). Built with plain HTML, CSS, and JavaScript with zero build step and zero external runtime requests.

Live site: [umeshportfolio-theta.vercel.app](https://umeshportfolio-theta.vercel.app/)

## Highlights ("Umesh Cloud Console")

- **Design system**: 12 / 8 / 4 responsive grid on an 8px spacing scale, cobalt (`#2747E8`) + amber (`#F2A900`) accent palette, off-white light mode (`#F4F5F2`) and deep navy-black dark mode (`#0B0F17`, `#111724`, `#172033`).
- **Typography**: Self-hosted Schibsted Grotesk (`400–800` variable latin `.woff2`) and IBM Plex Mono (`400`, `500` latin `.woff2`) with `font-display: swap` and preload hints.
- **Boot intro & navbar**: Brief skippable `terraform apply` intro (once per session, `< 1s`), sticky blur-and-shrink navbar, scroll progress bar, sliding active section indicator, circular View Transition theme toggle (synced to `theme-color` and OS preference), and scroll-locked mobile drawer.
- **Hero**: Masked letter reveal, role text scramble, outlined `DEV / OPS` backdrop behind the portrait, desktop-only 3D tilt, pointer spotlight, parallax chips (`AWS`, `Terraform`, `C++ DSA`), magnetic CTAs, and `SGPA 9.86` / `CGPA 9.5/10` count-up.
- **Isometric cloud topology transition**: Three-layer stack (`IaC & Cloud`, `Automation & API`, `Product & UI`) flattening from isometric tilt on desktop scroll.
- **Projects (stacked cards on desktop)**:
  - **IaC Sentinel**: Full-width case study (Problem / Architecture / Result) with an interactive, clearly labelled workflow demo (`Introduce drift` → AI analysis & risk → GitHub PR → human approval gate → remediated / reset).
  - **JalRakshya**: Groundwater monitoring & decision support system sold to a Nashik Municipal Corporation department, deployed on Vercel with live demo and public GitHub repo.
- **Experience & community**: Scroll-drawn timeline rail with lighting nodes covering Arrow Technologies and Solutions (`DevOps (AWS) Intern`), Sumago Infotech Pvt. Ltd. (`AWS DevOps Engineer Intern`), and Google Developer Groups (GDG) Nashik (`Design Co-Lead`).
- **Interactive Stack Graph**: Dependency map connecting 12 tools/skills to related projects, internships, community work, and verified badges.
- **Achievements bento grid**: Academic Rank 1 (`SGPA 9.86`) photo card with subtle shine sweep, 2nd Prize at Hacktoberfest Hack Day Nashik (MLH), Crickathon 2026 Finalist (Team Leader), JIT Nashik stage photo, HackerRank 5-star C++ badge & verified certifications, NPTEL Cloud Computing, and Scaler Topics DSA in C++ (2026). Includes focus-trapped, swipe-enabled lightbox.
- **About & kinetic footer**: Word-by-word scroll highlight, structured education ledger (`2023–2027`, `CGPA 9.5/10`, `SSC 92%`), kinetic `LET'S BUILD` contact heading, and copy-email checkmark feedback.
- **Optional power tools**: `Ctrl+K` command palette and mini cloud console terminal (`help`, `whoami`, `projects`, `experience`, `stack`, `resume`, `contact`, `theme`, `clear`, `exit`).

## Motion & Accessibility

- Native scrolling paired with self-hosted **GSAP 3.12.5 + ScrollTrigger** (`150 / 300 / 600 / 900ms`, `cubic-bezier(0.16, 1, 0.3, 1)`). Lenis was intentionally omitted to avoid scroll hijacking and keep mobile performance and zero-dependency guarantees intact.
- Full `prefers-reduced-motion`, no-JS, and missing-GSAP fallbacks ensure all content and interactive controls remain accessible.
- Desktop-only tilt, parallax, spotlight, magnetic buttons, and sticky card stacking are disabled on touch/mobile viewports.

## Run locally

```bash
npx serve .
# or: python3 -m http.server 8000
```

## Deploy

Auto-deploys on push to `main` via Vercel (`DevUmeshh/umesh.portfolio`) with security and caching headers in `vercel.json`, `robots.txt`, `sitemap.xml`, `404.html`, and `Person` JSON-LD.

# Umesh Jadhav — Portfolio

Static portfolio for **Umesh Jadhav — Software Developer · Cloud & DevOps** (Nashik, Maharashtra, India). Built with plain HTML, CSS, and JavaScript with zero build step and zero third-party runtime dependencies.

Live site: [umeshportfolio-theta.vercel.app](https://umeshportfolio-theta.vercel.app/)

## Design & Architecture

- **Grid & spacing**: 12 columns desktop, 8 tablet, 4 mobile, on an 8px spacing scale.
- **Typography**: Self-hosted Schibsted Grotesk (`400–800` variable latin `.woff2`) and IBM Plex Mono (`400`, `500` latin `.woff2`) with `font-display: swap` and preload hints for the two main files.
- **Themes**: Light (`#F4F5F2`, `#101314`, `#2747E8`, `#F2A900`) and dark (`#0E1116`, `#ECEEF0`, `#7C93FF`), initialized in `<head>` to prevent flash, synced to `<meta name="theme-color">`, follows OS theme changes while no preference is saved, and uses a circular View Transition when toggling (with instant fallback).
- **Projects & interactive SVG diagrams**:
  - **IaC Sentinel**: AI-assisted Terraform drift detection & remediation platform. Separate horizontal (desktop) and vertical (mobile) SVG diagrams showing Terraform Config + AWS Cloud → Drift Detector → AI Analysis → GitHub PR → Human Approval Gate, with clickable `01–06` step rail, Replay flow, tap/keyboard controls, and static step-through fallback under reduced motion or missing GSAP.
  - **JalRakshya**: Groundwater monitoring & decision support system sold to a Nashik Municipal Corporation department, deployed on Vercel with live demo and public GitHub repo.
- **Experience & community**: Arrow Technologies and Solutions (`DevOps (AWS) Intern`), Sumago Infotech Pvt. Ltd. (`AWS DevOps Engineer Intern`), and Google Developer Groups (GDG) Nashik (`Design Co-Lead`), paired with a DevOps lifecycle pipeline rail (`code → build → test → deploy → monitor`).
- **Education & recognition**: B.E. AI & DS at JES's ITMR, Nashik (SPPU, `2023–2027`, CGPA `9.5/10`, Academic Rank 1 / SGPA `9.86`), SSC `92%`, 2nd Prize at Hacktoberfest Hack Day Nashik × Hustler Hive (MLH), Crickathon 2026 Finalist (Team Leader), HackerRank 5-star C++ badge & verified certifications, NPTEL Cloud Computing, and Scaler Topics DSA in C++ (2026).
- **Motion system (`motion.js`)**: Focused, zero-gimmick GSAP choreography (`transform`, `opacity`, `clip-path`, SVG stroke only): crisp `< 0.9s` hero entrance + portrait wipe, section kicker draws, heading rises, IaC Sentinel step-by-step path draw (no scroll hijacking/pinning), pipeline packet flow, Experience rail draw, stack icon stroke draws, achievement wipes, FLIP-style lightbox, and full `prefers-reduced-motion`, no-JS, and no-GSAP visibility fallbacks.
- **Accessibility, SEO & security**: Focus-trapped lightbox (`inert` landmarks, touch swipe, Escape), mobile drawer scroll lock & focus restoration, live desktop navbar section readout, self-hosted GSAP 3.12.5 + ScrollTrigger, `Person` JSON-LD, `robots.txt`, `sitemap.xml`, branded `404.html`, and `vercel.json` security/cache headers.

## Run locally

```bash
npx serve .
# or: python3 -m http.server 8000
```

## Deploy

Auto-deploys on push to `main` via Vercel (`DevUmeshh/umesh.portfolio`).

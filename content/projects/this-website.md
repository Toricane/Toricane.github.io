---
title: "prajwal.is-a.dev"
description: "Personal engineering portfolio built as a custom Quartz 5 plugin with a Git-style project timeline, animated Vancouver harbour, discovery filters, and agent-readable Markdown endpoints."
date: "2024-03-21"
pause: "2024-06-05"
restart: "2025-08-19"
pause1: "2026-05-19"
restart1: "2026-08-28"
node: "2024-05-25"
node1: "2026-04-22"
node2: "2026-10-12"
from: "Independent"
significance: featured
role: "Sole designer and developer across four site generations, from static HTML to Astro and a custom Quartz 5 plugin"
outcome: "Maintained across 160+ commits since March 2024, publishing 40 projects, awards, social cards, and static agent endpoints from Markdown"
tags:
  - TypeScript
  - Preact
  - Quartz
  - Web
---

## Overview

I wanted someone with thirty seconds to grasp what I build, and someone with ten minutes to follow a project from an early sketch to a working prototype. Both visitors start on the same page, backed by a single folder of Markdown notes that compiles into the landing story, collection views, timeline graph, social preview cards, and plain-text endpoints for tools and agents.

## Role and constraints

I design, build, and maintain the entire site and its custom Quartz 5 plugin on my own. Everything deploys as static files to GitHub Pages with no backend database or runtime API dependencies, so every view—from the project archive and predictive search to the Substack newsletter preview and Open Graph cards—has to work at build time or cleanly in the browser.

## Engineering notebook

### Markdown as a single source of truth

Each project and award lives as one Markdown note with structured frontmatter. The first image under `## Gallery` becomes its card cover, timeline thumbnail, and framed social preview; images placed inside the body stay where they are written so early sketches can sit in the story without becoming the face of the project. An image-variant script generates `small/` (800px) and `preview/` (256px) WebP sizes so gallery grids and timeline rows never download full-resolution originals until a visitor opens the lightbox.

### Drawing Vancouver twice

The homepage opens with a procedural pixel-art scene of Vancouver's False Creek harbour (`harbourLandscape.ts` and `harbour.ts`). Solar elevation calculated from Vancouver's coordinates drives the sky, glass reflections, snowline, foliage, and city lights independently of the site's light/dark theme, with seasonal details like spring petals, summer sailboats, autumn leaves, and snow. The footer pairs that procedural skyline with an aerial photograph processed with ordered dithering so you can still trace the shoreline around downtown and Burrard Inlet.

![The Vancouver waterfront in the light of the setting sun.](/assets/vancouver-footer.webp)

### Git-style project timeline

`projectTimeline.ts` turns project `date`, `modified`, `pause`/`restart`, `node`, and `parent`/`series` frontmatter into a vertical lane graph. Overlapping projects pack into separate lanes, hiatuses switch to dashed segments, and branch curves only appear when a real lineage relationship is recorded. Each lane's colour is extracted from the project's lead thumbnail at build time (`thumbnailColor.ts`) and adjusted in OKLCH for light mode so the homepage rail and archive timeline share the same hue without washing out.

### Discovery, search, and entry navigation

The archive supports shareable interest views (`projectFocus.ts`), concept-aware predictive search with inline completions (`collectionSearch.ts`), and evidence filters derived from published links and `## Engineering notebook` sections (`projectDiscovery.ts`, `projectEvidence.ts`). Opening an entry from a gallery card or photo reel updates the address bar in a modal while keeping every project reachable at its own full URL, with curated related-project recommendations (`relatedProjects.ts`) and build-time social cards (`ogImage.tsx`).

### Theme system, newsletter, and agent endpoints

An inline pre-paint script initializes light or dark mode before first paint, and the header toggle animates across the page with a radial View Transition reveal (`themeTransition.ts`). Substack RSS is resolved once at build time with a last-good cache and verified fallback (`newsletter.ts`), keeping the browser free of third-party RSS proxies and automatically aging out previews older than four months. Alongside the HTML site, `PortfolioMarkdown` (`markdown.tsx`) emits static Markdown mirrors for every published page—such as [this page in Markdown](/projects/this-website.md)—plus `/llms.txt` and `/search-index.json` so search tools and coding agents can read the portfolio directly.

## Process

The site has gone through four distinct generations in Git history rather than sitting frozen after launch:

- **March–June 2024 (Static HTML start):** Initial repository and `prajwal.is-a.dev` CNAME in March 2024, followed by a barebones HTML/CSS/JS homepage in May and a small Connect 4 page in June before a fourteen-month pause.
- **August 2025–April 2026 (JSON portfolio and build pipeline):** A full overhaul in August 2025 introduced tabbed project, hackathon, and award views driven by `data.json`, a coverflow reel, gold/silver highlights, preview image compression, and light/dark mode. Iterative passes through December 2025 and spring 2026 refactored performance and replaced dynamic client-side rendering with a static build step, responsive images, and minified bundles in April 2026.
- **May 2026 (Astro and Obsidian Markdown):** Rewrote the codebase in Astro and moved collection data into Obsidian-friendly Markdown notes, adding automated desktop and mobile Lighthouse checks.
- **August 2026–present (Quartz 5 plugin architecture):** Migrated from Astro to a custom Quartz 5 plugin in late August 2026 so notes, backlinks, and publishing share one pipeline. Fall 2026 consolidated hackathons into projects, added thumbnail-derived timeline colours, adaptive themes, a scrollable story homepage, and agent-readable Markdown exports; December 2026 introduced the animated Vancouver harbour, pixel-art collection rooms, engineering notebooks, interest-based discovery, predictive search, evidence filters, and curated related projects.

## Result

The site is continuously maintained across 160+ personal commits on `main` and `v5`, publishing 40 projects, awards, responsive image variants, build-time Open Graph cards, `/llms.txt`, and `/search-index.json` from Markdown with automated typechecks, unit tests, and Markdown output validation before GitHub Pages deployment.

## Gallery

![prajwal.is-a.dev homepage featuring the procedural pixel-art Vancouver harbour at night.](/assets/tab-panels/prajwal-is-a-dev.webp)

![October–November 2026 Quartz 5 scrollable homepage with a blueprint grid, copper accents, highlight cards, and photo reel.](/assets/tab-panels/prajwal-is-a-dev-quartz-v2-2026.webp)

![August–October 2026 initial Quartz 5 single-viewport homepage pairing the inline-icon bio and collection counters with the photo reel and Substack card.](/assets/tab-panels/prajwal-is-a-dev-quartz-v1-2026.webp)

![August 2025–August 2026 dark-mode coverflow portfolio from the JSON-driven static build and Astro era, featuring inline link icons, social bar, Substack preview, and coverflow reel.](/assets/tab-panels/prajwal-is-a-dev-coverflow-2026.webp)

![May–June 2024 original static HTML/CSS/JS homepage with a full-screen northern lights silhouette hero.](/assets/tab-panels/prajwal-is-a-dev-static-2024.webp)

## Links

- [Website](https://prajwal.is-a.dev/)
- [GitHub](https://github.com/Toricane/Toricane.github.io)
- [Timeline layout](https://github.com/Toricane/Toricane.github.io/blob/v5/site-plugins/portfolio/src/projectTimeline.ts)
- [Vancouver scene](https://github.com/Toricane/Toricane.github.io/blob/v5/site-plugins/portfolio/src/harbourLandscape.ts)
- [Site guide for agents](/llms.txt)

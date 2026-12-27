---
title: How this site works
description: I built a Quartz plugin that turns my Markdown notes into the project archive, timeline and stories on this site.
date: 2026-08-28
from: Independent
significance: standard
tags:
  - TypeScript
  - Preact
  - Quartz
---

## Overview

I wanted someone with thirty seconds to see what I build, and someone with ten minutes to be able to follow a project from a whiteboard sketch to a working prototype. Both people start on the same page.

## Engineering notebook

### Drawing Vancouver twice

The skyline at the top of the homepage is a scene drawn in code. The one at the bottom started as an aerial photograph. I used ordered dithering to suggest the changing colour of the light with a repeating pattern of pixels. You can still trace the shoreline around downtown and follow Burrard Inlet into the distance.

![The Vancouver waterfront in the light of the setting sun.](/assets/vancouver-footer.webp)

### One note, several views

I keep a Markdown file for each project. The first photo under Gallery becomes its cover. A sketch I put in the middle of the write-up stays there, so I can show an early idea without making it the face of the project.

The timeline uses start and end dates to put overlapping projects in separate lanes. If I pause a project, the line turns dashed until I pick it up again. Two projects only branch when I record a relationship between them.

### Sharing a project

Opening a project from the gallery updates the address bar. I can send someone that URL and they get the full article, even if they’ve never opened the homepage. The build also generates a share image for each page.

To read the source as plain text, try [this page in Markdown](https://prajwal.is-a.dev/projects/this-website.md) or start at [the site guide](/llms.txt).

## Links

- [GitHub](https://github.com/Toricane/Toricane.github.io)
- [Timeline layout](https://github.com/Toricane/Toricane.github.io/blob/v5/site-plugins/portfolio/src/projectTimeline.ts)
- [Vancouver scene](https://github.com/Toricane/Toricane.github.io/blob/v5/site-plugins/portfolio/src/harbourLandscape.ts)

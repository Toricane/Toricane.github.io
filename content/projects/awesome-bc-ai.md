---
title: "Awesome BC + AI"
description: "Built the original searchable Astro directory and project submission workflow for the BC + AI community."
date: "2026-03-23"
modified: "2026-05-07"
from: "BC + AI Ecosystem"
significance: standard
role: "I started the repository and built the first Astro site, directory search, and contribution workflow."
tags:
  - Astro
  - Web
  - Open Source
  - Community
---

## Overview

A directory is only as useful as the projects people add to it. For this one, I wanted a community member to be able to submit a project without learning the site’s content schema or setting up a local development environment.

## Role and constraints

I started the repository in March 2026 and built the initial Astro directory in May. The site needed to publish on GitHub Pages and let maintainers review new listings through the repository.

## Process

I [moved the directory to Astro](https://github.com/bc-ai-ecosystem/awesome-bc-ai/commit/cbdd7afbd), with each project stored as Markdown alongside its optional image. I built a form that generated the Markdown file so contributors could download it and submit it through GitHub. Once a maintainer merged the pull request, GitHub Actions rebuilt the site. I added [directory search and support for dates and videos](https://github.com/bc-ai-ecosystem/awesome-bc-ai/commit/6ddf5ce76) in the May version.

## Result

The first site gave the community a searchable directory and a documented way to add projects. Later in 2026, maintainer `WalksWithASwagger` expanded the listings, led the [visual redesign and meetup archive](https://github.com/bc-ai-ecosystem/awesome-bc-ai/commit/c70ea735c), and added a people index and broader search. The live site shows that later work.

## Gallery

![The May 2026 project submission form that generated Markdown for contributors to upload to GitHub.](/assets/tab-panels/awesome-bc-ai-submission.webp)

## Links

- [Current directory](https://bc-ai-ecosystem.github.io/awesome-bc-ai/)
- [Original Astro version and submission instructions](https://github.com/bc-ai-ecosystem/awesome-bc-ai/tree/6ddf5ce76)
- [Current GitHub source](https://github.com/bc-ai-ecosystem/awesome-bc-ai)

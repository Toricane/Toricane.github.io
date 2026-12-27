---
title: "cell-safe (1st Place)"
description: "Modeled Waterfront Station emergency transport and shelter scenarios from 8.06M synthetic cellular records."
when: "2026/09"
from: "Data Intelligence for Smarter Communities"
significance: spotlight
role: "Databricks medallion pipeline, database schema, and emergency-response scenario design with Five Bars 3G"
outcome: "1st place and $3,000 team prize at Data Intelligence for Smarter Communities"
tags:
  - hackathon
  - In-Person
  - Winner
---

## Overview

Our team, Five Bars 3G, built cell-safe for the Rogers, UBC, and Databricks hackathon to estimate how many people near Waterfront Station would need transport, shelter, or supplies if a crossing or transit route closed. The prototype turns synthetic cellular activity into minute-level crowd summaries layered over community hubs, road closures, and transit options.

## Role and constraints

I designed the database schema and Databricks medallion pipeline and helped develop the emergency-response scenario. Rogers, UBC, and Databricks supplied synthetic cellular attachment records for the challenge rather than live operational telemetry, so our scenario model had to keep its assumptions explicit.

## Process

Using Spark, SQL, Delta Lake, and Databricks, I built a medallion pipeline that aggregated 8,060,012 synthetic cellular attachment records into 437,760 minute-level activity rows by time and region. We mapped 36 home origins into four geographic buckets, and I checked that the four bucket counts reconciled back to the overall totals instead of assuming the rollup held.

We layered those activity summaries with community hubs, road closures, and transit information so an operator could test how transport, shelter, and supply needs shift when specific crossings close.

## Result

Five Bars 3G won first place and a $3,000 team prize at the Data Intelligence for Smarter Communities hackathon.

The dashboard relies on historical synthetic session counts and stated scenario assumptions. A phone's recorded home origin alone cannot show where someone wants to go or what help they need.

## Gallery

![Cell Safe situation dashboard showing Waterfront Station activity and home regions.](/assets/tab-panels/cell-safe-website.webp)

![Five Bars 3G presenting Cell Safe.](/assets/tab-panels/cell-safe-presentation.webp)

![Five Bars 3G with hackathon organizers and judges.](/assets/tab-panels/cell-safe-group.webp)

## Links

- [Website](https://cell-safe.vercel.app/)
- [GitHub](https://github.com/Toricane/ubc-rogers-databricks-hackathon-team-1)
- [Presentation](https://canva.link/deq07x3voksq7o3)
- [First-place award](/awards/data-intelligence-hackathon-first-place)

<!-- Sources: resume.md; linkedin_export/posts.md, 2026-10-01; repository README and pipeline validation. Hackathon occurred in September; October is the post date. -->

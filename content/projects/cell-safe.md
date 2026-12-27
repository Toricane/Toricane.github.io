---
title: "cell-safe (1st Place)"
description: "Modeled Waterfront Station emergency transport and shelter scenarios from 8.06M synthetic cellular records."
when: "2026/09"
from: "Data Intelligence for Smarter Communities"
significance: spotlight
role: "I designed the database, built the Databricks pipeline and helped model crossing closures."
outcome: "1st place and $3,000 team prize at Data Intelligence for Smarter Communities"
tags:
  - hackathon
  - In-Person
  - Winner
---

## Overview

If a crossing closed, how many people near Waterfront Station would need a ride home or a place to stay? Our team, Five Bars 3G, built a dashboard for the Rogers, UBC, and Databricks hackathon to explore that question.

## Role and constraints

I designed the database schema and built the Databricks pipeline. The organizers supplied synthetic records of phones connecting to the network. Those records gave us a way to estimate activity near the station, but we had to make assumptions about where people would go.

## Engineering notebook

### Checking the four regions

I used Spark, SQL and Delta Lake to turn 8,060,012 synthetic records into 437,760 rows summarizing activity by minute and region. We grouped 36 home origins into four regions. To check that grouping, I added up the counts for the four regions and compared the sum with the overall total.

At 5 p.m. on July 22, 2026, the synthetic data showed 378 active sessions from the Waterfront area, 861 from elsewhere in Vancouver, 1,918 from the rest of Metro Vancouver and 1,215 from outside it. That adds up to [4,372 active sessions](https://github.com/Toricane/ubc-rogers-databricks-hackathon-team-1#dataset-and-demonstration). Across all 437,760 rows, the four counts always matched the total.

### Closing a crossing

The dashboard paired those counts with community hubs, road closures and transit options. We could close a crossing in the model and see how the estimated demand for transport, shelter and supplies changed.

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

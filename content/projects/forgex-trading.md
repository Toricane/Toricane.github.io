---
title: ForgeX Trading
description: "Forex and futures backtesting platform with historical chart replay, simulated orders, and QuestDB data."
date: 2026-05-26
modified: 2026-08-06
from: ForgeX Trading
significance: spotlight
role: "Founding full-stack engineer; built the core app, chart replay, QuestDB candle ingestion, and handoff"
outcome: "Launched initial platform; 150+ users reported by October 2026 after handoff and continued development"
tags:
  - Python
  - FastAPI
  - React
  - QuestDB
  - FinTech
---

## Overview

ForgeX lets you step through historical prices, place simulated trades and review them in a journal. The tricky part was keeping the chart from revealing what happened next.

## Role and constraints

I built the first trading terminal in React and the market data service in Python and FastAPI. Advay led the product vision. I chose the architecture, implemented simulated buying and selling, and helped new developers take over the codebase.

## Keeping future prices off the chart

A candle summarizes prices over a period of time. Imagine pausing a five-minute chart at 10:02. If the chart loads the finished 10:00 candle, it gives away the next three minutes of trading.

When I worked on the TradingView integration, I kept the candle still forming out of the historical results. I sent updates for that candle separately, so the chart could move forward without resetting the trader’s view on every tick.

I wrote tests for what happens at the edges of a replay. They check that future candles stay hidden, that a new interval gets a new timestamp and that an update to one timeframe stays off charts using other timeframes.

## Filling gaps in market data

The terminal needed older prices when someone scrolled back and recent prices when the database fell behind. I stored candles in QuestDB and updated them in batches. I limited each backfill or catch-up request to 30 days so a long gap couldn’t trigger a single oversized download.

I also wrote a tool to import missing trading pairs from a backup without overwriting the data already on the machine.

## Result

By October 2026, the team reported more than 150 users, two months after my handoff.

I documented how to deploy the app and helped with the migration. My last changes in August focused on chart replay. The team continued developing ForgeX after I left.

## Gallery

![Market replay with an active simulated trade and stop-loss and take-profit levels.](/assets/tab-panels/forgex-replay.webp)
![Dashboard with account performance, trade distribution, and recent replay sessions.](/assets/tab-panels/forgex-dashboard.webp)
![Trade review with entry and exit chart captures and reflection fields.](/assets/tab-panels/forgex-trade-review.webp)
![Performance analytics with an equity curve and trading statistics.](/assets/tab-panels/forgex-analytics.webp)
![AI coaching report with an edge rating and strategy analysis.](/assets/tab-panels/forgex-ai-coaching.webp)
![Simulated order entry with direction, order type, quantity, and risk controls.](/assets/tab-panels/forgex-order-entry.webp)

## Links

- [Website](https://forgextrading.com/)

<!-- Dates use the first commit and last verified contribution in the local checkout; the resume records May–August 2026. Sources: fx-project Git history, README.md and HANDOFF.md; published resume; user-confirmed role in the resume chat. Screenshots are from the local Finance/screenshots archive. -->

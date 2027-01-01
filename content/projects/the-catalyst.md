---
title: "The Catalyst"
description: "AI mentor prototype with persistent memory, goal tracking, daily reflection rituals, and model fallbacks."
date: "2025-09-30"
pause: "2025-11-01"
restart: "2026-06-19"
modified: "2026-06-19"
from: "Independent"
significance: standard
tags:
  - Python
  - FastAPI
  - AI
  - Productivity
---

## Overview

The Catalyst explores how a mentor can retain context across conversations and connect daily reflections to a longer-term goal.

## Role and constraints

> [Replace with: what you personally owned, who you worked with, and the practical constraints.]

## Process

Short-term context and synthesized long-term memory inform different mentoring modes. Function calls update goals, logs, and streaks; a CLōD model path falls back to Gemini through LiteLLM. The interface displays ritual history and momentum statistics.

At my October 10, 2025 workshop at Ethos Lab, I walked through how I used AI to brainstorm, plan, and build The Catalyst. [See the walkthrough on slide 17 (PDF)](/assets/ethos-lab-how-to-get-the-most-out-of-ai-2025-10-10.pdf#page=17).

## Result

Implemented a locally runnable mentoring application with documented retry, quota, and fallback behavior.

## Reflection

> [Replace with: what you learned, what you would change, and what you would test next.]

## Gallery

![The Catalyst interface with a generic project goal and an example mentoring conversation.](/assets/tab-panels/the-catalyst.webp)

## Links

- [GitHub](https://github.com/Toricane/TheCatalyst)

<!-- Sources: https://github.com/Toricane/TheCatalyst; screenshot of the running interface with user-authorized generic example content replacing personal information.
Review: Development phases inferred from source commits: September–November 2025, then June 2026. The pause follows 285eac7 (system prompt); substantive implementation restarts at 5e99dea on June 19. June 15 documentation-only changes do not end the pause. Commit inactivity is evidence of a code-development gap, not proof that no planning happened between phases. -->

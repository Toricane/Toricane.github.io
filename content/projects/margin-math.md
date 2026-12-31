---
title: "Margin Math"
description: "Self-paced math lessons with a narrated whiteboard, draggable diagrams, and practice that runs offline."
date: "2026-12-06"
modified: "2026-12-13"
from: "Independent"
significance: featured
role: "I built the whiteboard player, authored lessons from my math notes, and developed the practice and assessment tools."
outcome: "The published course pairs interactive lessons with generated practice, quizzes, and exams."
tags:
  - Education
  - JavaScript
  - Mathematics
---

## Overview

A finished slope diagram tells you where the line ends up. The lesson around it gives you time to predict what will happen when you move a point and see the rise and run change for yourself. I used that distinction to turn Foundations of Math & Pre-Calculus 10 notes into lessons students can work through at their own pace.

## Role and constraints

I built Margin Math as a static web app that can also open directly from a downloaded copy. The lesson player had to keep drawings, equations, and captions in sync during narration, silent playback, and seeking. The same diagrams needed to stay usable when a student opened the completed notes and skipped the lecture entirely.

## Process

I wrote lessons as sequences of timed cues that the player uses to reveal equations, highlight words, and draw on the board. At a practice checkpoint, the player pauses so the learner can drag points on a graph or work out an answer before moving on. I reused those interactive diagrams in the completed notes and in questions that ask students to plot an answer.

For practice, I used seeded question templates so an attempt can be reproduced and a fresh attempt can use different numbers. The grader accepts equivalent expressions where the question allows them and checks the requested form when that distinction matters. Narration clips, fonts, and KaTeX ship with the downloaded app.

## Result

I published lessons across seven Pre-Calculus 10 units, from trigonometry to sequences and finance, with topic practice, unit quizzes, and a cumulative exam. The app also includes a pre-algebra bridge. The slope lesson lets you try the board, diagrams, and playback controls directly.

## Gallery

![The Margin Math slope lesson with a draggable coordinate graph and its rise-over-run calculation.](/assets/tab-panels/margin-math-slope-lesson.webp)

## Links

- [Try the slope lesson](https://prajwal.is-a.dev/margin-math/#lecture/slope)
- [Open Margin Math](https://prajwal.is-a.dev/margin-math/)
- [GitHub source and offline setup](https://github.com/Toricane/margin-math)

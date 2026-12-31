---
title: "Handy Andy ASL Robotic Hand"
description: "Our robotic hand formed American Sign Language (ASL) signs in response to spoken English."
date: "2026-01-01"
modified: "2026-04-12"
from: "Langara College"
significance: spotlight
role: "I led the team, built the pulley mechanism and hardware interface, and wrote the Arduino firmware."
outcome: "The prototype demonstrated fingerspelling and a set of preset gestures triggered by speech."
status: Prototype
tags:
  - Robotics
  - C++
  - Arduino
  - Accessibility
---

## Overview

Speech recognition gave us a sequence of signs. For each one, we knew where the fingers needed to end up. How could we get them there without the hand jerking between positions?

## Role and constraints

As project manager, I coordinated my teammates’ work on speech recognition and the browser interface with my work on the hand. I built the hardware interface and pulley mechanism and wrote the Arduino firmware. Each pose had to account for how far the physical linkage could bend or spread each finger.

## Process

I used nine normalized positions for each pose, covering four finger bends, three gaps between fingers, and two thumb movements. The firmware converted those positions to calibrated PWM values for the servos. I used cubic easing to start and finish each motion gently and added manual servo controls to the browser interface so we could adjust a pose without going through speech recognition.

The browser could ask the Arduino which gestures it supported over serial. The Arduino sent back a `DONE` message when the timed move ended, giving the browser a way to pace a sequence of commands.

## Result

Our prototype formed ASL fingerspelling poses and preset gestures in response to recognized speech. The demo shows the physical hand in motion, and the firmware records how those motions were calibrated and sequenced.

## Reflection

> [Replace with: what you learned, what you would change, and what you would test next.]

## Gallery

![Handy Andy robotic hand prototype with articulated fingers, pulley mechanisms, and servo wiring.](/assets/tab-panels/handy-andy.webp)

## Links

- [Watch demo](https://youtu.be/tpppwLaiaT0)
- [Team GitHub source](https://github.com/falldownstairs/Handy-Andy)
- [Arduino firmware](https://github.com/falldownstairs/Handy-Andy/tree/f817e0896/arduinoConfig)
- [Servo easing implementation](https://github.com/falldownstairs/Handy-Andy/commit/793f434fd)

<!-- Sources: linkedin_export/projects.md for the January start month and team role, falldownstairs/Handy-Andy for the April 12 firmware revision. Gallery photo supplied by the user. -->

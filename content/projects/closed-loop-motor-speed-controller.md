---
title: Closed-loop motor speed controller
description: "Breadboard optical-feedback circuit measuring motor speed and adjusting drive current to match a dial."
date: 2026-11-04
modified: 2026-12-06
from: UBC Engineering Physics (ENPH 259)
significance: spotlight
role: "I traced two wiring faults and used logic analyzer readings to calculate motor speed."
outcome: "The motor stopped at the minimum setting. At the lowest and highest running speeds I recorded, it averaged about 160 RPM and 4,036 RPM over ten seconds each."
tags:
  - Electronics
  - Control systems
  - Digital logic
---

## Overview

For our final ENPH 259 lab, we used a disc with ten holes to turn the motor's rotation into a signal we could count. Each time a hole passed between an LED and a phototransistor, a comparator produced a pulse. Counting those pulses over a fifth of a second gave us a speed reading that the circuit could use to adjust the motor.

## Engineering notebook

### Counting pulses

A latch saved the pulse count just before the counter reset. A resistor ladder converted that count to a voltage, and a proportional-integral amplifier compared it with the voltage from the dial. The amplifier drove a transistor that controlled the motor current.

### Why the motor wouldn’t stop

I traced the motor’s inability to stop at the lowest dial setting to a voltage difference of nearly 1 V between the breadboard’s ground rails. Bridging the rails with a jumper wire brought that difference close to 0 V, allowing the motor to stop completely at the minimum setpoint.

### A changing count and a fixed voltage

While troubleshooting, I could see the saved count changing on the logic analyzer, but the voltage at the output of the ladder's buffer stayed near −3 V. That narrowed the fault to the connection between the ladder and the buffer. I replaced a broken jumper, and the motor responded to the dial again.

## Result

The completed closed-loop controller could bring the motor to a full stop at the minimum setpoint and adjust its speed as I turned the dial. The lowest and highest recorded running speeds averaged about 160 RPM and 4,036 RPM over ten seconds, respectively. I calculated each average from the time the logic analyzer spent at each count, with one count corresponding to 30 RPM.

## Gallery

![Labeled breadboard circuit for the closed-loop motor speed controller](/assets/tab-panels/motor-speed-controller.webp)

![Schematic of the optical feedback circuit, digital counter, and motor drive stage](/assets/tab-panels/motor-speed-controller-schematic.webp)

## Links

- [Final lab report (PDF, 68 pages, 15 MB)](/assets/motor-speed-controller-report.pdf)

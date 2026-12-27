---
title: JARVIS for the Visually Impaired
description: "I mounted a Raspberry Pi and camera on a hat so I could ask questions about my surroundings and hear the answers through earphones."
date: 2024-01-01
modified: 2024-12-19
from: Independent / TKS
significance: spotlight
role: "I wired the hat, wrote its voice and vision software, and trained a wake-word model for the ESP32S3."
outcome: "I demoed the prototype at four Vancouver AI meetups and the TKS Showcase. I still needed feedback from people with visual impairments."
status: Prototype
tags:
  - AI
  - Edge
  - C++
  - Embedded
---

## Overview

In January 2024, I had a Raspberry Pi on hand and wanted to connect a camera to a large language model. I hadn’t figured out who would use it yet. I started wondering if it could describe a scene to someone with a visual impairment fast enough to be useful.

## Role and constraints

For my TKS Focus project, I wired a camera, microphone, earphones, button and battery to the Pi and mounted everything on a hat. I wrote the software that let me ask a question about whatever I was looking at.

I wore the hat on stage at Vancouver AI in May. The mount was fragile, JARVIS sometimes misheard my questions, and web searches failed mid-demo.

## Engineering notebook

### February 2, 2024 · Glasses

I first sketched JARVIS as glasses with a Raspberry Pi on one arm, a battery on the other, and a camera on the bridge.

![Whiteboard sketch (February 2, 2024): glasses-mounted concept with a Raspberry Pi, camera, and battery.](/assets/jarvis-glasses-whiteboard-sketch.png)

### February 29, 2024 · Planning the response

I sketched how a question might turn into a spoken answer. I put stars next to steps that could slow it down, like deciding whether to search the web and reading a page.

![Whiteboard flowchart (February 29, 2024): early flow for activation, photo relevance filtering, optional web search, and speech output.](/assets/jarvis-architecture-whiteboard-flowchart.png)

### How the hat answered a question

I used [Porcupine](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/voice.py#L60-L98) to listen for “Jarvis.” I could also tap the [button on the hat](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/button.py#L28-L65). Either way, the Pi took a photo and Azure transcribed my question.

![JARVIS on the Raspberry Pi, August 28, 2024. The button monitor runs alongside the wake loop. Single questions and conversations share the same speech output.](/assets/jarvis-raspberry-pi-flow.svg)

[Open the full-size flowchart (SVG)](/assets/jarvis-raspberry-pi-flow.svg) · [Raspberry Pi source code](https://github.com/Toricane/jarvis/tree/5b6644d50b2650d3344ea2ace66785984ffadced)

### Raspberry Pi flowchart in words

The button monitor ran alongside the microphone. A tap or the wake word started a question. If Azure returned no transcript, the Pi went back to listening.

For a single question, Gemini 1.5 Flash checked whether the photo was relevant. For a question like “What’s in front of me?” it used the photo to answer. Otherwise, I sent just the text to [Llama 3 70B on Groq](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/ai.py#L107-L135).

I only [searched Google](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/search.py#L195-L255) if the model said it needed more information. If the snippets fell short, the model could pick a page and extract the relevant text.

Saying “conversation mode” started a [separate chat loop](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/superfastconvo.py#L30-L149). I sent Llama the system prompt and everything I’d said in that chat, skipping the photo and web search. When the reply included a farewell, the Pi went back to listening for “Jarvis.”

Both paths used the same speech output. To cut the wait, I [streamed the answer](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/main.py#L73-L187). At the first punctuation break, I sent the opening words to [Azure text-to-speech](https://github.com/Toricane/jarvis/blob/5b6644d50b2650d3344ea2ace66785984ffadced/azurespeech.py#L56-L71) on a background thread. I sent the rest when the stream finished.

### Shrinking JARVIS to an ESP32S3

The hat was bulky, so I learned to solder and built a smaller prototype around a Seeed Studio XIAO ESP32S3 Sense. I switched from MicroPython to C++ after struggling with the camera and microphone. Long compile times made even small changes slow to test.

I trained a custom wake-word model in Edge Impulse and deployed it on the board. When it heard “Jarvis,” the board recorded five seconds of audio and sent the clip to my Python server for processing. The server sent back text and audio. As of the December 19 TKS Focus Showcase, I was still debugging playback through the speaker.

## Result

I won a $1,000 Ingenious+ Regional Award grant and demoed JARVIS at four Vancouver AI meetups and the TKS Showcase. On the Raspberry Pi, I could hear the start of an answer in under two seconds.

## Reflection

After the early demos, I fixed the search bugs and changed how I handled the microphone.

I was considering a custom circuit board small enough to wear as a pin or necklace. I’d heard from local AI practitioners, but I still needed feedback from people with visual impairments, their caregivers and the organizations that support them.

## Gallery

![Wearing the Raspberry Pi hat during my Vancouver AI demo in May 2024.](/assets/tab-panels/vanaimay.webp)

![Compact second prototype hardware: Seeed Studio XIAO ESP32S3 Sense camera board, battery, and antenna.](/assets/tab-panels/2nd_prototype.webp)

![The ESP32S3 and speaker wired on a breadboard for playback tests.](/assets/tab-panels/2nd_prototype_continued.webp)

![Receiving the $1,000 Ingenious+ Regional Award grant.](/assets/tab-panels/ingenious_plus_photo.webp)

## Links

- [GitHub](https://github.com/Toricane/jarvis)
- [TKS Focus Showcase | 2024/12/19](https://tksworld.notion.site/JARVIS-AI-Voice-Assistant-with-Vision-for-the-Visually-Impaired-15cb825036e280a1b04bc4b23943b625)
- [1st Demo (500 reactions) | 2024/04/28](https://www.linkedin.com/posts/prajwal-prashanth_demo-video-of-my-jarvis-project-jarvis-activity-7190196909771268096-mV2p)
- [AI Meetup Demo | 2024/05/30](https://www.linkedin.com/posts/prajwal-prashanth_second-demo-video-of-my-jarvis-project-with-activity-7204007352314851329-QSDR)
- [2nd Prototype Demo | 2024/08/29](https://www.linkedin.com/posts/prajwal-prashanth_vancouverai-futureproofcreatives-healthcarerevolution-activity-7236979912601964544-gUnx)
- [Ingenious+ Regional Award CAD$1K](/awards/ingenious-regional-grant-cad-1k)
- [AI Voice Project | 2024/03/03](https://www.linkedin.com/posts/prajwal-prashanth_create-your-own-ai-voice-assistant-for-free-activity-7169593571602362368-Rn7y)
- [Ingenious+ Regional Award CAD$1K | 2024/04/16](https://www.linkedin.com/posts/prajwal-prashanth_last-tuesday-i-had-the-incredible-opportunity-activity-7188737473236160513-mCiZ)
- [TKS Showcase Demo | 2024/06/09](https://www.linkedin.com/posts/prajwal-prashanth_on-sunday-june-9th-i-demoed-my-jarvis-project-activity-7209208311588528129-9Qt-)
- [BCYDC Spotlight Demo | 2024/06/27](https://www.linkedin.com/posts/bcydc_ai-innovation-tech-activity-7216507096656199680-Gqqm)
- [2nd AI Meetup Demo | 2024/06/27](https://www.linkedin.com/posts/prajwal-prashanth_last-night-at-the-june-future-proof-creatives-activity-7214142470563975170-4g_L)

<!-- Content enrichment sources: resume.md; linkedin_export/projects.md and posts.md; linked repository README and/or Devpost story. -->

---
title: "Open Source in the Discord Python Ecosystem"
description: "Contributed 49 merged pull requests across four Discord Python projects and published two extensions on PyPI."
date: "2021-05-24"
modified: "2022-11-04"
from: "interactions.py and the Discord Python community"
significance: featured
role: "I contributed framework features, bug fixes, and examples, and authored two separately published Python packages."
tags:
  - Python
  - Open Source
  - Discord
---

## Overview

My first merged change to interactions.py was a correction to its getting-started guide. Eight months later I was adding decorators that let developers register actions in Discord’s right-click menus. Along the way, working on a utility bot and writing my own extensions let me see the same APIs from both sides.

## Role and constraints

I submitted changes to four projects maintained by the Discord Python community. Bot developers could respond to slash commands, context menus, message components such as buttons, and ordinary messages. Each had its own event and callback behavior, and the examples needed to show developers how to put those pieces together.

## Process

- **interactions.py** — I added [message and user context menus](https://github.com/interactions-py/interactions.py/pull/417) as decorators, added an [event for command errors](https://github.com/interactions-py/interactions.py/pull/949), and fixed an [automatic deferral bug](https://github.com/interactions-py/interactions.py/pull/1103) that affected callbacks without positional arguments.
- **Astro** — In the Discord utility bot, I added a [search example with button-driven pagination](https://github.com/interactions-py/Astro/pull/10), fixed a [crash when pressing Next on the last page](https://github.com/interactions-py/Astro/pull/15), and improved [creating help threads from messages](https://github.com/interactions-py/Astro/pull/19).
- **wait_for and NAFF** — I added `wait_for_component` to [wait_for](https://github.com/Catalyst4222/wait_for/pull/1) and [NAFF](https://github.com/NAFTeam/NAFF/pull/63) so a coroutine could wait for a component interaction. I also fixed a [case where events stopped responding when multiple waits were pending](https://github.com/Catalyst4222/wait_for/pull/5).
- **My packages** — `slash-help` generated browsable, searchable help from registered commands. `interactions-message-commands` let developers register handlers for prefixed chat messages like `!ping` with a decorator.

## Result

Maintainers merged 33 of my PRs into interactions.py, nine into Astro, four into wait_for, and three into NAFF. I also published both of my extensions on PyPI.

## Gallery

![Merged interactions.py pull request #417, which added decorators for Discord’s message and user context menus.](/assets/tab-panels/discord-python-context-menu-pr.webp)

## Links

- [interactions.py merged pull requests](https://github.com/interactions-py/interactions.py/pulls?q=is%3Apr+is%3Amerged+author%3AToricane)
- [Astro merged pull requests](https://github.com/interactions-py/Astro/pulls?q=is%3Apr+is%3Amerged+author%3AToricane)
- [wait_for merged pull requests](https://github.com/Catalyst4222/wait_for/pulls?q=is%3Apr+is%3Amerged+author%3AToricane)
- [NAFF merged pull requests](https://github.com/NAFTeam/NAFF/pulls?q=is%3Apr+is%3Amerged+author%3AToricane)
- [slash-help source](https://github.com/Toricane/slash-help) · [PyPI](https://pypi.org/project/slash-help/)
- [interactions-message-commands source](https://github.com/Toricane/interactions-message-commands) · [PyPI](https://pypi.org/project/interactions-message-commands/)

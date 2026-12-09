---
title: "Meet Claude Meter: know your Claude usage at a glance"
description: "I wanted to see my Claude Code usage before hitting the wall, so I built a macOS menu bar app. Picking the data source mattered more than the parser."
image: ../../assets/content/claude-meter.jpg
imageAlt: "Claude Meter social card with current-session and weekly Claude usage meters."
pubDate: "2026-06-24T00:00:00.000Z"
tags: ["ai", "macos", "swift"]
---

> Update: [Version 2.0 is out](/claude-meter-v2/) with a redesigned popover and per-account cards. It's still free and open source for macOS. [Download Claude Meter 2.0](https://github.com/jewei/claude-meter/releases/download/v2.0/ClaudeMeter-2.0.dmg).

![Developers in tokens quota anxiety](../../assets/content/developers-in-tokens-quota-anxiety.jpg)

If you live in Claude Code, you know the feeling. You're deep in a task, shipping changes, and then you hit a rate limit. It's the five-hour window you forgot you were burning through, or the weekly cap you didn't see coming. You switch away to check your usage, lose your thread, and the momentum is gone.

I built **Claude Meter** to put those numbers in the macOS menu bar so I can see where I stand before I hit the wall.

> Download the latest `.dmg` installer from releases. <a href="https://github.com/jewei/claude-meter" target="_blank" rel="noopener noreferrer" class="button"> <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"> <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"></path> </svg>
> jewei/claude-meter</a>

## What it shows

Claude Meter is a small macOS menu bar app that tracks two numbers in real time:

- **Current Session.** How much of your rolling five-hour window you've used, and when it resets.
- **This Week.** Your weekly usage across all models, with the reset date.

Progress bars change from green to amber to red as you get close to a limit. Optional notifications fire when you cross your warning or critical threshold.

![Claude Meter popover showing Current Session and This Week usage](../../assets/content/claude-meter-main.jpg)

## No API keys or setup

This is the part I'm most proud of: no API keys, no tokens, no setup.

Claude Code already receives your usage on every request and renders it in its statusline. On first launch, Claude Meter installs a small bridge into your Claude Code statusline configuration that copies that usage payload to the app.

Your existing statusline keeps working as before. Open Claude Meter, and your numbers are already there.

If you need a fallback, Claude Meter also supports the Anthropic OAuth usage API, using the credentials Claude Code already stores, and the claude.ai usage API. For most people, the statusline bridge is enough.

![Claude Meter settings and data source panel](../../assets/content/claude-meter-settings-data-source.jpg)

## Handling multiple sessions and idle time

Most of us run several Claude Code sessions at once across different projects. Each open session caches usage from the last time it talked to the API, so those snapshots sit at slightly different timestamps. Claude Meter reads all of them and picks the freshest reading for each window, rather than displaying whichever session happened to write last.

It also accounts for idle time. Because Claude's limits are rolling windows, an expired five-hour window resets to zero. Leave your Mac overnight and come back, and Claude Meter shows **0%** instead of yesterday's stale percentage.

## Other details

- **Widget.** Add a Claude Meter widget to your desktop or Notification Center.
- **Custom thresholds.** Set your own warning and critical percentages.
- **Notifications.** Trigger alerts only when you cross those thresholds.
- **Launch at login and auto-updates.** Install once and stay current.

![Claude Meter settings and notifications panel](../../assets/content/claude-meter-settings-notifications.jpg)

## Local-first and private

Claude Meter reads data that is already on your Mac and keeps it there. Session keys and tokens stay in the macOS Keychain and are never logged.

The built-in diagnostics tool strips email addresses, home directory paths, and session identifiers before anything is copied or shown, so you can share a bug report without sharing your life.

## Get it

Download Claude Meter 1.0, move it to Applications, and open it. If you use Claude Code, your usage shows up right away.

The source is on [GitHub](https://github.com/jewei/claude-meter), where you can open an issue or send a pull request.

[![Claude Meter GitHub](../../assets/content/claude-meter-github.jpg "Claude Meter: a free, open-source macOS menu bar app")](https://github.com/jewei/claude-meter)

---

_Claude Meter is an independent community project and is not affiliated with or endorsed by Anthropic._

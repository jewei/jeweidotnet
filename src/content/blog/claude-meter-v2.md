---
title: "Claude Meter 2.0: your Claude usage as energy"
description: "Claude Meter 2.0 shows your Claude usage as the energy you have left, with a card per account and settings to make it yours. Free and open source for macOS."
image: ../../assets/content/claude-meter-v2.jpg
imageAlt: "Claude Meter 2.0 social card with energy levels for personal, team, and family Claude accounts."
pubDate: "2026-06-26T00:00:00.000Z"
tags: ["ai", "macos", "swift"]
---

When I [released Claude Meter](/introducing-claude-meter/), it had one job: put your Claude usage in the macOS menu bar so a rate limit wouldn't catch you mid-task. That job hasn't changed.

But the popover behind that number was a tidy spreadsheet of gray bars and gray numbers. Very Correct, very forgettable. For 2.0, I rebuilt the interface around a different framing. Instead of watching a quota climb toward 100%, you see the energy you have left and spend it down.

![Two Claude Meter popovers side by side in the new style.](../../assets/content/claude-meter-2-display-types.jpg)

## The short version

Claude Meter is a free, open-source macOS menu bar app that shows your 5-hour session window and weekly Claude limits right next to the clock. It reads the usage data Claude Code already writes to your Mac, so there's nothing to configure and nothing leaves your machine. The original write-up is in [Meet Claude Meter](/introducing-claude-meter/).

Everything below is new in 2.0.

![A close-up of the macOS menu bar showing the Claude Meter icon among other icons near the clock](../../assets/content/claude-meter-2-menubar.jpg)

## Usage as remaining energy

Open the popover and you get a one-line status, such as "You're cruising", "Pace yourself", or "Almost tapped out", followed by a card for each account.

Instead of "84% used" creeping up, the rings or bars deplete as you work. They turn from green to amber to red as your window runs dry. The underlying numbers are identical, but reading what is left makes it faster to decide whether to keep shipping or go touch grass until the window refills.

If you prefer the classic "% used" view, you can switch back in one click.

## A card for each account

If you use more than one Claude account, such as a personal seat and a work seat, rate limits apply per account. Merging them into one average hides which account is actually close to a cap. In 2.0, each account gets its own card with its own rings, 5-hour and weekly windows, and reset countdowns.

You can also customize each card:

- **Name them.** Turn "Default" into "Personal" or "claude-work" into "Work".
- **Tag the plan.** Add a Pro, Max, or Team badge so you can tell seats apart at a glance.

![Per-account view](../../assets/content/claude-meter-2-multi-accounts.jpg)

## Display settings

Version 2.0 adds an **Appearance** tab with three options:

- **Rings or bars.** Pick circular activity rings or horizontal energy bars.
- **Energy left or usage.** Keep the remaining-energy view or switch every ring, bar, and number back to "% used".
- **Menu bar follows.** By default, the menu bar tracks whichever account is nearest its limit. You can pin it to one specific account instead.

![Customization](../../assets/content/claude-meter-2-appearance.jpg)

## What else is in 2.0

The rest of the app got updated to match:

- **Notifications.** A window running low sends a nudge that reads "Running low ⚡ — maybe touch grass? 🌱", and a refill sends "You're refueled! 🎉".
- **Desktop widget.** The widget now uses the same depleting energy rings in light and dark mode.
- **Zero-config setup.** Claude Meter still reads from Claude Code's status line, so installing it is all you need to do.
- **Local-only data.** Usage comes from files already on your Mac, with no middleman server, no account, and no telemetry.
- **Cursor support.** If you also use Cursor, you can opt in to a separate Cursor card.

## Built with Claude

Version 2.0 started as a mockup in Claude's design tool and was built almost end to end with Claude Code. An app for Claude users, polished by Claude itself.

## Download

Claude Meter 2.0 is free, open source, signed, and notarized for macOS 14 and later. Existing installs update automatically.

- [Download Claude Meter 2.0](https://github.com/jewei/claude-meter/releases/latest)
- [Source code and issues on GitHub](https://github.com/jewei/claude-meter)
- [Sponsor the project](https://github.com/sponsors/jewei)

If it saves you from one more rate limit ambush, that's the whole point.

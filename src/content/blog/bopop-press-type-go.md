---
title: "Bopop: press, type, go"
description: "I built Bopop, a keyboard-first launcher for macOS. Local-first, no Accessibility permission, zero dependencies. Free and open source."
pubDate: "2026-07-20T00:00:00.000Z"
tags: ["open-source", "macos", "swift"]
image: ../../assets/content/bopop-press-type-go-og-image.jpg
imageAlt: "Bopop social card with its keyboard launcher showing currency conversion, translation, and calculation results."
---

I built a launcher.

Bopop is a keyboard-first app for macOS. Press a shortcut and a small palette appears over whatever you're doing, on any Space, even over a full-screen app. Type a few characters and hit Return. An app opens, an answer appears, or a snippet lands on your clipboard. Then the palette gets out of the way.

That's the whole idea: press, type, go.

![The Bopop palette showing app results ranked by usage, with filters for Apps, Files, Clipboard, Emoji, and Translate](../../assets/content/bopop-launcher.jpg)

Bopop v0.1.0 is out today, free and open source under the MIT license.

## What it does

Bopop handles the usual launcher tasks. It opens apps ranked by how often you use them, finds files, searches your clipboard history, and lets you pick emoji from a tile grid.

It also answers small questions without opening a browser:

- `2*(3+4)^2` calculates as you type.
- `123myr to usd` converts currencies using cached ECB rates.
- `9am eastern` converts time zones, including half-hour offsets.
- `define serendipity` looks up definitions in the macOS dictionary.
- `t 你好` translates between English and Chinese on-device.
- Pasting a link full of tracking parameters returns a clean URL.

![Bopop converting 123 MYR to US dollars inline, showing $30.05](../../assets/content/bopop-currency.jpg)

![Bopop converting 14:30 London time to the local time zone](../../assets/content/bopop-timezone.jpg)

There's more. System commands such as `lock`, `sleep`, and `empty trash` run from the palette, and your own scripts show up as searchable commands. You also get saved snippets, keyword searches for any website, Quick Look and Reveal in Finder for file results, and a Large Type mode for showing text across the room.

## Local-first, without the asterisk

This is the part I care about most.

Nearly everything Bopop does stays on your Mac. During normal use, its only external request is for public exchange rates, and that happens only when you enter a currency query and the local cache is stale. Translation, dictionary lookups, calculations, clipboard history, and file searches all run locally.

Bopop asks for no Accessibility permission, no Full Disk Access, and no background indexer crawling your home folder. File search uses Spotlight on demand. Bopop does not build its own file index, and it drops the results when you close the palette.

Clipboard history ignores concealed pasteboard entries, so anything copied from a password manager stays out of it.

The UI is a native AppKit panel with no web view, no browser chrome, and no decorative animation. It should feel like part of macOS because, for the most part, it is.

## Get Bopop

Bopop requires macOS 15 or later and an Apple silicon Mac.

Download the DMG from the [releases page](https://github.com/jewei/bopop/releases), or build it yourself. It's a plain Swift package with zero dependencies:

```sh
git clone https://github.com/jewei/bopop
cd bopop
make app
```

Future releases ship through the in-app updater.

This is v0.1.0, and I kept the feature set small on purpose. If something feels off, or a quick answer you rely on is missing, [open an issue](https://github.com/jewei/bopop/issues). I'm listening.

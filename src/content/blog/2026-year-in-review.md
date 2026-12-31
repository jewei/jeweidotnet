---
title: A PHP engineer’s 2026 with coding agents
description: "After fifteen years of PHP, my top GitHub languages in 2026 were Swift and Go. Here is how coding agents changed what I build."
pubDate: "2026-12-04T00:00:00.000+08:00"
updatedDate: "2027-01-01T00:00:00.000+08:00"
tags: ["ai", "open-source", "php"]
---

After more than fifteen years of working with PHP, my 2026 GitHub Wrapped ranked Swift at 49% and Go at 28% as my top two languages. PHP came fourth, at 8%.

PHP was still what I used at work. What changed was everything I built outside it. With coding agents, not knowing a language stopped being enough of a reason to rule out a project.

[![Jewei's GitHub Wrapped 2026 card showing 16,604 commits, a 112-day streak, October as the busiest month, Monday as the busiest day, 34 stars, and top languages Swift 49%, Go 28%, TypeScript 11%, PHP 8%, and Shell 4%](../../assets/content/git-wrapped-2026.webp)](https://git-wrapped.com/2026/jewei)

Nearly 90% of my 16,604 commits happened between September and December. Working with agents changes the shape of Git history. Bug fixes, regression tests, and changelog updates often land as separate commits, and review rounds multiply them quickly. Commit volume measures how often I iterated, not whether the software is any good.

## Building outside PHP

For years, most of the software I built lived on a server or in a browser. This year I spent far more time building desktop applications.

In July, I built [Bopop](/bopop-press-type-go/), a native macOS launcher written in Swift. I wanted something cross-platform, so in September I replaced it with [TinyDash](/introducing-tinydash/), first built with Rust, Tauri, and SolidJS.

I underestimated a trade-off in that setup. Drawing the launcher in a WebView meant running four WebKit helper processes beside a utility meant to stay light. In November, I rewrote [TinyDash](https://github.com/jewei/tinydash) in Go with [MyGo](https://github.com/egoist/mygo) for native UI. The rewrite kept cross-platform support and read the settings and data from earlier releases. In my tests on macOS, dropping the WebView cut memory usage from 93 MB to 36 MB, roughly halved idle CPU usage, and cut startup app indexing time by about 40%.

Two launchers and three implementations in five months meant plenty of rework. Some of that was useful experimentation, and some of it was just that cheap code generation makes starting over tempting when you hit friction.

I also built tools for problems I kept running into:

- [Claude Meter](/introducing-claude-meter/) started in June so rate limits would stop catching me off guard, went through a [2.0 redesign](/claude-meter-v2/), and later added Codex and Cursor support.
- [Jerd](/introducing-jerd/) followed in October as a native Swift app for running local PHP sites over HTTPS with Caddy, databases, mail, and S3 storage.
- [Herdr Bar](/introducing-herdr-bar/) and [herdr-caffeinated](https://github.com/jewei/herdr-caffeinated) came out of running multiple coding agents in terminal panes.
- [mouse-mapper](https://github.com/jewei/mouse-mapper) mapped mouse side buttons that macOS ignored, [Uppa](/uppa/) put a small uptime monitor on Cloudflare Workers, and [Full Page](/full-page-browser-screenshot/) added full-page screenshots to Brave.

I didn't leave PHP behind completely. One of the public packages I'm happiest with is [app-attest-php](https://github.com/jewei/app-attest-php), a zero-dependency library for verifying Apple App Attest attestations and assertions against the pinned Apple root.

## What stuck, and what I dropped

Not everything I built stayed useful.

- **TinyDash** stuck. I use it every day and still love how fast and quiet it feels.
- **Claude Meter** stuck too. I still use it throughout the day to check usage across accounts.
- **Herdr Bar** did its job while I worked in Herdr, until I moved on to T3 Code.
- **Jerd** is one I stopped using myself, so it isn't getting the daily attention it did in October. If you want a native local PHP setup on macOS, I'd point you to [Flock](https://flockphp.com/) instead. I no longer need a dedicated local PHP app because Docker covers what I need.
- **Uppa** still runs. I keep thinking about rewriting it, even though it already does what I need.

## Writing again

My first recorded Codex prompt this year, on May 31, was:

> migrate my website jewei.net which in using ghost blog, to use Astro. what do you need from me?

That started the move from Ghost to Astro, followed by [a redesign](/a-new-look/) in September. Putting the site in a plain Git repository also got me writing again.

Between 2022 and 2025, I published six posts total, with none in 2024. Between June and October this year, I published twelve, including [Claude Code tips](/claude-code-tips/), [the eight levels of AI adoption](/the-eight-levels-of-ai-adoption/), and [a performance review of how I use AI](/a-performance-review-of-how-i-use-ai/). Writing slowed the building down enough to test whether I understood what I had shipped.

I also used Claude as a study partner to pass the AWS Certified AI Practitioner and AWS Certified Cloud Practitioner exams, which are on my [résumé](/resume/).

## How my workflow changed

My local Claude Code and Codex histories recorded more than 6,300 prompts between late May and early December. What I was asking the agents to do changed more than the volume did.

When I started working with coding agents, I worked with one agent in one terminal. I'd describe a change, check the result, and follow up with something like "continue" or "commit your changes."

In September, I asked two models to review my local chat logs and wrote up the findings in [A performance review of how I use AI](/a-performance-review-of-how-i-use-ai/). Both pointed to the same habit. I was better at judging finished output than defining boundaries before work started. One of my most common prompts was "What's next?", an easy way to keep an agent busy whether or not anything else needed doing.

Over the following months, I started giving tighter instructions, attaching screenshots of real UI bugs, and answering design questions directly. I also moved my global agent instructions and skills into one shared repository.

By November, I was regularly using different models to review each other's work. One agent implements a change, another reviews the PR diff, the findings get fixed, and CI verifies the build. Back in June, when I wrote about multi-agent workflows, that part was mostly theory. By November, it was how I worked day to day.

My main setup for driving agents changed along the way too. I went from plain Ghostty terminal tabs to the Herdr TUI, then to the Herdr app, and now to T3 Code. Its Wrapped card starts only in late November, yet it counts 856 prompts and up to 12 agents at once.

![Jewei's T3 Code Wrapped 2026 card showing Opus 5.5 as the main model for 22 days, 12 agents at once, 10 AM as the busiest hour, 856 prompts, 102 prompts in one thread, 27 active days, and a weekly chart from November 23 to December 21 where Claude leads Gemini and Codex every week](../../assets/content/t3-code-wrapped-2026.webp)

Building in Swift, Rust, and Go hasn't made me fluent in any of them. I delegate most of the implementation and debugging to agents, which lets me work in languages I wouldn't have chosen before. My time goes into setting direction, evaluating proposed changes, and checking whether the software behaves the way I intended.

I still miss writing code by hand sometimes. There are problems where doing it myself is satisfying, even if routine implementation isn't always the best use of my time and energy anymore.

What I'm still figuring out is how much technical depth I need to keep in languages outside my main stack when something breaks six months later or dependencies shift.

## Shipping from my phone

By late November, I was shipping products away from home using only my phone, a setup I [wrote about on X](https://x.com/jewei/status/2126519154731852157).

I start by discussing the product specification with ChatGPT on my phone. My Grok bot then reads the conversation from its cloud computer and passes the specification to T3 Code on my MacBook at home, where I can use models such as Claude Opus 5.5 and Gemini 4 Neon to implement and review the work.

![Diagram of the remote development flow: away from home, ChatGPT on mobile produces a product spec that Grok Bot reads from its cloud computer and dispatches remotely to T3 Code on a MacBook at home, which coordinates Claude Opus 5.5 for building, Gemini 4 Neon for cross-model review, and tests and CI in a loop until ready, sending PRs and status back to the phone](../../assets/content/remote-agent-flow.webp "From a spec on my phone through Grok Bot to T3 Code and coding agents running at home.")

Even the habits I spent months refining aged quickly. I spend less time on prompt engineering now. Some of the custom skills and detailed `AGENTS.md` instructions I once relied on have become less necessary as the models have improved.

I no longer carry my MacBook everywhere, and I got my sleep back. The trade-off is the cost of subscriptions across AI services, but I have more time to focus on my health and go outside to touch grass while development keeps running at home.

After fifteen years of PHP, I didn't expect to spend 2026 shipping native desktop apps in Swift and Go. Coding agents made that possible, but they didn't make engineering judgment any less important. If anything, making software easier to build has made deciding what is worth building more important.

> It's not the strongest who survive, but the ones most willing to change.
>
> EDITH, VisionQuest, 2026

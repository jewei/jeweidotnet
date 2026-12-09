---
title: "Uppa: a small uptime monitor at the edge"
description: "A self-hosted uptime monitor and public status page built for Cloudflare Workers."
pubDate: "2026-08-20T00:00:00.000+08:00"
tags: ["open-source", "cloudflare"]
image: ../../assets/content/uppa-og-image.jpg
imageAlt: "Uppa social card with an uptime chart, monitors, and recent incidents."
---

I built Uppa as a self-hosted uptime monitor and public status page for Cloudflare Workers. It checks up to 40 HTTP and HTTPS endpoints once a minute and stores rolling history and incidents in D1.

The status page shows service availability, uptime, latency history, and recent incidents. Two consecutive failed checks confirm an outage, while a single successful check confirms recovery. Uppa can also send generic webhook notifications when status changes.

Administration stays out of the browser. You manage monitors from a local Bun CLI, where you can add, edit, enable, disable, reorder, and remove them, so there's no public admin interface or authentication system to maintain.

[View the live demo](https://edge-uptime.jewei-mak.workers.dev/) or [browse the source code](https://github.com/jewei/uppa).

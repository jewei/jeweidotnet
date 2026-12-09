---
title: "They said PHP is dead"
description: "Is PHP dead? Why PHP earned its bad reputation, how PHP 7 and 8 made it fast and modern, and why Laravel keeps it the workhorse of the web."
pubDate: "2023-08-12T16:00:00.000Z"
updatedDate: "2024-09-22T16:52:22.000Z"
tags: ["php"]
image: ../../assets/content/midwit-php.jpeg
imageAlt: "Midwit meme comparing opinions about PHP and JavaScript across a bell curve."
---

Developers have been declaring PHP dead for more than a decade. The reputation came from real problems in the PHP 5 era, not from what PHP looks like today. Modern PHP 7 and 8, PSR standards, static analysis, Composer, and Laravel turned it into a fast, practical language that still runs most of the web.

## Why developers hated PHP

PHP did not get its bad reputation by accident.

### The spaghetti code era

Early PHP made it easy to mix HTML, SQL, and business logic in the same file. Plenty of teams shipped tangled scripts that were painful to maintain, and that image stuck long after PHP frameworks moved to structured codebases.

### PHP before 7.0 was rough

PHP 4 and PHP 5 ran slowly, had inconsistent standard library APIs, and gained modern language features at a crawl. Outdated tutorials hung around search results for years and taught new developers bad habits.

The most famous takedown from that era is Eevee's 2012 post, ["PHP: A Fractal of Bad Design"](https://eev.ee/blog/2012/04/09/php-a-fractal-of-bad-design/). Around that time, dunking on PHP became the default take online, even while it kept powering millions of production sites.

### PHP took the blame for WordPress

WordPress runs on PHP, and its plugin and theme ecosystem carries a lot of messy code. Blaming PHP for bad WordPress plugins is like blaming a hammer for a wobbly table.

## What modern PHP actually looks like

![Midwit meme comparing PHP and JavaScript](../../assets/content/midwit-php.jpeg)

The PHP you write today is not the PHP from ten years ago.

### PHP 7 and 8 changed the language

PHP 7.0 overhauled the engine, and every release since has pushed the language further:

- **Faster execution.** PHP 7 ran 2 to 3 times faster than PHP 5, and in some benchmarks it beats Python and Ruby on the same hardware.
- **Lower memory usage.** PHP 7 cut memory consumption compared to PHP 5, which matters on small servers and shared hosting.
- **Modern language features.** PHP added scalar and return type declarations, strict typing, anonymous classes, and engine exceptions. PHP 8 added JIT compilation and union types on top of that.

### PHP Standard Recommendations

The PHP Framework Interoperability Group, known as PHP-FIG, published a set of shared standards called PSRs. They cover coding style in PSR-1 and PSR-12, autoloading in PSR-4, and HTTP message interfaces in PSR-7. Libraries and frameworks now fit together instead of inventing incompatible conventions.

### The tools and ecosystem

Modern PHP tooling fixes most of the pain points critics still cite:

- **Static analysis.** Tools like [PHPStan](https://phpstan.org/) and [Psalm](https://psalm.dev/) check types across your codebase before code reaches production.
- **Laravel.** Laravel gives PHP a full-stack framework with clear documentation, clean conventions, and first-party tools such as Horizon for queues and Forge for server deployment.
- **Interactive UIs without a heavy SPA.** [Livewire](https://livewire.laravel.com/) gives you reactive interfaces while keeping most of your logic on the server, similar to Hotwire or Phoenix LiveView.
- **Composer.** If you've fought NPM dependency errors, Composer is a relief. It handles dependency resolution, autoloading, and updates, and it just works.
- **Desktop apps.** [NativePHP](https://nativephp.com/) even lets PHP developers build desktop applications.

### PHP in production

PHP still runs a huge share of the web:

- WordPress, which runs over 40% of the web, is built on PHP.
- Facebook started on PHP and still runs Hack, its compiled dialect.
- Slack, Mailchimp, and Wikipedia all run PHP in production.

According to [W3Techs](https://w3techs.com/technologies/details/pl-php) in 2024, PHP powers about 77.6% of all websites whose server-side language is known. That is not what a dead language looks like.

---

Update. [Laravel](https://blog.laravel.com/accel-invests-57m-into-laravel) raised a $57 million Series A from [Accel](https://www.accel.com/noteworthy/our-series-a-investment-in-laravel-the-future-of-shipping).

---
title: "Laravel Skeleton"
description: "My opinionated Laravel starter template with Pest, Pint, Rector, strict Eloquent defaults, and GitHub Actions preconfigured."
pubDate: "2023-08-12T16:00:00.000Z"
updatedDate: "2024-09-22T16:30:30.000Z"
tags: ["open-source"]
image: ../../assets/content/laravel-skeleton-1.png
imageAlt: "Laravel Skeleton project card with Jewei's portrait and repository statistics."
---

![Laravel Skeleton project screenshot](../../assets/content/laravel-skeleton-1.png)

Every time I start a new Laravel project, I end up repeating the same setup: configuring strict Eloquent defaults, adding formatting and upgrade tools, and wiring up CI. I put my Laravel Skeleton template on GitHub so I can skip that boilerplate.

## Get started

Create a new project with Composer:

```shell
composer create-project jewei/laravel-skeleton
```

## What's included

Here is what the template configures out of the box:

1. **GitHub Actions workflow.** Runs tests, static analysis, and code formatting fixes automatically.
2. **Strict Eloquent defaults.** Turns on Eloquent strict mode by default.
3. **Pest.** Preconfigured for architecture testing.
4. **Faster database tests.** Uses `LazilyRefreshDatabase` instead of `RefreshDatabase`.
5. **Stricter HTTP client.** Blocks stray outbound HTTP requests.
6. **Laravel Pint.** Formats code with the Laravel preset.
7. **Rector.** Includes the Laravel upgrade rule set to make version upgrades easier.
8. **JSON API middleware.** Adds `ResponseWithJson` so API routes return JSON responses consistently.
9. **No Sail.** Removes Laravel Sail, since Docker is more overhead than many projects need.

Browse the source and full configuration on GitHub:

[![GitHub - jewei/laravel-skeleton at jewei.net](../../assets/content/laravel-skeleton-thumb.png "Opinionated Laravel skeleton to scaffold new project configured with best practices.")](https://github.com/jewei/laravel-skeleton?ref=jewei.net)

# jewei.toString()

The personal site of Jewei Mak at [jewei.net](https://jewei.net): technical writing, projects, and a résumé.

Astro 7 static output on Cloudflare Pages. Bun for packages and scripts. Vite+ for formatting, linting, type checks, tests, tasks, and Git hooks. No client framework; about 3 KB of compressed JavaScript.

## Quick start

```sh
vp install          # dependencies (Bun) and Git hooks
vp run dev          # http://localhost:4321
vp run verify       # format, lint, type-check, build, and every test
```

No global `vp`? Use `bunx vp …`.

The rules live in checks: `vp run verify` runs them all, and each failure says what to fix. [AGENTS.md](AGENTS.md) holds the few rules no check can enforce.

## Write a post

```sh
$EDITOR src/content/blog/my-post.md   # copy a recent post's frontmatter
vp run dev                            # drafts show in dev only
vp run verify
```

A new post's picture is its first topic's machine, with the post's number on a sign. To give it a machine of its own, draw one in `src/machines/posts.ts` under the post's slug. The social card uses the same drawing.

## Deploy

Cloudflare Pages builds `main` on every push. CI (`.github/workflows/ci.yml`) runs `vp run verify`, the WebKit browser tests, and Lighthouse.

| Pages setting    | Value                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Build command    | `bun install --frozen-lockfile && bun run build`                      |
| Output directory | `dist`                                                                |
| `BUN_VERSION`    | `1.4.0` or later; `packageManager` pins 1.4.2 locally                 |
| `VP_GIT_HOOKS`   | Optional `0` to skip hook install (`prepare` never fails the install) |

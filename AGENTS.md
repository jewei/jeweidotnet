# AGENTS.md — jewei.net

Jewei Mak's personal site: static Astro pages on Cloudflare Pages. Run every tool through `vp` (Vite+); `vite.config.ts` lists the tasks.

Tests, lints, and the content schema hold the mechanical rules, and each failure message names the fix. This file holds the judgment they cannot check.

1. **Content is the author's.** Change post prose, résumé facts, and page copy only when the user asks. You may fix metadata that a check requires, such as frontmatter or alt text; list those fixes in your report.
2. **New posts stay drafts.** Set `draft: true` and keep it until the user says publish: publishing puts the post in RSS, the sitemap, and the home page.
3. **Done means `vp run verify` passes.** It runs every check CI runs. When a test fails, fix the cause or ask; change a test only when the behaviour it guards is meant to change. `vp test tests/unit` is the fast loop.
4. **Look at visual changes.** Tests catch overflow, contrast, and target sizes, not taste. Run `vp run shots -- <routes> --widths=320,768,1440` and look at every capture, light and dark.
5. **New rules become checks.** When you learn a rule a machine could check, add a test or lint whose message names the fix. Add a line here only for judgment no check can make.

## Before you start

- **Visual work** (CSS, components, layout, motion): read `docs/DESIGN.md`.
- **Writing** (posts, page copy, titles, descriptions): read `docs/CONTENT.md`.

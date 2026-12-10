# Writing for jewei.net

The schema (`src/content.config.ts`) and `tests/unit/content.test.ts` check frontmatter, slugs, topics, images, alt text, and code fences. Copy a recent post's frontmatter. This file is the judgment they cannot check.

## Posts

- **Slug:** 3–5 words a reader would search for. The filename is the URL for good.
- **Title:** it is also the H1, `og:title`, and the social card text. Put the words a reader would search for first. Aim for 40–53 characters: `documentTitle()` in `src/lib/seo.ts` adds ` · Jewei Mak` only while the whole title stays within 65. An essay may keep an opinionated title if it still names the topic.
- **Description:** the meta description and the dek under the title. Aim for 120–160 characters. Lead with the reader's problem or the concrete payoff. The first 120 characters must stand alone, because mobile results cut the rest.
- **Topics:** 1–3 keys from `src/data/topics.ts`; the first is the primary topic (the breadcrumb). Add a topic only when none fits.
- **Code:** add `title="file.ext"` after the language when the reader would create that file.
- **Examples:** use placeholders for paths, hosts, and account names.
- **Social card:** one is generated from the title. Use a custom `image` only for a strong visual the generated card cannot show (the `open-graph-image` skill has the steps).

## Voice

Short paragraphs, one idea each. Open with the point. Prefer specific commands, trade-offs, and results to general advice. Follow the existing post's spelling, British or American. The strongest reference is `src/content/blog/the-eight-levels-of-ai-adoption.md`.

For technical posts, check every command, setting, and version against current official docs, and every external link. Flag first-person claims ("I use", "dozens of times") for the user to confirm.

## Pages

Fixed pages take their title and description from `src/data/pages.ts`. Add a page to `footerNav` in `src/site.config.ts` when visitors need to reach it from every page.

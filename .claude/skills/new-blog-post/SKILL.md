---
name: new-blog-post
description: >-
  Create a new draft blog post for jewei.net. Use when the user provides content
  or an outline for a new post, asks to write a blog post, or wants to publish
  something to the blog.
---

# New blog post — jewei.net

`docs/CONTENT.md` has the title, description, topic, and voice rules. The checks in `vp test tests/unit` cover the rest.

1. Create `src/content/blog/<slug>.md` with `draft: true`, copying a recent post's frontmatter.
2. Write the body from the user's material, in their voice. Every fact, number, and experience comes from them; mark gaps for them to fill.
3. For a technical post, check each command, setting, version, and external link against current official sources.
4. Run `vp test tests/unit` while you write, then `vp run verify`.
5. Report the path, the topics and why, any first-person claims to confirm, and that the post stays a draft until the user says publish. When the user later revises a published post, set `updatedDate` only for real revisions: the page shows it.

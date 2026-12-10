# Design

**The workbench.** A concrete bench with off-white plates screwed to it, one signal orange, heavy tight Geist for display headings, and Geist Mono for panel chrome. Each plate holds one job and has a numbered bar on top. The reading column stays calm: serif text on a plain plate.

`src/styles/tokens.css` holds every value. `tests/unit/styles.test.ts` and the browser tests check tokens, contrast, target sizes, focus rings, and overflow. This file is the judgment they cannot check.

## Principles

1. **Reading is the product.** The 40rem article column stays still and clear; motion and chrome live around it.
2. **Content sits on plates.** The bench (the page background) stays empty. Build from the primitives in `src/styles/base.css` and the components in `src/components/` (`.plate`, `.part` with its numbered bar, `.button`, `.arrow-link`) before you design new chrome. Plates stack one `--section` apart.
3. **One signal, used boldly but rarely.** Orange fills the page-opening plate, the current tab, bar chips, and the one primary button a view may have. Everything else is ink on plate.
4. **Chrome speaks mono.** Labels, tabs, buttons, chips, and metadata are small uppercase Geist Mono. Display headings are heavy Geist; prose is the serif.
5. **Personal, not templated.** Keep the small signatures: the code wordmark, catalogue numbers (`No. 012`), numbered plates, and the portrait that looks back. Add a signature only when it is this site's own.
6. **Understate the copy.** The chrome is loud; the words are plain. State the work and its facts. Counts in a bar (`12 posts`) are facts; stat counters, slogans, and ratings of the work are marketing.
7. **Quiet motion.** Small and purposeful: underline changes, a 3px arrow nudge, buttons that lift on hover and press in on click. The home page alone has an entrance and live details; other pages keep to hover feedback. Reduced motion turns movement off.

## Visual review

Look for these in the screenshots at 320, 768, and 1440, light and dark:

- The reading column has nothing intruding into it; rails and grids collapse cleanly below 64rem.
- Wrapped controls (buttons, chips, nav) still look intentional at 320 and 375.
- Gaps between plates are single; bars and screws sit clear of each other.
- Headings break where `text-wrap: balance` would put them; short ledes end on more than one word.
- Numbers in tables, dates, and stats are tabular.
- Alt text describes the image; captions add information; ledes say something the first paragraph does not.
- Bright screenshots are dimmed in dark mode.

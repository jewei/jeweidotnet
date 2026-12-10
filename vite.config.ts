import { defineConfig } from 'vite-plus';

/**
 * Vite+ is the toolchain for this repo. Astro owns the app's dev server and
 * build; Vite+ runs everything around it:
 *
 *   vp install          install dependencies (delegates to Bun)
 *   vp run <task>       run a task below, with caching and ordering
 *   vp check [--fix]    format (Oxfmt), lint (Oxlint), type-aware checks
 *   vp test             unit and content tests (Vitest)
 *   vp staged           pre-commit checks on staged files (via vp hooks)
 *
 * `build` lives in package.json so Cloudflare Pages can run `bun run build`;
 * `vp run build` runs the same script (uncached: the Markdown step reads dist/).
 */
export default defineConfig({
  run: {
    tasks: {
      dev: { command: 'astro dev', cache: false },
      // A full reset. The Markdown cache drops itself when markdown.ts changes
      // (scripts/markdown-cache.ts), so day-to-day work does not need this.
      clean: { command: 'rm -rf dist .astro node_modules/.astro', cache: false },
      // Generate .astro/types.d.ts (astro:content types). `vp check` needs it,
      // and fresh clones and CI do not have it (.astro/ is gitignored).
      sync: { command: 'astro sync', cache: false },
      preview: { command: 'astro preview', cache: false },
      // Type-check .astro files (tsgolint in `vp check` covers .ts only).
      typecheck: {
        command: 'astro check',
        // astro check regenerates .astro/types.d.ts; do not treat it as input.
        cache: { input: [{ auto: true }, '!.astro/**'] },
      },
      // Tests that read built HTML in dist/.
      'test:build': {
        command: 'vp test tests/build',
        dependsOn: ['build'],
        cache: false,
      },
      // The browser tests again in WebKit (Safari's engine). CI runs it beside
      // verify. Locally, install the engine once: `vp exec playwright install webkit`.
      'test:webkit': {
        command: 'BROWSER=webkit vp test tests/build/browser.test.ts',
        dependsOn: ['build'],
        cache: false,
      },
      // The full gate. CI and agents run this before a PR.
      verify: {
        command: ['vp run sync', 'vp check', 'vp run typecheck', 'vp test tests/unit', 'vp run test:build'],
        cache: false,
      },
      // Screenshots of key pages at key widths into .shots/ (needs a build).
      shots: { command: 'bun scripts/screenshots.ts', cache: false },
      'og:optimize': { command: 'bun scripts/optimize-og-image.ts', cache: false },
    },
  },
  fmt: {
    singleQuote: true,
    semi: true,
    printWidth: 110,
    sortPackageJson: true,
    // Posts and project files are authored content. Never reformat them.
    ignorePatterns: [
      'dist/**',
      '.astro/**',
      'src/content/**',
      'public/**',
      '.claude/**',
      'bun.lock',
      '*.astro',
    ],
  },
  lint: {
    ignorePatterns: ['dist/**', '.astro/**', 'public/**', '.claude/**'],
    options: { typeAware: true, typeCheck: true },
    rules: {
      'no-console': ['error', { allow: ['error', 'warn', 'log'] }],
      // Prove facts to the compiler instead of asserting them: parse external
      // data (zod), narrow, or model the type so the value cannot be missing.
      'typescript/no-explicit-any': 'error',
      'typescript/no-non-null-assertion': 'error',
      'typescript/no-unsafe-type-assertion': 'error',
      'no-restricted-imports': [
        'error',
        { paths: [{ name: 'vitest', message: "Import from 'vite-plus/test'." }] },
      ],
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 30_000,
    // Under load, launching the browser outlasts the 10 s hook default, and UI states such as
    // the copy button's 2 s reset outlast expect.poll's 1 s default.
    hookTimeout: 30_000,
    expect: { poll: { timeout: 5_000 } },
  },
  staged: {
    '*.{ts,mjs,js,json,css,md}': 'vp check --fix',
  },
});

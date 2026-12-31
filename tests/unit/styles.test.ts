/**
 * Design-system rules for every stylesheet: src/styles/*.css and the <style>
 * blocks of .astro files. Runs without a build: `vp test tests/unit`.
 *
 * Each failure message says what to use instead. src/styles/tokens.css is the
 * only place that may define raw values.
 */
import fs from 'node:fs';
import path from 'node:path';
import postcss, { type AtRule, type Declaration, type Node, type Rule } from 'postcss';

const isAtRule = (node: { type: string }): node is AtRule => node.type === 'atrule';
const isRule = (node: { type: string }): node is Rule => node.type === 'rule';
import { describe, expect, test } from 'vite-plus/test';

const root = path.resolve(__dirname, '../..');
const TOKENS = 'src/styles/tokens.css';

function filesIn(dir: string, name: RegExp): string[] {
  return fs
    .readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' })
    .filter((file) => name.test(file))
    .map((file) => path.join(root, dir, file));
}

/** Every stylesheet as [repo-relative file, parsed CSS]. */
const sheets = filesIn('src', /\.(css|astro)$/).flatMap((file) => {
  const rel = path.relative(root, file);
  const raw = fs.readFileSync(file, 'utf8');
  const blocks = file.endsWith('.css')
    ? [raw]
    : Array.from(raw.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g), (match) => match[1]);
  return blocks.map((css) => [rel, postcss.parse(css)] as const);
});

function declarations(skip: string[] = []): { file: string; decl: Declaration }[] {
  return sheets.flatMap(([file, ast]) => {
    if (skip.includes(file)) return [];
    const found: { file: string; decl: Declaration }[] = [];
    ast.walkDecls((decl) => {
      found.push({ file, decl });
    });
    return found;
  });
}

/** The @media conditions around a node, innermost first. */
function mediaAround(node: Node): string[] {
  const conditions: string[] = [];
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isAtRule(parent) && parent.name === 'media') conditions.push(parent.params);
  }
  return conditions;
}

const selectorOf = (decl: Declaration) => (decl.parent && isRule(decl.parent) ? decl.parent.selector : '');
const where = (file: string, decl: Declaration) =>
  `${file}: ${selectorOf(decl).replace(/\s+/g, ' ')} { ${decl.prop}: ${decl.value} }`;

describe('tokens only', () => {
  test('no raw colours outside tokens.css (use a colour token from src/styles/tokens.css)', () => {
    const raw = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;
    const found = declarations([TOKENS])
      .filter(({ decl }) => raw.test(decl.value.replace(/url\([^)]*\)/g, '')))
      .map(({ file, decl }) => where(file, decl));
    expect(found).toEqual([]);
  });

  test('font-family uses var(--sans), var(--mono), or var(--serif)', () => {
    const found = declarations([TOKENS])
      .filter(({ decl }) => decl.prop === 'font-family')
      .filter(({ decl }) => !/^(var\(--(sans|mono|serif)\)|inherit)$/.test(decl.value.trim()))
      .map(({ file, decl }) => where(file, decl));
    expect(found).toEqual([]);
  });

  test('spacing over 4px uses --space-* or another token (small nudges and calc() are exempt)', () => {
    const spacing = /^(margin|padding|gap|row-gap|column-gap|inset)(-|$)|^(top|right|bottom|left)$/;
    const tooBig = (value: string) =>
      Array.from(value.replace(/calc\([^)]*\)/g, '').matchAll(/(-?\d*\.?\d+)(px|rem)\b/g)).some(
        ([, number, unit]) => Math.abs(Number(number)) * (unit === 'rem' ? 16 : 1) > 4,
      );
    const found = declarations([TOKENS])
      .filter(({ decl }) => spacing.test(decl.prop) && tooBig(decl.value))
      .filter(({ decl }) => !mediaAround(decl).some((media) => media.includes('print')))
      .map(({ file, decl }) => where(file, decl));
    expect(found).toEqual([]);
  });
});

describe('custom properties', () => {
  const sources = [
    ...filesIn('src', /\.(css|astro|ts)$/),
    ...filesIn('public', /\.js$/),
    path.join(root, 'astro.config.mjs'),
  ].map((file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
  const all = sources.join('\n');
  const used = new Set(Array.from(all.matchAll(/var\(\s*(--[\w-]+)/g), ([, name]) => name));

  test('every var(--name) has a definition (a typo is silently ignored by the browser)', () => {
    // Defined in CSS or a style attribute (`--b${n}:` counts for --b0, --b1, …),
    // by Astro's font API, by site.js, or by Shiki.
    const definition = /(--[\w-]+)(?:\$\{\w+\})?\s*:|cssVariable: '(--[\w-]+)'|setProperty\('(--[\w-]+)'/g;
    const defined = new Set(Array.from(all.matchAll(definition), (match) => match.slice(1).find(Boolean)));
    const unknown = [...used]
      .filter((name) => !defined.has(name) && !defined.has(name.replace(/\d+$/, '')))
      .filter((name) => !name.startsWith('--shiki-'));
    expect(unknown).toEqual([]);
  });

  test('every token in tokens.css is used (delete the ones that are not)', () => {
    const tokens = Array.from(
      fs.readFileSync(path.join(root, TOKENS), 'utf8').matchAll(/^\s*(--[\w-]+)\s*:/gm),
      ([, name]) => name,
    );
    expect(tokens.filter((name) => !used.has(name))).toEqual([]);
  });
});

describe('design rules', () => {
  test('--accent-mark is decorative: never the colour of text (list markers excepted)', () => {
    const found = declarations()
      .filter(({ decl }) => decl.prop === 'color' && decl.value.includes('--accent-mark'))
      .filter(({ decl }) => !/::marker\s*$/.test(selectorOf(decl)))
      .map(({ file, decl }) => where(file, decl));
    expect(found).toEqual([]);
  });

  test('hover motion runs only inside @media (hover: hover)', () => {
    const moves = /^(transform|translate|scale|rotate|animation)$/;
    const found = declarations()
      .filter(({ decl }) => moves.test(decl.prop) && selectorOf(decl).includes(':hover'))
      .filter(({ decl }) => !mediaAround(decl).some((media) => /hover:\s*hover/.test(media)))
      .map(({ file, decl }) => where(file, decl));
    expect(found).toEqual([]);
  });

  test('no pill corners (999px): corners are --radius-1, --radius-2, or --radius-3', () => {
    const found = declarations()
      .filter(({ decl }) => decl.prop.startsWith('border') && decl.prop.endsWith('radius'))
      .filter(({ decl }) => /\b9{3,}(px|rem)\b/.test(decl.value))
      .map(({ file, decl }) => where(file, decl));
    expect(found).toEqual([]);
  });

  test('code blocks are styled through .astro-code (Shiki output), never .shiki', () => {
    const found = sheets.flatMap(([file, ast]) => {
      const hits: string[] = [];
      ast.walkRules((rule) => {
        if (/\.shiki\b/.test(rule.selector)) hits.push(`${file}: ${rule.selector}`);
      });
      return hits;
    });
    expect(found).toEqual([]);
  });
});

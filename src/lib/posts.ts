import { getCollection, type CollectionEntry } from 'astro:content';
import type { TopicKey } from '../data/topics';
import { type Drawing, postMachine } from '../machines';
import { site } from '../site.config';

type Entry = CollectionEntry<'blog'>;

/** A published post with its catalogue number and its machine. */
export type Post = Entry & {
  /** Position in publication order, oldest first: "007". Shown as "No. 007". */
  number: string;
  /** The picture on its card, its article, and its social card. */
  machine: Drawing;
};

/**
 * Publication order, oldest first. Posts on the same date sort by id: the
 * collection's own order can change between builds, and so would the
 * catalogue numbers and the newer/older links.
 */
function oldestFirst(a: Entry, b: Entry): number {
  return a.data.pubDate.getTime() - b.data.pubDate.getTime() || a.id.localeCompare(b.id);
}

/**
 * Published posts, newest first. Drafts never leave this function. Numbers and
 * machines are given out here, once, so no page can show a post without them.
 */
export async function getPosts(): Promise<Post[]> {
  const entries = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return entries
    .sort(oldestFirst)
    .map((entry, index) => {
      const number = String(index + 1).padStart(3, '0');
      return { ...entry, number, machine: postMachine(postSlug(entry), entry.data.tags[0], number) };
    })
    .reverse();
}

export function postSlug(post: Entry): string {
  return post.id.replace(/\.mdx?$/, '');
}

export function postUrl(post: Post): string {
  return `/${postSlug(post)}/`;
}

export function lastModified(post: Post): Date {
  return post.data.updatedDate ?? post.data.pubDate;
}

/** Words per minute for reading time. Code and MDX statements do not count. */
export function readingMinutes(body: string | undefined): number {
  if (!body) return 1;
  const prose = body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/^\s*(?:import|export)\s.*$/gm, '');
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

const shortDate = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: site.timeZone,
});

const longDate = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: site.timeZone,
});

export const formatDate = {
  short: (date: Date) => shortDate.format(date),
  long: (date: Date) => longDate.format(date),
};

const stopWords = new Set(
  'about after again build building from have into more software that their this using what when with your'.split(
    ' ',
  ),
);

function terms(post: Post): Set<string> {
  return new Set(
    `${post.data.title} ${post.data.description}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .split(' ')
      .filter((term) => term.length >= 4 && !stopWords.has(term)),
  );
}

/** The posts nearest to this one: by shared topics, then shared title and description terms, then recency. */
export function relatedPosts(post: Post, posts: Post[], limit = 3): Post[] {
  const tags = new Set(post.data.tags);
  const own = terms(post);
  return posts
    .filter((candidate) => candidate.id !== post.id)
    .map((candidate) => ({
      candidate,
      score:
        candidate.data.tags.filter((tag) => tags.has(tag)).length * 10 +
        [...terms(candidate)].filter((term) => own.has(term)).length,
    }))
    .sort((a, b) => b.score - a.score || oldestFirst(b.candidate, a.candidate))
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}

/** Topic keys with post counts, most used first. */
export function topicCounts(posts: Post[]): [TopicKey, number][] {
  const counts = new Map<TopicKey, number>();
  for (const post of posts) for (const tag of post.data.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

import type { Article } from './fetch.js';
import type { Topic } from './types.js';

export interface Cluster {
  articles: Article[];
  outlets: Set<string>;
  topic: Topic;
  latest: Date;
  score: number;
}

const STOPWORDS = new Set(
  ('a an the and or but of to in on at for with by from as is are was were be been it its this that these those ' +
    'after before over under into about amid says say said new how why what who will would could can may up out ' +
    'not no his her their they he she we you i our your vs live latest update updates news report reports')
    .split(' '),
);

export function tokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
      // crude stemming so "tariff"/"tariffs" match
      .map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w)),
  );
}

function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  // overlap coefficient: robust when one headline is much longer than the other
  return shared / Math.min(a.size, b.size);
}

/**
 * Group articles about the same story by headline word overlap (union-find),
 * then rank groups by how many distinct outlets cover them, with a recency boost.
 */
export function clusterArticles(articles: Article[], threshold = 0.5, minShared = 2): Cluster[] {
  const toks = articles.map((a) => tokens(a.title));
  const parent = articles.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));

  for (let i = 0; i < articles.length; i++) {
    for (let j = i + 1; j < articles.length; j++) {
      const sim = similarity(toks[i], toks[j]);
      let shared = 0;
      for (const w of toks[i]) if (toks[j].has(w)) shared++;
      if (sim >= threshold && shared >= minShared) parent[find(i)] = find(j);
    }
  }

  const groups = new Map<number, Article[]>();
  articles.forEach((a, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), a]);
  });

  const now = Date.now();
  const clusters: Cluster[] = [];
  for (const group of groups.values()) {
    // de-duplicate the same URL appearing in several feeds
    const byUrl = new Map(group.map((a) => [a.url, a]));
    const arts = [...byUrl.values()];
    const outlets = new Set(arts.map((a) => a.outlet));
    const topicVotes = new Map<Topic, number>();
    for (const a of arts) topicVotes.set(a.topic, (topicVotes.get(a.topic) ?? 0) + 1);
    const topic = [...topicVotes.entries()].sort((x, y) => y[1] - x[1])[0][0];
    const latest = new Date(Math.max(...arts.map((a) => a.publishedAt.getTime())));
    const ageHours = (now - latest.getTime()) / 3600_000;
    const score = outlets.size + arts.length * 0.25 + Math.max(0, 1 - ageHours / 24);
    clusters.push({ articles: arts, outlets, topic, latest, score });
  }
  return clusters.sort((a, b) => b.score - a.score);
}

/**
 * Pick the top stories overall, while making sure every topic gets some coverage
 * so the topic tabs in the app are never empty.
 */
export function selectStories(clusters: Cluster[], total: number, perTopicMin: number): Cluster[] {
  const chosen = new Set<Cluster>();
  const topics = new Set(clusters.map((c) => c.topic));
  for (const topic of topics) {
    clusters.filter((c) => c.topic === topic).slice(0, perTopicMin).forEach((c) => chosen.add(c));
  }
  for (const c of clusters) {
    if (chosen.size >= total) break;
    chosen.add(c);
  }
  return [...chosen].sort((a, b) => b.score - a.score);
}

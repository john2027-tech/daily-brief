import Parser from 'rss-parser';

import type { Feed } from './feeds.js';
import type { Topic } from './types.js';

export interface Article {
  title: string;
  url: string;
  outlet: string;
  topic: Topic;
  publishedAt: Date;
  snippet: string;
  imageUrl?: string;
}

type Item = {
  title?: string;
  link?: string;
  isoDate?: string;
  pubDate?: string;
  contentSnippet?: string;
  source?: string | { _: string };
  enclosure?: { url?: string; type?: string };
  'media:thumbnail'?: { $?: { url?: string } };
  'media:content'?: { $?: { url?: string } };
};

const parser: Parser<object, Item> = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'DailyBriefBot/0.1 (+rss digest)' },
  customFields: { item: ['source', 'media:thumbnail', 'media:content'] },
});

/** Google News titles look like "Headline - Outlet". Split them apart. */
function splitGoogleTitle(title: string, source: Item['source']): { title: string; outlet: string } {
  const outletFromTag = typeof source === 'string' ? source : source?._;
  const idx = title.lastIndexOf(' - ');
  if (idx > 0) {
    return { title: title.slice(0, idx).trim(), outlet: outletFromTag ?? title.slice(idx + 3).trim() };
  }
  return { title, outlet: outletFromTag ?? 'Google News' };
}

function imageOf(item: Item): string | undefined {
  return (
    item['media:thumbnail']?.$?.url ??
    item['media:content']?.$?.url ??
    (item.enclosure?.type?.startsWith('image') ? item.enclosure.url : undefined)
  );
}

export async function fetchFeed(feed: Feed, maxAgeHours: number): Promise<Article[]> {
  const parsed = await parser.parseURL(feed.url);
  const cutoff = Date.now() - maxAgeHours * 3600_000;
  const out: Article[] = [];
  for (const item of parsed.items) {
    if (!item.title || !item.link) continue;
    const publishedAt = new Date(item.isoDate ?? item.pubDate ?? Date.now());
    if (Number.isNaN(publishedAt.getTime()) || publishedAt.getTime() < cutoff) continue;
    const { title, outlet } = feed.outlet
      ? { title: item.title.trim(), outlet: feed.outlet }
      : splitGoogleTitle(item.title.trim(), item.source);
    out.push({
      title,
      url: item.link,
      outlet,
      topic: feed.topic,
      publishedAt,
      snippet: (item.contentSnippet ?? '').slice(0, 500),
      imageUrl: imageOf(item),
    });
  }
  return out;
}

export async function fetchAll(feeds: Feed[], maxAgeHours: number): Promise<Article[]> {
  const results = await Promise.allSettled(feeds.map((f) => fetchFeed(f, maxAgeHours)));
  const articles: Article[] = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') articles.push(...r.value);
    else console.warn(`feed failed: ${feeds[i].url}: ${String(r.reason).slice(0, 200)}`);
  });
  return articles;
}

import type { Cluster } from './cluster.js';
import type { Story } from './types.js';

/** Stable id for a story, from its first source URL. */
export function storyId(c: Cluster): string {
  const base = c.articles.map((a) => a.url).sort()[0];
  let h = 0;
  for (const ch of base) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0;
  return `s${(h >>> 0).toString(36)}`;
}

export function sourcesOf(c: Cluster) {
  return [...new Map(c.articles.map((a) => [a.outlet, a])).values()]
    .slice(0, 6)
    .map((a) => ({ name: a.outlet, title: a.title, url: a.url }));
}

/** Fields every story gets regardless of how its text was written. */
export function baseStory(c: Cluster): Omit<Story, 'headline' | 'summary' | 'whyItMatters'> {
  return {
    id: storyId(c),
    topic: c.topic,
    sourceCount: c.outlets.size,
    sources: sourcesOf(c),
    publishedAt: c.latest.toISOString(),
    imageUrl: c.articles.find((a) => a.imageUrl)?.imageUrl,
  };
}

function firstSentences(text: string, max = 2): string {
  // split at sentence ends followed by a capital letter, so "5.4-magnitude" stays whole
  const parts = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z"“‘'])/);
  return parts.slice(0, max).map((p) => p.trim()).join(' ');
}

/**
 * Free fallback with no AI: use the outlets' own headline and description.
 * Prefers named outlets (BBC, NPR, Guardian...) whose RSS descriptions are written summaries.
 */
export function extractiveStory(c: Cluster): Story {
  const withSnippet = c.articles
    .filter((a) => a.snippet.length > 60)
    .sort((a, b) => b.snippet.length - a.snippet.length);
  const lead = withSnippet[0] ?? c.articles[0];
  return {
    ...baseStory(c),
    headline: lead.title,
    summary: lead.snippet ? firstSentences(lead.snippet) : `Reported by ${[...c.outlets].slice(0, 3).join(', ')}.`,
    whyItMatters: '',
  };
}

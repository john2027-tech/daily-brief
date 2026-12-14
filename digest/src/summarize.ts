import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import type { Cluster } from './cluster.js';
import { TOPICS, type Story } from './types.js';

// Claude Haiku 5.5: the small, low-cost model chosen in the plan.
const MODEL = process.env.SUMMARY_MODEL ?? 'claude-haiku-5-5';

const SummarySchema = z.object({
  headline: z.string().describe('Neutral headline, at most 12 words'),
  summary: z.string().describe('2 to 3 plain sentences on what happened'),
  whyItMatters: z.string().describe('One sentence on why a general reader should care'),
  topic: z.enum(TOPICS),
});

const SYSTEM = `You write a daily news briefing for busy readers.
You get several headlines and snippets from different outlets about one story.
Write only what the sources support. Do not add facts, numbers or quotes that are not in them.
If the sources disagree, say so briefly. Keep a neutral tone with no hype or opinion.`;

const client = new Anthropic();

function storyId(c: Cluster): string {
  const base = c.articles.map((a) => a.url).sort()[0];
  let h = 0;
  for (const ch of base) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0;
  return `s${(h >>> 0).toString(36)}`;
}

export async function summarizeCluster(c: Cluster): Promise<Story | null> {
  const material = c.articles
    .slice(0, 8)
    .map((a, i) => `[${i + 1}] ${a.outlet}: ${a.title}${a.snippet ? `\n${a.snippet}` : ''}`)
    .join('\n\n');

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 2000,
    output_config: { effort: 'low', format: zodOutputFormat(SummarySchema) },
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: `Suggested topic: ${c.topic}. Allowed topics: ${TOPICS.join(', ')}.\n\nSources:\n\n${material}`,
      },
    ],
  });

  if (response.stop_reason === 'refusal' || !response.parsed_output) {
    console.warn(`skipped story (${response.stop_reason}): ${c.articles[0].title}`);
    return null;
  }
  const s = response.parsed_output;
  const sources = [...new Map(c.articles.map((a) => [a.outlet, a])).values()]
    .slice(0, 6)
    .map((a) => ({ name: a.outlet, title: a.title, url: a.url }));

  return {
    id: storyId(c),
    headline: s.headline,
    summary: s.summary,
    whyItMatters: s.whyItMatters,
    topic: s.topic,
    sourceCount: c.outlets.size,
    sources,
    publishedAt: c.latest.toISOString(),
    imageUrl: c.articles.find((a) => a.imageUrl)?.imageUrl,
  };
}

/** Summarize with a small concurrency limit to stay well under rate limits. */
export async function summarizeAll(clusters: Cluster[], concurrency = 4): Promise<Story[]> {
  const results: (Story | null)[] = new Array(clusters.length).fill(null);
  let next = 0;
  async function worker() {
    while (next < clusters.length) {
      const i = next++;
      try {
        results[i] = await summarizeCluster(clusters[i]);
      } catch (err) {
        if (err instanceof Anthropic.AuthenticationError) throw err;
        if (err instanceof Anthropic.APIError) console.warn(`API error ${err.status} on story ${i}: ${err.message}`);
        else console.warn(`failed story ${i}:`, err);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results.filter((s): s is Story => s !== null);
}

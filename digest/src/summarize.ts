import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import type { Cluster } from './cluster.js';
import { baseStory, extractiveStory } from './extractive.js';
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

let client: Anthropic | null = null;

export async function summarizeCluster(c: Cluster): Promise<Story | null> {
  const material = c.articles
    .slice(0, 8)
    .map((a, i) => `[${i + 1}] ${a.outlet}: ${a.title}${a.snippet ? `\n${a.snippet}` : ''}`)
    .join('\n\n');

  client ??= new Anthropic();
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
  return { ...baseStory(c), headline: s.headline, summary: s.summary, whyItMatters: s.whyItMatters, topic: s.topic };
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
        if (err instanceof Anthropic.APIError) console.warn(`API error ${err.status} on story ${i}: ${err.message}`);
        else console.warn(`failed story ${i}:`, err);
        // keep the digest going with the outlets' own description
        results[i] = extractiveStory(clusters[i]);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results.filter((s): s is Story => s !== null);
}

import { z } from 'zod';

import type { Cluster } from './cluster.js';
import { baseStory, extractiveStory } from './extractive.js';
import { TOPICS, type Story } from './types.js';

/**
 * GitHub Models: free AI inference for GitHub users, called with the workflow's
 * built-in GITHUB_TOKEN (needs `permissions: models: read`). No extra account.
 * Free tier limits are small (per-request token caps and a daily request cap),
 * so stories are sent in small batches: about 4 requests per run.
 */
const ENDPOINT = 'https://models.github.ai/inference/chat/completions';
const MODEL = process.env.GITHUB_MODEL ?? 'openai/gpt-4.1-mini';
const BATCH = 6;

const Item = z.object({
  n: z.number(),
  headline: z.string(),
  summary: z.string(),
  whyItMatters: z.string(),
  topic: z.enum(TOPICS),
});
const Reply = z.object({ stories: z.array(Item) });

const SYSTEM = `You write a daily news briefing for busy readers.
For each numbered story you get headlines and snippets from different outlets.
Write only what the sources support. Do not add facts, numbers or quotes that are not in them.
Neutral tone, no hype or opinion.
Reply with JSON only: {"stories":[{"n":<story number>,"headline":"<neutral, max 12 words>",
"summary":"<2-3 plain sentences>","whyItMatters":"<one sentence>","topic":"<one of: ${TOPICS.join(', ')}>"}]}`;

function material(c: Cluster, n: number): string {
  const lines = c.articles
    .slice(0, 4)
    .map((a) => `- ${a.outlet}: ${a.title}${a.snippet ? ` | ${a.snippet.slice(0, 240)}` : ''}`);
  return `Story ${n} (suggested topic: ${c.topic})\n${lines.join('\n')}`;
}

async function summarizeBatch(token: string, batch: Cluster[]): Promise<Story[]> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 2500,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: batch.map((c, i) => material(c, i + 1)).join('\n\n') },
      ],
    }),
  });
  if (!res.ok) throw new Error(`GitHub Models HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = Reply.parse(JSON.parse(body.choices?.[0]?.message?.content ?? '{}'));
  const byN = new Map(parsed.stories.map((s) => [s.n, s]));
  return batch.map((c, i) => {
    const s = byN.get(i + 1);
    if (!s) return extractiveStory(c);
    return { ...baseStory(c), headline: s.headline, summary: s.summary, whyItMatters: s.whyItMatters, topic: s.topic };
  });
}

export async function summarizeWithGitHubModels(clusters: Cluster[], token: string): Promise<Story[]> {
  const out: Story[] = [];
  for (let i = 0; i < clusters.length; i += BATCH) {
    const batch = clusters.slice(i, i + BATCH);
    try {
      out.push(...(await summarizeBatch(token, batch)));
    } catch (err) {
      // keep the digest going: fall back to the outlets' own descriptions for this batch
      console.warn(`batch ${i / BATCH + 1} fell back to extractive: ${String(err).slice(0, 300)}`);
      out.push(...batch.map(extractiveStory));
    }
  }
  return out;
}

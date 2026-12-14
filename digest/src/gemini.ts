import { z } from 'zod';

import type { Cluster } from './cluster.js';
import { baseStory, extractiveStory } from './extractive.js';
import { TOPICS, type Story } from './types.js';

/**
 * Google Gemini API free tier: needs a free API key from Google AI Studio, no credit card.
 * Stories are sent in batches of 6 (about 4 requests per run) to stay well inside
 * the free per-minute and per-day request limits.
 */
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const BATCH = 6;

const Item = z.object({
  n: z.number(),
  headline: z.string(),
  summary: z.string(),
  whyItMatters: z.string(),
  topic: z.enum(TOPICS),
});
const Reply = z.object({ stories: z.array(Item) });

// Gemini structured output: constrains the reply to this shape.
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    stories: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          n: { type: 'INTEGER' },
          headline: { type: 'STRING' },
          summary: { type: 'STRING' },
          whyItMatters: { type: 'STRING' },
          topic: { type: 'STRING', enum: [...TOPICS] },
        },
        required: ['n', 'headline', 'summary', 'whyItMatters', 'topic'],
      },
    },
  },
  required: ['stories'],
};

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

async function summarizeBatch(apiKey: string, batch: Cluster[]): Promise<Story[]> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: batch.map((c, i) => material(c, i + 1)).join('\n\n') }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 8000,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  const json: unknown = JSON.parse(text);
  // some models return the bare array instead of {"stories": [...]}
  const parsed = Reply.parse(Array.isArray(json) ? { stories: json } : json);
  const byN = new Map(parsed.stories.map((s) => [s.n, s]));
  return batch.map((c, i) => {
    const s = byN.get(i + 1);
    if (!s) return extractiveStory(c);
    return { ...baseStory(c), headline: s.headline, summary: s.summary, whyItMatters: s.whyItMatters, topic: s.topic };
  });
}

/** Retry busy/rate-limited responses (HTTP 429 or 503) a couple of times with a growing wait. */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      const retryable = /HTTP (429|503)/.test(String(err));
      if (!retryable || i >= attempts) throw err;
      console.warn(`busy, retrying in ${15 * i}s`);
      await new Promise((r) => setTimeout(r, 15000 * i));
    }
  }
}

export async function summarizeWithGemini(clusters: Cluster[], apiKey: string): Promise<Story[]> {
  const out: Story[] = [];
  for (let i = 0; i < clusters.length; i += BATCH) {
    const batch = clusters.slice(i, i + BATCH);
    try {
      out.push(...(await withRetry(() => summarizeBatch(apiKey, batch))));
    } catch (err) {
      // keep the digest going: fall back to the outlets' own descriptions for this batch
      console.warn(`batch ${i / BATCH + 1} fell back to extractive: ${String(err).slice(0, 300)}`);
      out.push(...batch.map(extractiveStory));
    }
    // stay under the free tier's per-minute limit
    if (i + BATCH < clusters.length) await new Promise((r) => setTimeout(r, 5000));
  }
  return out;
}

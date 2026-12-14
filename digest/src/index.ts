import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { clusterArticles, selectStories } from './cluster.js';
import { FEEDS } from './feeds.js';
import { fetchAll } from './fetch.js';
import { extractiveStory } from './extractive.js';
import { summarizeWithGitHubModels } from './github-models.js';
import { summarizeAll } from './summarize.js';
import type { Digest } from './types.js';

const TOTAL_STORIES = Number(process.env.TOTAL_STORIES ?? 24);
const PER_TOPIC_MIN = Number(process.env.PER_TOPIC_MIN ?? 2);
const MAX_AGE_HOURS = Number(process.env.MAX_AGE_HOURS ?? 24);
const OUT = process.env.DIGEST_OUT ?? 'out/digest.json';

function edition(d: Date): Digest['edition'] {
  const h = d.getUTCHours();
  return h < 10 ? 'morning' : h < 16 ? 'midday' : 'evening';
}

/**
 * SUMMARY_PROVIDER picks who writes the summaries:
 *  - "anthropic": Claude Haiku 5.5 (needs ANTHROPIC_API_KEY with credits)
 *  - "github":    GitHub Models free tier (needs GITHUB_TOKEN with models: read)
 *  - "none":      no AI, uses the outlets' own descriptions
 * Default: anthropic if a key is set, else github if a token is set, else none.
 */
async function summarize(picked: Parameters<typeof summarizeAll>[0]) {
  const provider =
    process.env.SUMMARY_PROVIDER ||
    (process.env.ANTHROPIC_API_KEY ? 'anthropic' : process.env.GITHUB_TOKEN ? 'github' : 'none');
  console.log(`summary provider: ${provider}`);
  if (provider === 'anthropic') return summarizeAll(picked);
  if (provider === 'github') return summarizeWithGitHubModels(picked, process.env.GITHUB_TOKEN ?? '');
  return picked.map(extractiveStory);
}

async function main() {
  const articles = await fetchAll(FEEDS, MAX_AGE_HOURS);
  console.log(`fetched ${articles.length} articles from ${FEEDS.length} feeds`);
  if (articles.length === 0) throw new Error('no articles fetched; refusing to publish an empty digest');

  const clusters = clusterArticles(articles);
  const picked = selectStories(clusters, TOTAL_STORIES, PER_TOPIC_MIN);
  console.log(`${clusters.length} story clusters, summarizing top ${picked.length}`);

  const stories = await summarize(picked);
  if (stories.length === 0) throw new Error('no stories were summarized; refusing to publish an empty digest');
  const now = new Date();
  const digest: Digest = { generatedAt: now.toISOString(), edition: edition(now), stories };

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(digest, null, 2));
  console.log(`wrote ${stories.length} stories to ${OUT}`);
}

// Exit explicitly: open keep-alive sockets from the feed fetches can keep Node running.
main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

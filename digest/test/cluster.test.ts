import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clusterArticles, selectStories, tokens } from '../src/cluster.js';
import type { Article } from '../src/fetch.js';

const art = (title: string, outlet: string, topic: Article['topic'] = 'world', hoursAgo = 1): Article => ({
  title,
  outlet,
  topic,
  url: `https://example.com/${encodeURIComponent(outlet + title)}`,
  publishedAt: new Date(Date.now() - hoursAgo * 3600_000),
  snippet: '',
});

test('tokens drops stopwords and folds plurals', () => {
  assert.deepEqual([...tokens('The new tariffs on steel imports')], ['tariff', 'steel', 'import']);
});

test('groups the same story from different outlets and ranks it first', () => {
  const clusters = clusterArticles([
    art('EU agrees landmark climate deal on emissions', 'BBC News'),
    art('European Union reaches climate deal to cut emissions', 'NPR'),
    art('Climate deal: EU emissions targets explained', 'The Guardian'),
    art('Local team wins championship final', 'ESPN', 'sports'),
  ]);
  assert.equal(clusters[0].outlets.size, 3);
  assert.equal(clusters[0].articles.length, 3);
  assert.equal(clusters.length, 2);
});

test('does not merge unrelated stories that share one word', () => {
  const clusters = clusterArticles([
    art('Apple unveils new iPhone design', 'TechCrunch', 'tech'),
    art('Apple orchards hit by early frost', 'NPR', 'science'),
  ]);
  assert.equal(clusters.length, 2);
});

test('selectStories keeps at least the minimum per topic', () => {
  const clusters = clusterArticles([
    art('Big world story alpha bravo', 'A'),
    art('Big world story alpha bravo again', 'B'),
    art('Another world event charlie delta', 'C'),
    art('Science discovery echo foxtrot', 'D', 'science'),
  ]);
  const picked = selectStories(clusters, 2, 1);
  assert.ok(picked.some((c) => c.topic === 'science'));
});

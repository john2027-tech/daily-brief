import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clusterArticles } from '../src/cluster.js';
import { extractiveStory } from '../src/extractive.js';

test('extractive story uses the longest outlet description, trimmed to two sentences', () => {
  const [c] = clusterArticles([
    { title: 'Storm hits coastal towns overnight', outlet: 'Google', topic: 'world', url: 'https://a.example/1', publishedAt: new Date(), snippet: '' },
    {
      title: 'Coastal towns hit by overnight storm',
      outlet: 'BBC News',
      topic: 'world',
      url: 'https://b.example/2',
      publishedAt: new Date(),
      snippet: 'A powerful storm hit coastal towns overnight. Thousands lost power. Repairs could take days.',
    },
  ]);
  const s = extractiveStory(c);
  assert.equal(s.headline, 'Coastal towns hit by overnight storm');
  assert.equal(s.summary, 'A powerful storm hit coastal towns overnight. Thousands lost power.');
  assert.equal(s.sourceCount, 2);
  assert.equal(s.whyItMatters, '');
});

test('extractive summary does not split decimals', () => {
  const [c] = clusterArticles([
    { title: 'Quake hits region', outlet: 'BBC News', topic: 'world', url: 'https://b.example/3', publishedAt: new Date(), snippet: 'A 5.4-magnitude quake struck early on Monday in the north. Dozens were hurt. More later.' },
  ]);
  assert.equal(extractiveStory(c).summary, 'A 5.4-magnitude quake struck early on Monday in the north. Dozens were hurt.');
});

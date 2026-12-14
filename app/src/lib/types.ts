// Shape of the digest JSON that the mobile app reads.
// Copied from digest/src/types.ts. Keep the two in sync.

export const TOPICS = [
  'world',
  'politics',
  'business',
  'tech',
  'science',
  'health',
  'sports',
  'entertainment',
] as const;

export type Topic = (typeof TOPICS)[number];

export interface SourceLink {
  name: string;
  title: string;
  url: string;
}

export interface Story {
  id: string;
  headline: string;
  summary: string;
  whyItMatters: string;
  topic: Topic;
  /** Number of distinct outlets covering the story; the "trending" signal. */
  sourceCount: number;
  sources: SourceLink[];
  publishedAt: string;
  imageUrl?: string;
}

export interface Digest {
  generatedAt: string;
  edition: 'morning' | 'midday' | 'evening';
  stories: Story[];
}

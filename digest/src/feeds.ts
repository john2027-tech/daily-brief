import type { Topic } from './types.js';

export interface Feed {
  url: string;
  topic: Topic;
  /** Outlet name. Omit for aggregators (Google News) whose items carry their own source. */
  outlet?: string;
}

const gnews = (section: string) =>
  `https://news.google.com/rss/headlines/section/topic/${section}?hl=en-US&gl=US&ceid=US:en`;

// Free, public RSS feeds. Google News topic feeds aggregate many outlets per story,
// which gives the clustering step a good "how many outlets cover this" signal.
export const FEEDS: Feed[] = [
  { url: gnews('WORLD'), topic: 'world' },
  { url: gnews('NATION'), topic: 'politics' },
  { url: gnews('BUSINESS'), topic: 'business' },
  { url: gnews('TECHNOLOGY'), topic: 'tech' },
  { url: gnews('SCIENCE'), topic: 'science' },
  { url: gnews('HEALTH'), topic: 'health' },
  { url: gnews('SPORTS'), topic: 'sports' },
  { url: gnews('ENTERTAINMENT'), topic: 'entertainment' },

  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', topic: 'world', outlet: 'BBC News' },
  { url: 'https://feeds.bbci.co.uk/news/politics/rss.xml', topic: 'politics', outlet: 'BBC News' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', topic: 'business', outlet: 'BBC News' },
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', topic: 'tech', outlet: 'BBC News' },
  { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', topic: 'science', outlet: 'BBC News' },
  { url: 'https://feeds.bbci.co.uk/news/health/rss.xml', topic: 'health', outlet: 'BBC News' },
  { url: 'https://feeds.bbci.co.uk/sport/rss.xml', topic: 'sports', outlet: 'BBC Sport' },
  { url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml', topic: 'entertainment', outlet: 'BBC News' },

  { url: 'https://feeds.npr.org/1004/rss.xml', topic: 'world', outlet: 'NPR' },
  { url: 'https://feeds.npr.org/1014/rss.xml', topic: 'politics', outlet: 'NPR' },
  { url: 'https://feeds.npr.org/1006/rss.xml', topic: 'business', outlet: 'NPR' },
  { url: 'https://feeds.npr.org/1019/rss.xml', topic: 'tech', outlet: 'NPR' },
  { url: 'https://feeds.npr.org/1007/rss.xml', topic: 'science', outlet: 'NPR' },
  { url: 'https://feeds.npr.org/1128/rss.xml', topic: 'health', outlet: 'NPR' },

  { url: 'https://www.theguardian.com/world/rss', topic: 'world', outlet: 'The Guardian' },
  { url: 'https://www.theguardian.com/business/rss', topic: 'business', outlet: 'The Guardian' },
  { url: 'https://www.theguardian.com/technology/rss', topic: 'tech', outlet: 'The Guardian' },
  { url: 'https://www.theguardian.com/science/rss', topic: 'science', outlet: 'The Guardian' },
  { url: 'https://www.theguardian.com/sport/rss', topic: 'sports', outlet: 'The Guardian' },
  { url: 'https://www.theguardian.com/culture/rss', topic: 'entertainment', outlet: 'The Guardian' },

  { url: 'https://www.aljazeera.com/xml/rss/all.xml', topic: 'world', outlet: 'Al Jazeera' },
  { url: 'https://techcrunch.com/feed/', topic: 'tech', outlet: 'TechCrunch' },
  { url: 'https://www.espn.com/espn/rss/news', topic: 'sports', outlet: 'ESPN' },
];

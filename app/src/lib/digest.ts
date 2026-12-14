import AsyncStorage from '@react-native-async-storage/async-storage';

import sample from '@/data/sample-digest.json';

import type { Digest } from './types';

/** Public URL of the digest JSON published by the digest job. Unset = bundled sample. */
const DIGEST_URL = process.env.EXPO_PUBLIC_DIGEST_URL;
const CACHE_KEY = 'digest:last';

export type DigestSource = 'live' | 'cache' | 'sample';

export interface LoadedDigest {
  digest: Digest;
  source: DigestSource;
}

export async function loadCachedDigest(): Promise<LoadedDigest | null> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  return raw ? { digest: JSON.parse(raw) as Digest, source: 'cache' } : null;
}

export async function fetchDigest(): Promise<LoadedDigest> {
  if (!DIGEST_URL) return { digest: sample as Digest, source: 'sample' };
  try {
    // cache-busting query so CDNs do not serve a stale edition
    const res = await fetch(`${DIGEST_URL}?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const digest = (await res.json()) as Digest;
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(digest));
    return { digest, source: 'live' };
  } catch (err) {
    const cached = await loadCachedDigest();
    if (cached) return cached;
    throw err;
  }
}

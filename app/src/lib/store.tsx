import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { fetchDigest, loadCachedDigest, type DigestSource } from './digest';
import { TOPICS, type Digest, type Story, type Topic } from './types';

const PREFS_KEY = 'prefs:v1';
const SAVED_KEY = 'saved:v1';

export interface Prefs {
  topics: Topic[];
  notify: boolean;
  notifyHour: number;
  notifyMinute: number;
}

const DEFAULT_PREFS: Prefs = { topics: [...TOPICS], notify: false, notifyHour: 7, notifyMinute: 30 };

interface AppState {
  digest: Digest | null;
  source: DigestSource | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
  /** Saved stories are stored whole, so they survive after they leave the daily digest. */
  saved: Story[];
  isSaved: (id: string) => boolean;
  toggleSaved: (story: Story) => void;
  findStory: (id: string) => Story | undefined;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [digest, setDigest] = useState<Digest | null>(null);
  const [source, setSource] = useState<DigestSource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [saved, setSaved] = useState<Story[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDigest();
      setDigest(res.digest);
      setSource(res.source);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [p, s, cached] = await Promise.all([
        AsyncStorage.getItem(PREFS_KEY),
        AsyncStorage.getItem(SAVED_KEY),
        loadCachedDigest(),
      ]);
      if (p) setPrefsState({ ...DEFAULT_PREFS, ...(JSON.parse(p) as Partial<Prefs>) });
      if (s) setSaved(JSON.parse(s) as Story[]);
      // show yesterday's cached briefing instantly, then refresh in the background
      if (cached) {
        setDigest(cached.digest);
        setSource(cached.source);
      }
      await refresh();
    })();
  }, [refresh]);

  const setPrefs = useCallback((p: Prefs) => {
    setPrefsState(p);
    AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p));
  }, []);

  const toggleSaved = useCallback((story: Story) => {
    setSaved((prev) => {
      const next = prev.some((s) => s.id === story.id)
        ? prev.filter((s) => s.id !== story.id)
        : [story, ...prev];
      AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isSaved = useCallback((id: string) => saved.some((s) => s.id === id), [saved]);
  const findStory = useCallback(
    (id: string) => digest?.stories.find((s) => s.id === id) ?? saved.find((s) => s.id === id),
    [digest, saved],
  );

  return (
    <Ctx.Provider
      value={{ digest, source, loading, error, refresh, prefs, setPrefs, saved, isSaved, toggleSaved, findStory }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAppState(): AppState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}

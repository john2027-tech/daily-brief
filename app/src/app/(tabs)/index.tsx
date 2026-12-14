import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StoryCard } from '@/components/story-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TopicChips } from '@/components/topic-chips';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';
import { useAppState } from '@/lib/store';
import { editionLabel } from '@/lib/time';
import type { Topic } from '@/lib/types';

export default function TodayScreen() {
  const { digest, source, loading, error, refresh, prefs } = useAppState();
  const [topic, setTopic] = useState<Topic | 'all'>('all');

  const stories = useMemo(() => {
    const followed = (digest?.stories ?? []).filter((s) => prefs.topics.includes(s.topic));
    return topic === 'all' ? followed.slice(0, 10) : followed.filter((s) => s.topic === topic);
  }, [digest, prefs.topics, topic]);

  const header = (
    <View style={styles.header}>
      <ThemedText type="subtitle">Daily Brief</ThemedText>
      {digest && (
        <ThemedText type="small" themeColor="textSecondary">
          {editionLabel(digest.edition, digest.generatedAt)}
        </ThemedText>
      )}
      {source === 'sample' && (
        <ThemedView type="backgroundSelected" style={styles.banner}>
          <ThemedText type="small">
            Sample stories. Set EXPO_PUBLIC_DIGEST_URL to load the live daily digest.
          </ThemedText>
        </ThemedView>
      )}
      {source === 'cache' && (
        <ThemedText type="small" themeColor="textSecondary">
          Offline: showing the last briefing you downloaded.
        </ThemedText>
      )}
      {error && !digest && <ThemedText type="small">Could not load today&apos;s briefing: {error}</ThemedText>}
      <TopicChips topics={prefs.topics} selected={topic} onSelect={setTopic} />
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {loading && !digest ? (
          <ActivityIndicator style={styles.spinner} />
        ) : (
          <FlatList
            data={stories}
            keyExtractor={(s) => s.id}
            ListHeaderComponent={header}
            renderItem={({ item, index }) => <StoryCard story={item} rank={topic === 'all' ? index + 1 : undefined} />}
            ItemSeparatorComponent={() => <View style={{ height: Spacing.three }} />}
            ListEmptyComponent={
              <ThemedText themeColor="textSecondary" style={styles.empty}>
                No stories for this topic yet. Pull down to refresh.
              </ThemedText>
            }
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', marginTop: TopTabInset },
  header: { gap: Spacing.one, marginBottom: Spacing.two, paddingTop: Spacing.three },
  banner: { padding: Spacing.two, borderRadius: Spacing.two, marginTop: Spacing.two },
  list: { paddingHorizontal: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
  spinner: { marginTop: Spacing.six },
  empty: { textAlign: 'center', marginTop: Spacing.five },
});

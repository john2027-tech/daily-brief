import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/time';
import { TOPIC_COLORS, TOPIC_LABELS } from '@/lib/topics';
import type { Story } from '@/lib/types';

export function TopicPill({ story }: { story: Story }) {
  return (
    <View style={[styles.pill, { backgroundColor: TOPIC_COLORS[story.topic] }]}>
      <ThemedText style={styles.pillText}>{TOPIC_LABELS[story.topic]}</ThemedText>
    </View>
  );
}

export function StoryCard({ story, rank }: { story: Story; rank?: number }) {
  return (
    <Link href={{ pathname: '/story/[id]', params: { id: story.id } }} asChild>
      <Pressable style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="backgroundElement" style={styles.card}>
          <View style={styles.meta}>
            {rank !== undefined && <ThemedText type="smallBold">#{rank}</ThemedText>}
            <TopicPill story={story} />
            <ThemedText type="small" themeColor="textSecondary">
              {story.sourceCount} sources · {timeAgo(story.publishedAt)}
            </ThemedText>
          </View>
          <View style={styles.row}>
            <View style={styles.textCol}>
              <ThemedText style={styles.headline}>{story.headline}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
                {story.summary}
              </ThemedText>
            </View>
            {story.imageUrl && <Image source={story.imageUrl} style={styles.image} contentFit="cover" />}
          </View>
        </ThemedView>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  row: { flexDirection: 'row', gap: Spacing.three },
  textCol: { flex: 1, gap: Spacing.one },
  headline: { fontSize: 18, lineHeight: 24, fontWeight: 700 },
  image: { width: 72, height: 72, borderRadius: Spacing.two },
  pill: { paddingHorizontal: Spacing.two, paddingVertical: 2, borderRadius: 999 },
  pillText: { color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: 700 },
  pressed: { opacity: 0.7 },
});

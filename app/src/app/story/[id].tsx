import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import { TopicPill } from '@/components/story-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppState } from '@/lib/store';
import { timeAgo } from '@/lib/time';

export default function StoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { findStory, isSaved, toggleSaved } = useAppState();
  const story = findStory(id);

  if (!story) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.content}>This story is no longer in today&apos;s briefing.</ThemedText>
      </ThemedView>
    );
  }

  const saved = isSaved(story.id);
  const share = () =>
    Share.share({ message: `${story.headline}\n\n${story.summary}\n\n${story.sources[0]?.url ?? ''}` });

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.actions}>
              <Pressable onPress={share} accessibilityLabel="Share story" hitSlop={8}>
                <ThemedText type="linkPrimary">Share</ThemedText>
              </Pressable>
              <Pressable onPress={() => toggleSaved(story)} accessibilityLabel={saved ? 'Remove bookmark' : 'Save story'} hitSlop={8}>
                <ThemedText type="linkPrimary">{saved ? 'Saved' : 'Save'}</ThemedText>
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {story.imageUrl && <Image source={story.imageUrl} style={styles.hero} contentFit="cover" />}
        <View style={styles.meta}>
          <TopicPill story={story} />
          <ThemedText type="small" themeColor="textSecondary">
            {story.sourceCount} sources · {timeAgo(story.publishedAt)}
          </ThemedText>
        </View>
        <ThemedText style={styles.headline}>{story.headline}</ThemedText>
        <ThemedText style={styles.body}>{story.summary}</ThemedText>

        {!!story.whyItMatters && (
          <ThemedView type="backgroundElement" style={styles.why}>
            <ThemedText type="smallBold">Why it matters</ThemedText>
            <ThemedText>{story.whyItMatters}</ThemedText>
          </ThemedView>
        )}

        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sourcesTitle}>
          READ THE ORIGINAL REPORTING
        </ThemedText>
        {story.sources.map((s) => (
          <Pressable key={s.url} onPress={() => WebBrowser.openBrowserAsync(s.url)} style={({ pressed }) => pressed && { opacity: 0.7 }}>
            <ThemedView type="backgroundElement" style={styles.source}>
              <ThemedText type="smallBold">{s.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {s.title}
              </ThemedText>
            </ThemedView>
          </Pressable>
        ))}
        <ThemedText type="small" themeColor="textSecondary" style={styles.disclaimer}>
          Summary based on the sources above, usually written by AI. It can contain mistakes.
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.three, marginRight: Spacing.two },
  hero: { width: '100%', aspectRatio: 16 / 9, borderRadius: Spacing.three },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  headline: { fontSize: 26, lineHeight: 32, fontWeight: 700 },
  body: { fontSize: 18, lineHeight: 28 },
  why: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  sourcesTitle: { marginTop: Spacing.two },
  source: { padding: Spacing.three, borderRadius: Spacing.three, gap: 2 },
  disclaimer: { marginTop: Spacing.two },
});

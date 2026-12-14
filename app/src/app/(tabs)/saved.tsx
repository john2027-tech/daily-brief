import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StoryCard } from '@/components/story-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';
import { useAppState } from '@/lib/store';

export default function SavedScreen() {
  const { saved } = useAppState();
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <FlatList
          data={saved}
          keyExtractor={(s) => s.id}
          ListHeaderComponent={<ThemedText type="subtitle" style={styles.title}>Saved</ThemedText>}
          renderItem={({ item }) => <StoryCard story={item} />}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.three }} />}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary">
              Tap the bookmark on any story to keep it here.
            </ThemedText>
          }
          contentContainerStyle={styles.list}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', marginTop: TopTabInset },
  title: { marginBottom: Spacing.three },
  list: { padding: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
});

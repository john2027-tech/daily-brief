import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { TOPIC_LABELS } from '@/lib/topics';
import type { Topic } from '@/lib/types';

interface Props {
  topics: Topic[];
  selected: Topic | 'all';
  onSelect: (t: Topic | 'all') => void;
}

export function TopicChips({ topics, selected, onSelect }: Props) {
  const items: (Topic | 'all')[] = ['all', ...topics];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      {items.map((t) => {
        const active = t === selected;
        return (
          <Pressable key={t} onPress={() => onSelect(t)} accessibilityRole="button" accessibilityState={{ selected: active }}>
            <ThemedView type={active ? 'backgroundSelected' : 'backgroundElement'} style={styles.chip}>
              <ThemedText type={active ? 'smallBold' : 'small'} themeColor={active ? 'text' : 'textSecondary'}>
                {t === 'all' ? 'Top stories' : TOPIC_LABELS[t]}
              </ThemedText>
            </ThemedView>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -Spacing.three, marginTop: Spacing.two },
  row: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2, borderRadius: 999 },
});

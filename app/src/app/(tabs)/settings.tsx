import { Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';
import { cancelDailyBriefing, scheduleDailyBriefing } from '@/lib/notifications';
import { useAppState } from '@/lib/store';
import { TOPIC_COLORS, TOPIC_LABELS } from '@/lib/topics';
import { TOPICS, type Topic } from '@/lib/types';

const pad = (n: number) => n.toString().padStart(2, '0');

export default function SettingsScreen() {
  const { prefs, setPrefs } = useAppState();

  const toggleTopic = (t: Topic) => {
    const on = prefs.topics.includes(t);
    if (on && prefs.topics.length === 1) return; // keep at least one topic
    const topics = on ? prefs.topics.filter((x) => x !== t) : TOPICS.filter((x) => x === t || prefs.topics.includes(x));
    setPrefs({ ...prefs, topics });
  };

  const toggleNotify = async (notify: boolean) => {
    if (notify) {
      const ok = await scheduleDailyBriefing(prefs.notifyHour, prefs.notifyMinute);
      setPrefs({ ...prefs, notify: ok });
    } else {
      await cancelDailyBriefing();
      setPrefs({ ...prefs, notify: false });
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Settings</ThemedText>

          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.section}>
            TOPICS YOU FOLLOW
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.group}>
            {TOPICS.map((t) => (
              <View key={t} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: TOPIC_COLORS[t] }]} />
                <ThemedText style={styles.label}>{TOPIC_LABELS[t]}</ThemedText>
                <Switch value={prefs.topics.includes(t)} onValueChange={() => toggleTopic(t)} />
              </View>
            ))}
          </ThemedView>

          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.section}>
            MORNING REMINDER
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.group}>
            <View style={styles.row}>
              <ThemedText style={styles.label}>
                Daily at {pad(prefs.notifyHour)}:{pad(prefs.notifyMinute)}
              </ThemedText>
              <Switch value={prefs.notify} onValueChange={toggleNotify} disabled={Platform.OS === 'web'} />
            </View>
          </ThemedView>

          <ThemedText type="small" themeColor="textSecondary" style={styles.section}>
            Summaries are written by AI from several news outlets and can contain mistakes. Tap a
            source on any story to read the original reporting.
          </ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', marginTop: TopTabInset },
  content: { padding: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
  section: { marginTop: Spacing.four, marginBottom: Spacing.two },
  group: { borderRadius: Spacing.three, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.two, gap: Spacing.two },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { flex: 1 },
});

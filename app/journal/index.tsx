import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { EmptyState } from '@/components/EmptyState';
import { CalendarGrid } from '@/components/CalendarGrid';
import { SectionHeader, SubScreenHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { spacing, typography } from '@/theme/tokens';
import { useJournalStore } from '@/store/journalStore';
import { addMonths, currentMonthKey, formatDisplayDate, todayKey } from '@/utils/dates';

export default function JournalListScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const entries = useJournalStore((s) => s.entries);
  const searchQuery = useJournalStore((s) => s.searchQuery);
  const setSearchQuery = useJournalStore((s) => s.setSearchQuery);
  const refresh = useJournalStore((s) => s.refresh);

  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [refreshing, setRefreshing] = useState(false);

  const today = todayKey();
  const entryDates = useMemo(() => new Set(entries.map((e) => e.date)), [entries]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen mood="journal" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <SubScreenHeader
        title="Daily Journal"
        subtitle="Evening reflection & growth"
        onBack={() => router.back()}
        rightIcon="create-outline"
        onRightPress={() => router.push(`/journal/${today}`)}
      />

      <Button
        label={entryDates.has(today) ? 'Edit Today’s Reflection' : 'Write Today’s Reflection'}
        icon="journal-outline"
        onPress={() => router.push(`/journal/${today}`)}
        fullWidth
      />

      <Card>
        <CalendarGrid
          monthKey={monthKey}
          onPrevMonth={() => setMonthKey((m) => addMonths(m, -1))}
          onNextMonth={() => setMonthKey((m) => addMonths(m, 1))}
          onSelectDate={(dateKey) => router.push(`/journal/${dateKey}`)}
          getDayTone={(d) => (entryDates.has(d) ? 'accent' : 'none')}
        />
      </Card>

      <Input
        placeholder="Search past reflections..."
        value={searchQuery}
        onChangeText={(q) => void setSearchQuery(q)}
      />

      <SectionHeader title={`Entries (${entries.length})`} />

      {entries.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title={searchQuery.trim() ? 'No matching entries' : 'No journal entries yet'}
          description="Tap any date on the calendar or start with today's 5 reflection prompts."
          actionLabel={!searchQuery.trim() ? 'Write Today' : undefined}
          onAction={!searchQuery.trim() ? () => router.push(`/journal/${today}`) : undefined}
        />
      ) : (
        entries.map((entry) => (
          <Card
            key={entry.id}
            style={styles.entryCard}
            onPress={() => router.push(`/journal/${entry.date}`)}
          >
            <View style={styles.entryHead}>
              <Text style={[styles.entryDate, { color: colors.accent }]}>
                {formatDisplayDate(entry.date)}
              </Text>
            </View>
            {entry.title ? (
              <Text style={[styles.preview, { color: colors.text }]} numberOfLines={1}>
                {entry.title}
                {entry.tag ? `  #${entry.tag}` : ''}
              </Text>
            ) : null}
            {entry.accomplished ? (
              <Text style={[styles.preview, { color: colors.text }]} numberOfLines={2}>
                Accomplished: {entry.accomplished}
              </Text>
            ) : null}
            {entry.learned ? (
              <Text style={[styles.preview, { color: colors.textSecondary }]} numberOfLines={2}>
                Learned: {entry.learned}
              </Text>
            ) : null}
            {!entry.title && !entry.accomplished && !entry.learned ? (
              <Text style={[styles.preview, { color: colors.textMuted }]} numberOfLines={2}>
                {entry.improveTomorrow || entry.mistakes || entry.failedToAccomplish || 'Tap to view'}
              </Text>
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  entryCard: { gap: spacing.xs },
  entryHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entryDate: { ...typography.caption, fontWeight: '700' },
  preview: { ...typography.body },
});

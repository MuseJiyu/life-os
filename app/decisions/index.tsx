import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Input } from '@/components/Input';
import { EmptyState } from '@/components/EmptyState';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SubScreenHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { spacing, typography } from '@/theme/tokens';
import { useDecisionsStore } from '@/store/decisionsStore';
import { formatDisplayDate } from '@/utils/dates';

export default function DecisionsListScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const decisions = useDecisionsStore((s) => s.decisions);
  const refresh = useDecisionsStore((s) => s.refresh);

  const [filter, setFilter] = useState<'all' | 'open' | 'reviewed'>('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return decisions.filter((d) => {
      if (filter !== 'all' && d.status !== filter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.situation.toLowerCase().includes(q) ||
        d.chosenOption.toLowerCase().includes(q) ||
        d.lessonsLearned.toLowerCase().includes(q)
      );
    });
  }, [decisions, filter, query]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen mood="decisions" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <SubScreenHeader
        title="Decision Journal"
        subtitle="Think clearly, review outcomes"
        onBack={() => router.back()}
        rightIcon="add"
        rightAccessibilityLabel="Add decision"
        onRightPress={() => router.push('/decisions/new')}
      />

      <Input
        placeholder="Search decisions or lessons..."
        value={query}
        onChangeText={setQuery}
      />

      <SegmentedControl
        options={[
          { value: 'all', label: `All (${decisions.length})` },
          {
            value: 'open',
            label: `Open (${decisions.filter((d) => d.status === 'open').length})`,
          },
          {
            value: 'reviewed',
            label: `Reviewed (${decisions.filter((d) => d.status === 'reviewed').length})`,
          },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="git-branch-outline"
          title="No decisions recorded"
          description="Document important decisions, your reasoning, and review the actual outcome later."
          actionLabel="Record Decision"
          onAction={() => router.push('/decisions/new')}
        />
      ) : (
        filtered.map((d) => (
          <Card
            key={d.id}
            style={styles.card}
            onPress={() => router.push(`/decisions/${d.id}`)}
          >
            <View style={styles.topRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
                {d.title}
              </Text>
              <Badge
                label={d.status === 'reviewed' ? 'REVIEWED' : 'OPEN'}
                tone={d.status === 'reviewed' ? 'success' : 'accent'}
              />
            </View>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {formatDisplayDate(d.decidedAt)} · Chose: {d.chosenOption}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={2}>
              {d.lessonsLearned || d.expectedOutcome}
            </Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs + 2 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: { ...typography.h3, flex: 1 },
  meta: { ...typography.caption },
  body: { ...typography.body },
});

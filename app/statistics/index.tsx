import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { SegmentedControl } from '@/components/SegmentedControl';
import { MiniBarChart, ProgressBar } from '@/components/BarChart';
import { SubScreenHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { spacing, typography } from '@/theme/tokens';
import { useSettingsStore } from '@/store/settingsStore';
import { computeRangeStats, RangeStats } from '@/database/repositories/statsRepo';
import { formatMoney, formatSavingsRate } from '@/utils/currency';
import { formatDayNumber, formatShortWeekday } from '@/utils/dates';
import { DashboardTools } from '@/components/DashboardTools';
import { useHabitsStore } from '@/store/habitsStore';
import { useTasksStore } from '@/store/tasksStore';
import { useJournalStore } from '@/store/journalStore';

export default function StatisticsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const quranDailyGoalPages = useSettingsStore((s) => s.settings.quranDailyGoalPages);
  const habits = useHabitsStore((s) => s.habits);
  const tasks = useTasksStore((s) => s.tasks);
  const journalEntries = useJournalStore((s) => s.entries);

  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [stats, setStats] = useState<RangeStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await computeRangeStats(period, quranDailyGoalPages);
    setStats(data);
  }, [period, quranDailyGoalPages]);

  useEffect(() => {
    const task = setTimeout(() => void load(), 0);
    return () => clearTimeout(task);
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const labelFor = (dateKey: string) =>
    period === 'weekly' ? formatShortWeekday(dateKey) : formatDayNumber(dateKey);

  // For monthly 30-day charts, show every 5th label cleanly
  const sampleBars = <T extends { date: string }>(
    items: T[],
    getVal: (t: T) => number,
    color: string
  ) => {
    const slice = period === 'weekly' ? items : items.filter((_, i) => i % 2 === 1);
    return slice.map((item, idx) => ({
      label: period === 'weekly' || idx % 3 === 0 ? labelFor(item.date) : '',
      value: getVal(item),
      color,
    }));
  };

  return (
    <Screen mood="dashboard" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <SubScreenHeader
        title="Statistics"
        subtitle="Honest progress from recorded data"
        onBack={() => router.back()}
      />

      <SegmentedControl
        options={[
          { value: 'weekly', label: 'Last 7 Days' },
          { value: 'monthly', label: 'Last 30 Days' },
        ]}
        value={period}
        onChange={setPeriod}
      />

      <Card variant="alt">
        <Text style={[styles.noteText, { color: colors.textSecondary }]}>
          Completion percentages use scheduled items in this date range. Items you have not logged
          are shown separately and are never counted as missed.
        </Text>
      </Card>

      <DashboardTools
        view="calendar"
        habits={habits}
        tasks={tasks}
        journalEntries={journalEntries}
        openDecisionsCount={0}
        quickAddOpen={false}
        onCloseQuickAdd={() => undefined}
      />

      {stats ? (
        <>
          {/* Habits */}
          <Card style={styles.sectionCard}>
            <View style={styles.headRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Habit Consistency</Text>
              <Badge
                label={
                  stats.habits.rateOfExpected === null
                    ? 'No logs'
                    : `${stats.habits.rateOfExpected}% expected`
                }
                tone={stats.habits.rateOfExpected !== null ? 'accent' : 'neutral'}
              />
            </View>
            <ProgressBar
              progress={
                stats.habits.rateOfExpected === null
                  ? null
                  : stats.habits.rateOfExpected / 100
              }
              color={colors.accent}
            />
            <Text style={[styles.breakdown, { color: colors.textMuted }]}>
              {stats.habits.rateOfExpected === null ? 'No scheduled habits' : `${stats.habits.rateOfExpected}% of expected complete`} · {stats.habits.completed} done ·{' '}
              {stats.habits.missed} missed · {stats.habits.unrecorded} not logged ({stats.habits.activeCount} active habits)
            </Text>
            <MiniBarChart
              data={sampleBars(stats.habits.dailySeries, (d) => d.completed, colors.accent)}
              height={100}
              emptyLabel="No habit completions recorded in this range"
            />
          </Card>

          {/* Tasks */}
          <Card style={styles.sectionCard}>
            <View style={styles.headRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Task Completion</Text>
              <Badge
                label={stats.tasks.rate === null ? 'No tasks' : `${stats.tasks.rate}%`}
                tone={stats.tasks.rate !== null ? 'success' : 'neutral'}
              />
            </View>
            <ProgressBar
              progress={stats.tasks.rate === null ? null : stats.tasks.rate / 100}
              color={colors.success}
            />
            <View style={styles.kpiRow}>
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiVal, { color: colors.success }]}>
                  {stats.tasks.completed}
                </Text>
                <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>Completed</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiVal, { color: colors.text }]}>{stats.tasks.pending}</Text>
                <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>Pending</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiVal, { color: colors.danger }]}>{stats.tasks.overdue}</Text>
                <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>Overdue</Text>
              </View>
            </View>
          </Card>

          {/* Financial summary for the selected range, with currencies kept separate */}
          <Card style={styles.sectionCard}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Financial Summary for Period
            </Text>
            <View style={styles.finBox}>
              <View style={styles.headRow}>
                <Text style={[styles.finLabel, { color: colors.textSecondary }]}>USD ($)</Text>
                <Text style={[styles.finRate, { color: colors.text }]}>
                  {stats.financeUsd.savingsRate === null
                    ? 'No income logged'
                    : formatSavingsRate(stats.financeUsd.savingsRate)}
                </Text>
              </View>
              <Text style={[styles.breakdown, { color: colors.textMuted }]}>
                In: {formatMoney(stats.financeUsd.incomeMinor, 'USD')} · Out:{' '}
                {formatMoney(stats.financeUsd.expenseMinor, 'USD')} · Net:{' '}
                {formatMoney(stats.financeUsd.netMinor, 'USD')}
              </Text>
              {stats.financeUsd.totalSavingsGoalsMinor > 0 ? (
                <>
                  <ProgressBar
                    progress={
                      stats.financeUsd.totalSavedMinor / stats.financeUsd.totalSavingsGoalsMinor
                    }
                    color={colors.accent}
                  />
                  <Text style={[styles.breakdown, { color: colors.textMuted }]}>
                    Goals: {formatMoney(stats.financeUsd.totalSavedMinor, 'USD')} /{' '}
                    {formatMoney(stats.financeUsd.totalSavingsGoalsMinor, 'USD')}
                  </Text>
                </>
              ) : null}
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.finBox}>
              <View style={styles.headRow}>
                <Text style={[styles.finLabel, { color: colors.textSecondary }]}>
                  Somaliland Shilling (Sl.Sh)
                </Text>
                <Text style={[styles.finRate, { color: colors.text }]}>
                  {stats.financeSlsh.savingsRate === null
                    ? 'No income logged'
                    : formatSavingsRate(stats.financeSlsh.savingsRate)}
                </Text>
              </View>
              <Text style={[styles.breakdown, { color: colors.textMuted }]}>
                In: {formatMoney(stats.financeSlsh.incomeMinor, 'SLSH')} · Out:{' '}
                {formatMoney(stats.financeSlsh.expenseMinor, 'SLSH')} · Net:{' '}
                {formatMoney(stats.financeSlsh.netMinor, 'SLSH')}
              </Text>
              {stats.financeSlsh.totalSavingsGoalsMinor > 0 ? (
                <>
                  <ProgressBar
                    progress={
                      stats.financeSlsh.totalSavedMinor / stats.financeSlsh.totalSavingsGoalsMinor
                    }
                    color={colors.success}
                  />
                  <Text style={[styles.breakdown, { color: colors.textMuted }]}>
                    Goals: {formatMoney(stats.financeSlsh.totalSavedMinor, 'SLSH')} /{' '}
                    {formatMoney(stats.financeSlsh.totalSavingsGoalsMinor, 'SLSH')}
                  </Text>
                </>
              ) : null}
            </View>
          </Card>

          {/* Prayers */}
          <Card style={styles.sectionCard}>
            <View style={styles.headRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Prayer Tracking</Text>
              <Badge
                label={
                  stats.prayers.rateOfExpected === null
                    ? 'No logs'
                    : `${stats.prayers.rateOfExpected}% expected`
                }
                tone="success"
              />
            </View>
            <ProgressBar
              progress={
                stats.prayers.rateOfExpected === null
                  ? null
                  : stats.prayers.rateOfExpected / 100
              }
              color={colors.success}
            />
            <Text style={[styles.breakdown, { color: colors.textMuted }]}>
              {stats.prayers.prayed} of {stats.prayers.expectedSlots} expected prayed · {stats.prayers.missed} missed ·{' '}
              {stats.prayers.unrecorded} not logged
            </Text>
            <MiniBarChart
              data={sampleBars(stats.prayers.dailySeries, (d) => d.prayed, colors.success)}
              height={100}
              emptyLabel="No prayer logs in this range"
            />
          </Card>

          {/* Quran */}
          <Card style={styles.sectionCard}>
            <View style={styles.headRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Quran Consistency</Text>
              <Badge label={`${stats.quran.totalPages} pages`} tone="accent" />
            </View>
            <Text style={[styles.breakdown, { color: colors.textMuted }]}>
              Read on {stats.quran.daysWithReading}/{stats.daysCount} days · Met daily goal (
              {stats.quran.dailyGoal}p) on {stats.quran.daysMeetingGoal} days
            </Text>
            <MiniBarChart
              data={sampleBars(stats.quran.dailySeries, (d) => d.pages, colors.accent)}
              height={100}
              emptyLabel="No Quran sessions in this range"
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  noteText: { ...typography.caption },
  sectionCard: { gap: spacing.sm + 2 },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: { ...typography.h3 },
  breakdown: { ...typography.caption },
  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  kpiBox: { flex: 1, alignItems: 'center', gap: 2 },
  kpiVal: { ...typography.h1 },
  kpiLbl: { ...typography.caption },
  finBox: { gap: 6 },
  finLabel: { ...typography.bodyMedium },
  finRate: { ...typography.caption, fontWeight: '700' },
  divider: { height: 1, marginVertical: 4 },
});

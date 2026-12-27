import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { ProgressRing } from '@/components/ProgressRing';
import { ProgressBar } from '@/components/BarChart';
import { SectionHeader } from '@/components/SectionHeader';
import { Badge } from '@/components/Badge';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { useSettingsStore } from '@/store/settingsStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useFinanceStore } from '@/store/financeStore';
import { useIslamicStore } from '@/store/islamicStore';
import { useTasksStore } from '@/store/tasksStore';
import { useDecisionsStore } from '@/store/decisionsStore';
import { useJournalStore } from '@/store/journalStore';
import { formatLongDate, getGreeting, todayKey } from '@/utils/dates';
import { getDailyMotivationalMessage } from '@/utils/motivation';
import { formatMoney } from '@/utils/currency';
import { PRAYER_ORDER } from '@/types';
import { DashboardTools } from '@/components/DashboardTools';
import { GettingStartedGuide } from '@/components/GettingStartedGuide';
import { loadGettingStartedSeen } from '@/database/repositories/settingsRepo';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const compact = useWindowDimensions().width < 370;
  const [refreshing, setRefreshing] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [gettingStartedOpen, setGettingStartedOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void loadGettingStartedSeen().then((seen) => {
      if (active && !seen) setGettingStartedOpen(true);
    });
    return () => { active = false; };
  }, []);

  const settings = useSettingsStore((s) => s.settings);
  const habits = useHabitsStore((s) => s.habits);
  const habitLogs = useHabitsStore((s) => s.logs);
  const usdSummary = useFinanceStore((s) => s.usdSummary);
  const slshSummary = useFinanceStore((s) => s.slshSummary);
  const prayerLogs = useIslamicStore((s) => s.prayerLogs);
  const weeklyQuran = useIslamicStore((s) => s.weeklyQuranSessions);
  const tasks = useTasksStore((s) => s.tasks);
  const toggleTask = useTasksStore((s) => s.toggleTask);
  const decisions = useDecisionsStore((s) => s.decisions);
  const journalEntries = useJournalStore((s) => s.entries);

  const today = todayKey();
  const greeting = getGreeting();
  const motivation = useMemo(() => getDailyMotivationalMessage(), []);

  const topThreeTasks = useMemo(
    () => tasks.filter((t) => t.topThreeDate === today).slice(0, 3),
    [tasks, today]
  );

  const todayHabitsStats = useMemo(() => {
    const dailyHabits = habits.filter((habit) => habit.frequency === 'daily');
    const activeIds = new Set(dailyHabits.map((h) => h.id));
    const logsToday = habitLogs.filter((l) => l.date === today && activeIds.has(l.habitId));
    const completed = logsToday.filter((l) => l.status === 'completed').length;
    const missed = logsToday.filter((l) => l.status === 'missed').length;
    const recorded = completed + missed;
    return { total: dailyHabits.length, completed, missed, recorded };
  }, [habits, habitLogs, today]);

  const todayPrayerStats = useMemo(() => {
    const logsToday = prayerLogs.filter((p) => p.date === today);
    const prayed = logsToday.filter((p) => p.status === 'prayed').length;
    const missed = logsToday.filter((p) => p.status === 'missed').length;
    return {
      total: PRAYER_ORDER.length,
      prayed,
      missed,
      recorded: prayed + missed,
    };
  }, [prayerLogs, today]);

  const todayQuranPages = useMemo(
    () =>
      weeklyQuran
        .filter((q) => q.date === today)
        .reduce((sum, s) => sum + s.pagesRead, 0),
    [weeklyQuran, today]
  );

  // Daily progress is measured against expected items, not only items already recorded.
  const dailyProgress = useMemo(() => {
    const done =
      todayHabitsStats.completed +
      todayPrayerStats.prayed +
      topThreeTasks.filter((t) => t.isCompleted).length;
    const expected = todayHabitsStats.total + todayPrayerStats.total + topThreeTasks.length;
    if (expected === 0) return { ratio: null as number | null, done: 0, expected: 0 };
    return { ratio: done / expected, done, expected };
  }, [todayHabitsStats, todayPrayerStats, topThreeTasks]);

  const openDecisionsCount = useMemo(
    () => decisions.filter((d) => d.status === 'open').length,
    [decisions]
  );

  const hasTodayJournal = useMemo(
    () => journalEntries.some((j) => j.date === today),
    [journalEntries, today]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        useHabitsStore.getState().refresh(),
        useFinanceStore.getState().refresh(),
        useIslamicStore.getState().refresh(),
        useTasksStore.getState().refresh(),
        useDecisionsStore.getState().refresh(),
        useJournalStore.getState().refresh(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const quickModules: {
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    route: '/decisions' | '/journal' | '/statistics' | '/settings';
    tint: string;
  }[] = [
    {
      title: 'Decisions',
      subtitle: openDecisionsCount > 0 ? `${openDecisionsCount} open review` : 'Decision log',
      icon: 'git-branch-outline',
      route: '/decisions',
      tint: colors.accent,
    },
    {
      title: 'Journal',
      subtitle: hasTodayJournal ? 'Logged today' : 'Daily reflection',
      icon: 'journal-outline',
      route: '/journal',
      tint: colors.success,
    },
    {
      title: 'Statistics',
      subtitle: 'Weekly & monthly',
      icon: 'stats-chart-outline',
      route: '/statistics',
      tint: '#818CF8',
    },
    {
      title: 'Settings',
      subtitle: 'Backup & theme',
      icon: 'settings-outline',
      route: '/settings',
      tint: colors.textSecondary,
    },
  ];

  return (
    <Screen
      mood="dashboard"
      onRefresh={() => void handleRefresh()}
      refreshing={refreshing}
      floatingAction={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open quick add"
          onPress={() => setQuickAddOpen(true)}
          style={[styles.quickAddFab, { backgroundColor: colors.accent, borderColor: colors.glassBorder }]}
        >
          <Ionicons name="add" size={28} color={colors.accentText} />
        </Pressable>
      }
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Image
            source={require('../../assets/images/life-os-emblem.png')}
            accessible
            accessibilityLabel="LIFE OS emblem"
            style={styles.headerEmblem}
            resizeMode="contain"
          />
          <View style={styles.headerText}>
            <Text style={[styles.brandKicker, { color: colors.accent }]}>LIFE OS</Text>
            <Text style={[styles.greeting, { color: colors.text }]}>{greeting}</Text>
            <Text style={[styles.date, { color: colors.textMuted }]}>{formatLongDate(today)}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Settings"
          onPress={() => router.push('/settings')}
          style={[
            styles.settingsBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          hitSlop={8}
        >
          <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Daily Progress & Motivation Hero */}
      <Card style={styles.heroCard}>
        <View style={styles.heroRow}>
          <ProgressRing
            size={104}
            strokeWidth={10}
            progress={dailyProgress.ratio}
            sublabel={dailyProgress.expected > 0 ? `${dailyProgress.done}/${dailyProgress.expected} expected` : 'No items'}
          />
          <View style={styles.heroInfo}>
            <Text style={[styles.heroTitle, { color: colors.text }]}>Daily Progress</Text>
            <Text style={[styles.heroSubtitle, { color: colors.textMuted }]}>
              {dailyProgress.expected === 0
                ? 'Start recording today’s habits, prayers, or top 3 tasks.'
                : `${dailyProgress.done} of ${dailyProgress.expected} expected items completed today.`}
            </Text>
            <View style={styles.heroBadges}>
              <Badge
                label={`Daily habits ${todayHabitsStats.completed}/${todayHabitsStats.total}`}
                tone={todayHabitsStats.completed > 0 ? 'accent' : 'neutral'}
              />
              <Badge
                label={`Prayers ${todayPrayerStats.prayed}/5`}
                tone={todayPrayerStats.prayed > 0 ? 'success' : 'neutral'}
              />
            </View>
          </View>
        </View>
        <View style={[styles.quoteBox, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name="sparkles-outline" size={16} color={colors.accent} />
          <Text style={[styles.quoteText, { color: colors.textSecondary }]}>{motivation}</Text>
        </View>
      </Card>

      {/* Top 3 Most Important Tasks */}
      <SectionHeader
        title="Today’s Top 3"
        actionLabel="Manage"
        onAction={() => router.push('/tasks')}
      />
      <Card padded={false}>
        {topThreeTasks.length === 0 ? (
          <Pressable
            onPress={() => router.push('/tasks')}
            style={styles.emptyTopThree}
          >
            <Ionicons name="star-outline" size={20} color={colors.accent} />
            <Text style={[styles.emptyInlineText, { color: colors.textMuted }]}>
              Pin up to 3 important tasks for today from Tasks.
            </Text>
          </Pressable>
        ) : (
          topThreeTasks.map((task, idx) => (
            <Pressable
              key={task.id}
              onPress={() => void toggleTask(task.id, !task.isCompleted)}
              style={[
                styles.taskRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              <Ionicons
                name={task.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={task.isCompleted ? colors.success : colors.accent}
              />
              <Text
                style={[
                  styles.taskTitle,
                  {
                    color: task.isCompleted ? colors.textMuted : colors.text,
                    textDecorationLine: task.isCompleted ? 'line-through' : 'none',
                  },
                ]}
              >
                {task.title}
              </Text>
              <Badge
                label={task.priority.toUpperCase()}
                tone={
                  task.priority === 'high'
                    ? 'danger'
                    : task.priority === 'medium'
                    ? 'warning'
                    : 'neutral'
                }
              />
            </Pressable>
          ))
        )}
      </Card>

      <DashboardTools
        habits={habits}
        tasks={tasks}
        journalEntries={journalEntries}
        openDecisionsCount={openDecisionsCount}
        quickAddOpen={quickAddOpen}
        onCloseQuickAdd={() => setQuickAddOpen(false)}
      />

      <GettingStartedGuide
        visible={gettingStartedOpen}
        onClose={() => setGettingStartedOpen(false)}
      />

      {/* Module Overviews */}
      <View style={[styles.twoCol, compact && styles.stackCol]}>
        <Card style={styles.colCard} onPress={() => router.push('/habits')}>
          <View style={styles.miniTop}>
            <Ionicons name="flame-outline" size={18} color={colors.accent} />
            <Text style={[styles.miniLabel, { color: colors.textMuted }]}>Daily Habits</Text>
          </View>
          <Text style={[styles.miniValue, { color: colors.text }]}>
            {todayHabitsStats.completed} / {todayHabitsStats.total}
          </Text>
          <Text style={[styles.miniFoot, { color: colors.textMuted }]}>
            {todayHabitsStats.total === 0
              ? 'Tap to add habits'
              : `${todayHabitsStats.total - todayHabitsStats.recorded} unrecorded`}
          </Text>
          <ProgressBar
            progress={
              todayHabitsStats.total > 0
                ? todayHabitsStats.completed / todayHabitsStats.total
                : null
            }
          />
        </Card>

        <Card style={styles.colCard} onPress={() => router.push('/islamic')}>
          <View style={styles.miniTop}>
            <Ionicons name="moon-outline" size={18} color={colors.success} />
            <Text style={[styles.miniLabel, { color: colors.textMuted }]}>Islamic</Text>
          </View>
          <Text style={[styles.miniValue, { color: colors.text }]}>
            {todayPrayerStats.prayed} / 5
          </Text>
          <Text style={[styles.miniFoot, { color: colors.textMuted }]}>
            Quran: {todayQuranPages}/{settings.quranDailyGoalPages} pages
          </Text>
          <ProgressBar
            progress={todayPrayerStats.prayed / 5}
            color={colors.success}
          />
        </Card>
      </View>

      {/* Financial Overview (strictly separated USD & Sl.Sh) */}
      <SectionHeader
        title="Financial Overview"
        actionLabel="Open Money"
        onAction={() => router.push('/finance')}
      />
      <Card onPress={() => router.push('/finance')}>
        <View style={[styles.finGrid, compact && styles.finGridCompact]}>
          <View style={styles.finCol}>
            <Text style={[styles.finTag, { color: colors.textMuted }]}>USD BALANCE</Text>
            <Text style={[styles.finVal, { color: colors.text }]} numberOfLines={1}>
              {formatMoney(usdSummary.balanceMinor, 'USD')}
            </Text>
            <Text style={[styles.finSub, { color: colors.textMuted }]}>
              Month: +{formatMoney(usdSummary.monthIncomeMinor, 'USD')} / -
              {formatMoney(usdSummary.monthExpenseMinor, 'USD')}
            </Text>
          </View>
          <View style={[compact ? styles.finDividerCompact : styles.finDivider, { backgroundColor: colors.border }]} />
          <View style={styles.finCol}>
            <Text style={[styles.finTag, { color: colors.textMuted }]}>SL.SH BALANCE</Text>
            <Text style={[styles.finVal, { color: colors.text }]} numberOfLines={1}>
              {formatMoney(slshSummary.balanceMinor, 'SLSH')}
            </Text>
            <Text style={[styles.finSub, { color: colors.textMuted }]}>
              Rate: 1 USD = {settings.exchangeRateSlshPerUsd.toLocaleString()} Sl.Sh
            </Text>
          </View>
        </View>
      </Card>

      {/* Quick Access */}
      <SectionHeader title="Quick Access" />
      <View style={styles.quickGrid}>
        {quickModules.map((mod) => (
          <Card
            key={mod.route}
            style={styles.quickCard}
            onPress={() => router.push(mod.route)}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name={mod.icon} size={20} color={mod.tint} />
            </View>
            <View style={styles.quickCopy}>
              <Text style={[styles.quickTitle, { color: colors.text }]}>{mod.title}</Text>
              <Text style={[styles.quickSub, { color: colors.textMuted }]} numberOfLines={2}>
                {mod.subtitle}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  headerEmblem: {
    width: 44,
    height: 44,
  },
  headerText: {
    gap: 2,
    flex: 1,
  },
  brandKicker: {
    ...typography.micro,
    letterSpacing: 2,
  },
  greeting: {
    ...typography.display,
  },
  date: {
    ...typography.caption,
  },
  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    gap: spacing.md,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  heroInfo: {
    flex: 1,
    gap: 6,
  },
  heroTitle: {
    ...typography.h3,
  },
  heroSubtitle: {
    ...typography.caption,
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  quoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  quoteText: {
    ...typography.caption,
    flex: 1,
  },
  emptyTopThree: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  emptyInlineText: {
    ...typography.body,
    flex: 1,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  taskTitle: {
    ...typography.bodyMedium,
    flex: 1,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stackCol: { flexDirection: 'column' },
  colCard: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  miniTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniLabel: {
    ...typography.caption,
  },
  miniValue: {
    ...typography.h1,
  },
  miniFoot: {
    ...typography.micro,
    marginBottom: 4,
  },
  finGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.md,
  },
  finCol: {
    flex: 1,
    gap: 4,
  },
  finDivider: {
    width: 1,
  },
  finGridCompact: { flexDirection: 'column' },
  finDividerCompact: { height: 1, width: '100%' },
  finTag: {
    ...typography.micro,
    letterSpacing: 0.8,
  },
  finVal: {
    fontSize: 18,
    fontWeight: '700',
  },
  finSub: {
    fontSize: 11,
  },
  quickGrid: {
    gap: spacing.sm + 2,
  },
  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 76,
    gap: spacing.md,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCopy: { flex: 1, gap: 3 },
  quickTitle: {
    ...typography.h3,
  },
  quickSub: {
    ...typography.caption,
  },
  quickAddFab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
});

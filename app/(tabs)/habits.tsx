import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ModalSheet } from '@/components/ModalSheet';
import { SegmentedControl } from '@/components/SegmentedControl';
import { CalendarDayTone, CalendarGrid } from '@/components/CalendarGrid';
import { ProgressBar } from '@/components/BarChart';
import { useTheme } from '@/theme/ThemeContext';
import { HABIT_COLORS, HABIT_ICONS, radius, spacing, typography } from '@/theme/tokens';
import { useHabitsStore } from '@/store/habitsStore';
import { computeHabitStreaks } from '@/database/repositories/habitsRepo';
import { Habit, HabitFrequency, HabitGroup, HabitLogStatus } from '@/types';
import {
  addMonths,
  currentMonthKey,
  formatDisplayDate,
  getMonthDays,
  getRecentDays,
  toDateKey,
  todayKey,
} from '@/utils/dates';
import { percentage, requireNonEmpty } from '@/utils/validation';
import { expectedHabitOccurrences } from '@/utils/habits';

export default function HabitsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const compact = useWindowDimensions().width < 370;
  const habits = useHabitsStore((s) => s.habits);
  const logs = useHabitsStore((s) => s.logs);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const editHabit = useHabitsStore((s) => s.editHabit);
  const removeHabit = useHabitsStore((s) => s.removeHabit);
  const logHabit = useHabitsStore((s) => s.logHabit);
  const addStarterHabits = useHabitsStore((s) => s.addStarterHabits);
  const refresh = useHabitsStore((s) => s.refresh);

  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [calendarMonth, setCalendarMonth] = useState(currentMonthKey());
  const [showCalendar, setShowCalendar] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Form modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [group, setGroup] = useState<HabitGroup>('daily');
  const [expandedHabitId, setExpandedHabitId] = useState<string | null>(null);
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [icon, setIcon] = useState(HABIT_ICONS[0]);
  const [titleError, setTitleError] = useState<string | null>(null);

  const today = todayKey();
  const currentMonth = currentMonthKey();

  const logMap = useMemo(() => {
    const map = new Map<string, HabitLogStatus>();
    for (const l of logs) {
      map.set(`${l.habitId}|${l.date}`, l.status);
    }
    return map;
  }, [logs]);

  const logsByHabit = useMemo(() => {
    const map = new Map<string, typeof logs>();
    for (const l of logs) {
      const list = map.get(l.habitId) ?? [];
      list.push(l);
      map.set(l.habitId, list);
    }
    return map;
  }, [logs]);

  const summary = useMemo(() => {
    const activeIds = new Set(habits.map((h) => h.id));
    const weekDateList = getRecentDays(7, today);
    const weekDays = new Set(weekDateList);
    const monthDateList = getMonthDays(currentMonth).filter((d) => d <= today);
    const monthDays = new Set(monthDateList);

    let weekDone = 0;
    let weekRecorded = 0;
    let monthDone = 0;
    let monthRecorded = 0;

    for (const l of logs) {
      if (!activeIds.has(l.habitId)) continue;
      if (weekDays.has(l.date)) {
        weekRecorded++;
        if (l.status === 'completed') weekDone++;
      }
      if (monthDays.has(l.date)) {
        monthRecorded++;
        if (l.status === 'completed') monthDone++;
      }
    }

    const weekExpected = habits.reduce(
      (sum, habit) => {
        const createdDate = toDateKey(new Date(habit.createdAt));
        const activeDays = weekDateList.filter((day) => day >= createdDate).length;
        return sum + expectedHabitOccurrences(habit.frequency, activeDays);
      },
      0
    );
    const monthExpected = habits.reduce(
      (sum, habit) => {
        const createdDate = toDateKey(new Date(habit.createdAt));
        const activeDays = monthDateList.filter((day) => day >= createdDate).length;
        return sum + expectedHabitOccurrences(habit.frequency, activeDays);
      },
      0
    );

    return {
      weekRate: percentage(weekDone, weekExpected),
      weekDone,
      weekExpected,
      weekRecorded,
      weekUnrecorded: Math.max(0, weekExpected - weekRecorded),
      monthRate: percentage(monthDone, monthExpected),
      monthDone,
      monthExpected,
      monthRecorded,
      monthUnrecorded: Math.max(0, monthExpected - monthRecorded),
    };
  }, [habits, logs, today, currentMonth]);

  const openCreate = () => {
    setEditingHabit(null);
    setTitle('');
    setDescription('');
    setFrequency('daily');
    setGroup('daily');
    setColor(HABIT_COLORS[0]);
    setIcon(HABIT_ICONS[0]);
    setTitleError(null);
    setModalOpen(true);
  };

  const openEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setTitle(habit.title);
    setDescription(habit.description);
    setFrequency(habit.frequency);
    setGroup(habit.group);
    setColor(habit.color);
    setIcon(habit.icon);
    setTitleError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const err = requireNonEmpty(title, 'Habit name', 80);
    if (err) {
      setTitleError(err);
      return;
    }
    if (editingHabit) {
      await editHabit(editingHabit.id, { title, description, frequency, group, color, icon });
    } else {
      await addHabit({ title, description, frequency, group, color, icon });
    }
    setModalOpen(false);
  };

  const confirmDelete = (habit: Habit) => {
    Alert.alert(
      'Delete habit?',
      `This will permanently delete "${habit.title}" and all its recorded history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void removeHabit(habit.id) },
      ]
    );
  };

  const handleStatusPress = async (habitId: string, next: HabitLogStatus) => {
    const current = logMap.get(`${habitId}|${selectedDate}`);
    // Tapping the active status clears it back to UNRECORDED (never assumed missed).
    await logHabit(habitId, selectedDate, current === next ? null : next);
  };

  const getCalendarDayTone = (dateKey: string): CalendarDayTone => {
    if (habits.length === 0) return 'none';
    let completed = 0;
    let missed = 0;
    for (const h of habits) {
      const s = logMap.get(`${h.id}|${dateKey}`);
      if (s === 'completed') completed++;
      else if (s === 'missed') missed++;
    }
    if (completed === 0 && missed === 0) return 'none';
    if (completed > 0 && missed === 0) return 'success';
    if (missed > 0 && completed === 0) return 'danger';
    return 'warning';
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const renderHabitGroup = (habitGroup: HabitGroup) => {
    const groupHabits = habits.filter((habit) => habit.group === habitGroup);
    const label = habitGroup === 'core' ? 'Core Habits' : 'Daily Habits';
    return (
      <View key={habitGroup} style={styles.groupSection}>
        <Text style={[styles.groupTitle, { color: colors.text }]}>{label}</Text>
        {groupHabits.length === 0 ? (
          <Text style={[styles.groupEmpty, { color: colors.textMuted }]}>
            {habitGroup === 'core' ? 'Move a habit here to keep it front and center.' : 'No daily habits yet.'}
          </Text>
        ) : groupHabits.map((habit) => {
          const status = logMap.get(`${habit.id}|${selectedDate}`) ?? null;
          const habitHistory = logsByHabit.get(habit.id) ?? [];
          const { currentStreak, bestStreak } = computeHabitStreaks(habitHistory, today);
          const monthHistory = habitHistory.filter(
            (log) => log.date.slice(0, 7) === currentMonth && log.date <= today
          );
          const doneCount = monthHistory.filter((l) => l.status === 'completed').length;
          const createdDate = toDateKey(new Date(habit.createdAt));
          const activeDays = getMonthDays(currentMonth).filter(
            (day) => day <= today && day >= createdDate
          ).length;
          const expectedCount = expectedHabitOccurrences(habit.frequency, activeDays);
          const rate = percentage(doneCount, expectedCount);
          const expanded = expandedHabitId === habit.id;

          return (
            <Card key={habit.id} style={styles.habitCard}>
              <View style={styles.habitTop}>
                <View style={[styles.habitIcon, { backgroundColor: `${habit.color}22` }]}>
                  <Ionicons name={habit.icon as keyof typeof Ionicons.glyphMap} size={22} color={habit.color} />
                </View>
                <View style={styles.habitInfo}>
                  <Text style={[styles.habitTitle, { color: colors.text }]}>{habit.title}</Text>
                  {habit.description ? <Text style={[styles.habitDesc, { color: colors.textMuted }]} numberOfLines={2}>{habit.description}</Text> : null}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`${expanded ? 'Hide' : 'Show'} actions for ${habit.title}`} accessibilityState={{ expanded }} onPress={() => setExpandedHabitId(expanded ? null : habit.id)} hitSlop={10} style={styles.expandButton}>
                  <Ionicons name={expanded ? 'chevron-up' : 'ellipsis-horizontal'} size={19} color={colors.textMuted} />
                </Pressable>
              </View>

              <View style={styles.habitMeta}>
                <Badge label={habit.frequency.toUpperCase()} tone="neutral" />
                <Badge label={`Streak ${currentStreak}d`} tone={currentStreak > 0 ? 'accent' : 'neutral'} />
                <Badge label={`Best ${bestStreak}d`} tone="neutral" />
                <Badge label={rate === null ? 'No scheduled days' : `${rate}% · ${doneCount}/${expectedCount}`} tone={rate !== null && rate >= 75 ? 'success' : 'neutral'} />
              </View>

              <View accessibilityRole="radiogroup" accessibilityLabel={`${habit.title} status for ${formatDisplayDate(selectedDate)}`} style={styles.statusRow}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityLabel={`Mark ${habit.title} completed for ${formatDisplayDate(selectedDate)}`}
                  accessibilityState={{ checked: status === 'completed' }}
                  onPress={() => void handleStatusPress(habit.id, 'completed')}
                  style={[styles.statusBtn, {
                    backgroundColor: status === 'completed' ? colors.accentSoft : colors.surfaceAlt,
                    borderColor: status === 'completed' ? colors.accent : colors.border,
                  }]}
                >
                  <Ionicons name="checkmark-circle" size={18} color={status === 'completed' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.statusText, { color: status === 'completed' ? colors.accent : colors.textSecondary }]}>Completed</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityLabel={`Mark ${habit.title} missed for ${formatDisplayDate(selectedDate)}`}
                  accessibilityState={{ checked: status === 'missed' }}
                  onPress={() => void handleStatusPress(habit.id, 'missed')}
                  style={[styles.statusBtn, {
                    backgroundColor: status === 'missed' ? colors.dangerSoft : colors.surfaceAlt,
                    borderColor: status === 'missed' ? colors.danger : colors.border,
                  }]}
                >
                  <Ionicons name="close-circle" size={18} color={status === 'missed' ? colors.danger : colors.textMuted} />
                  <Text style={[styles.statusText, { color: status === 'missed' ? colors.danger : colors.textSecondary }]}>Missed</Text>
                </Pressable>
              </View>
              {expanded ? (
                <View style={[styles.habitQuickRow, { borderTopColor: colors.border }]}>
                  <Pressable onPress={() => router.push('/settings')} style={styles.habitAction}>
                    <Ionicons name="notifications-outline" size={17} color={colors.accent} />
                    <Text style={[styles.habitActionText, { color: colors.textSecondary }]}>Reminder settings</Text>
                  </Pressable>
                  <Pressable onPress={() => openEdit(habit)} style={styles.habitAction}>
                    <Ionicons name="create-outline" size={17} color={colors.accent} />
                    <Text style={[styles.habitActionText, { color: colors.textSecondary }]}>Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => confirmDelete(habit)} style={styles.habitAction}>
                    <Ionicons name="trash-outline" size={17} color={colors.danger} />
                    <Text style={[styles.habitActionText, { color: colors.danger }]}>Delete</Text>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>
    );
  };

  return (
    <Screen mood="habits" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Habits</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {formatDisplayDate(selectedDate)}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showCalendar ? 'Hide habit calendar' : 'Show habit calendar'}
            accessibilityState={{ selected: showCalendar }}
            onPress={() => setShowCalendar((v) => !v)}
            style={[
              styles.iconBtn,
              {
                backgroundColor: showCalendar ? colors.accentSoft : colors.surface,
                borderColor: showCalendar ? colors.accent : colors.border,
              },
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={20}
              color={showCalendar ? colors.accent : colors.textSecondary}
            />
          </Pressable>
          <Button label="New" icon="add" size="sm" onPress={openCreate} />
        </View>
      </View>

      {/* Honest Weekly & Monthly Overview */}
      <View style={[styles.statsRow, compact && styles.statsStack]}>
        <Card style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>7-DAY RATE</Text>
          <Text style={[styles.statVal, { color: colors.text }]}>
            {summary.weekRate === null ? '—' : `${summary.weekRate}%`}
          </Text>
          <Text style={[styles.statSub, { color: colors.textMuted }]}>
            {summary.weekDone} of {summary.weekExpected} expected
          </Text>
          <ProgressBar
            progress={summary.weekRate === null ? null : summary.weekRate / 100}
            color={colors.accent}
            height={6}
          />
        </Card>
        <Card style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>MONTH RATE</Text>
          <Text style={[styles.statVal, { color: colors.text }]}>
            {summary.monthRate === null ? '—' : `${summary.monthRate}%`}
          </Text>
          <Text style={[styles.statSub, { color: colors.textMuted }]}>
            {summary.monthDone} of {summary.monthExpected} expected · {summary.monthUnrecorded} not logged
          </Text>
          <ProgressBar
            progress={summary.monthRate === null ? null : summary.monthRate / 100}
            color={colors.success}
            height={6}
          />
        </Card>
      </View>

      {showCalendar ? (
        <Card>
          <CalendarGrid
            monthKey={calendarMonth}
            onPrevMonth={() => setCalendarMonth((m) => addMonths(m, -1))}
            onNextMonth={() => setCalendarMonth((m) => addMonths(m, 1))}
            selectedDate={selectedDate}
            onSelectDate={(d) => setSelectedDate(d)}
            getDayTone={getCalendarDayTone}
          />
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Completed</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Mixed</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Missed</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.borderStrong }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Unrecorded</Text>
            </View>
          </View>
        </Card>
      ) : null}

      {selectedDate !== today ? (
        <Pressable
          onPress={() => setSelectedDate(today)}
          style={[styles.backToday, { backgroundColor: colors.accentSoft }]}
        >
          <Text style={[styles.backTodayText, { color: colors.accent }]}>
            Viewing {formatDisplayDate(selectedDate)} · Tap to jump back to today
          </Text>
        </Pressable>
      ) : null}

      {habits.length === 0 ? (
        <EmptyState
          icon="flame-outline"
          title="No habits yet"
          description="Create custom habits that build real discipline, or start with a suggested template set."
          actionLabel="Create Habit"
          onAction={openCreate}
          secondaryLabel="Add starter habits"
          onSecondaryAction={() => void addStarterHabits()}
        />
      ) : (
        <>
          {renderHabitGroup('core')}
          {renderHabitGroup('daily')}
        </>
      )}

      <Text style={[styles.footnote, { color: colors.textMuted }]}>
        Tap an active status again to clear it back to unrecorded. Unrecorded days are never counted
        as failures.
      </Text>

      <ModalSheet
        visible={modalOpen}
        title={editingHabit ? 'Edit Habit' : 'New Habit'}
        onClose={() => setModalOpen(false)}
      >
        <Input
          label="Habit name"
          placeholder="e.g., Wake up early, Learn Python..."
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            setTitleError(null);
          }}
          error={titleError}
        />
        <Input
          label="Description (optional)"
          placeholder="Why this habit matters or what counts as done"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Group</Text>
          <SegmentedControl
            options={[
              { value: 'core', label: 'Core' },
              { value: 'daily', label: 'Daily' },
            ]}
            value={group}
            onChange={setGroup}
          />
        </View>
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Frequency</Text>
          <SegmentedControl
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
            value={frequency}
            onChange={setFrequency}
          />
        </View>
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Color</Text>
          <View style={styles.swatchRow}>
            {HABIT_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: c,
                    borderColor: color === c ? colors.text : 'transparent',
                    borderWidth: color === c ? 2.5 : 0,
                  },
                ]}
              />
            ))}
          </View>
        </View>
        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Icon</Text>
          <View style={styles.iconRow}>
            {HABIT_ICONS.map((ic) => (
              <Pressable
                key={ic}
                onPress={() => setIcon(ic)}
                style={[
                  styles.iconPick,
                  {
                    backgroundColor: icon === ic ? colors.accentSoft : colors.surfaceAlt,
                    borderColor: icon === ic ? colors.accent : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={ic as keyof typeof Ionicons.glyphMap}
                  size={20}
                  color={icon === ic ? colors.accent : colors.textSecondary}
                />
              </Pressable>
            ))}
          </View>
        </View>
        <Button
          label={editingHabit ? 'Save Changes' : 'Create Habit'}
          onPress={() => void handleSave()}
          fullWidth
          size="lg"
        />
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.caption,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statsStack: { flexDirection: 'column' },
  statCard: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    ...typography.micro,
    letterSpacing: 0.7,
  },
  statVal: {
    ...typography.h1,
  },
  statSub: {
    fontSize: 11,
    marginBottom: 4,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
  },
  backToday: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  backTodayText: {
    ...typography.caption,
  },
  habitCard: {
    gap: spacing.md,
  },
  groupSection: { gap: spacing.sm },
  groupTitle: { ...typography.h3, marginTop: spacing.xs },
  groupEmpty: { ...typography.caption, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
  expandButton: { padding: 6, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  habitQuickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, borderTopWidth: 1, paddingTop: spacing.sm },
  habitAction: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingVertical: 4 },
  habitActionText: { ...typography.caption },
  habitTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  habitIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitInfo: {
    flex: 1,
    gap: 2,
  },
  habitTitle: {
    ...typography.h3,
  },
  habitDesc: {
    ...typography.caption,
  },
  editBtns: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: 2,
  },
  habitMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusBtn: {
    minHeight: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  footnote: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    ...typography.caption,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  iconRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  iconPick: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Card } from '@/components/Card';
import { SectionHeader } from '@/components/SectionHeader';
import { ModalSheet } from '@/components/ModalSheet';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { useHabitsStore } from '@/store/habitsStore';
import { useFinanceStore } from '@/store/financeStore';
import { useIslamicStore } from '@/store/islamicStore';
import { useTasksStore } from '@/store/tasksStore';
import { useSettingsStore } from '@/store/settingsStore';
import { addMonths, currentMonthKey, formatDisplayDate, formatMonthLabel, getFirstWeekdayOfMonth, getMonthDays, todayKey } from '@/utils/dates';
import { formatMoney } from '@/utils/currency';
import { listHabitLogsInRange } from '@/database/repositories/habitsRepo';
import { listPrayerLogsInRange } from '@/database/repositories/islamicRepo';
import { listTransactions } from '@/database/repositories/financeRepo';
import { listJournalEntries } from '@/database/repositories/journalRepo';
import type { HabitLog, JournalEntry, PrayerLog, Task, Transaction } from '@/types';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function DayRing({ progress, color, muted }: { progress: number | null; color: string; muted: string }) {
  const size = 34;
  const stroke = 2.5;
  const radiusValue = 13;
  const circumference = 2 * Math.PI * radiusValue;
  return (
    <Svg width={size} height={size} style={styles.ring}>
      <Circle cx={size / 2} cy={size / 2} r={radiusValue} stroke={muted} strokeWidth={stroke} fill="none" />
      {progress !== null ? (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radiusValue}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, progress)))}
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
          fill="none"
        />
      ) : null}
    </Svg>
  );
}

function MinuteLabel({ seconds }: { seconds: number }) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return <Text>{`${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`}</Text>;
}

export function DashboardTools({
  habits,
  tasks,
  journalEntries,
  openDecisionsCount,
  quickAddOpen,
  onCloseQuickAdd,
  onLogHabit,
  onCompleteTask,
}: {
  habits: ReturnType<typeof useHabitsStore.getState>['habits'];
  tasks: Task[];
  journalEntries: JournalEntry[];
  openDecisionsCount: number;
  quickAddOpen: boolean;
  onCloseQuickAdd: () => void;
  onLogHabit: (habitId: string) => Promise<void>;
  onCompleteTask: (taskId: string) => Promise<void>;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [prayerLogs, setPrayerLogs] = useState<PrayerLog[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [calendarJournalEntries, setCalendarJournalEntries] = useState<JournalEntry[]>(journalEntries);
  const [quickAction, setQuickAction] = useState<'expense' | 'task' | 'quran' | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickPages, setQuickPages] = useState('');
  const [quickCurrency, setQuickCurrency] = useState<'USD' | 'SLSH'>('USD');
  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const addTask = useTasksStore((state) => state.addTask);
  const addQuranSession = useIslamicStore((state) => state.addQuranSession);
  const defaultCurrency = useSettingsStore((state) => state.settings.defaultCurrency);
  const [duration, setDuration] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const remainingRef = useRef(25 * 60);
  const [running, setRunning] = useState(false);
  const [linkedTask, setLinkedTask] = useState<string | null>(null);
  const [linkedHabit, setLinkedHabit] = useState<string | null>(null);
  const today = todayKey();

  const finishFocus = useCallback(async () => {
    if (linkedHabit) await onLogHabit(linkedHabit);
    if (linkedTask) await onCompleteTask(linkedTask);
    Alert.alert('Focus session complete', linkedHabit || linkedTask
      ? 'Your selected habit or task has been marked complete.'
      : 'Nice work. Your focus session is recorded on this screen.');
  }, [linkedHabit, linkedTask, onLogHabit, onCompleteTask]);

  useEffect(() => {
    let active = true;
    const days = getMonthDays(monthKey);
    const start = days[0];
    const end = days[days.length - 1];
    void Promise.all([
      listHabitLogsInRange(start, end),
      listPrayerLogsInRange(start, end),
      listTransactions({ monthKey }),
      listJournalEntries(),
    ]).then(([logs, prayers, txns, journal]) => {
      if (active) {
        setHabitLogs(logs);
        setPrayerLogs(prayers);
        setTransactions(txns);
        setCalendarJournalEntries(journal);
      }
    });
    return () => { active = false; };
  }, [monthKey]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      const next = Math.max(0, remainingRef.current - 1);
      remainingRef.current = next;
      setRemaining(next);
      if (next === 0) {
        clearInterval(timer);
        setRunning(false);
        void finishFocus();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [running, finishFocus]);

  const days = getMonthDays(monthKey);
  const cells: (string | null)[] = [...Array.from({ length: getFirstWeekdayOfMonth(monthKey) }, () => null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);

  const selected = useMemo(() => {
    const h = habitLogs.filter((log) => log.date === selectedDate);
    const p = prayerLogs.filter((log) => log.date === selectedDate);
    const t = transactions.filter((txn) => txn.date === selectedDate);
    const due = tasks.filter((task) => task.dueDate === selectedDate || task.topThreeDate === selectedDate);
    const journal = calendarJournalEntries.find((entry) => entry.date === selectedDate);
    const completed = h.filter((log) => log.status === 'completed').length +
      p.filter((log) => log.status === 'prayed').length +
      due.filter((task) => task.isCompleted).length +
      (journal ? 1 : 0) + (t.length ? 1 : 0);
    const tracked = h.length + p.length + due.length + (journal ? 1 : 0) + (t.length ? 1 : 0);
    return { h, p, t, due, journal, completed, tracked };
  }, [habitLogs, prayerLogs, transactions, tasks, calendarJournalEntries, selectedDate]);

  const dateSummary = (date: string) => {
    const h = habitLogs.filter((log) => log.date === date);
    const p = prayerLogs.filter((log) => log.date === date);
    const t = transactions.filter((txn) => txn.date === date);
    const due = tasks.filter((task) => task.dueDate === date || task.topThreeDate === date);
    const journal = calendarJournalEntries.some((entry) => entry.date === date);
    const total = h.length + p.length + due.length + (journal ? 1 : 0) + (t.length ? 1 : 0);
    const done = h.filter((log) => log.status === 'completed').length +
      p.filter((log) => log.status === 'prayed').length +
      due.filter((task) => task.isCompleted).length + (journal ? 1 : 0) + (t.length ? 1 : 0);
    return total > 0 ? done / total : null;
  };

  type Suggestion = {
    icon: keyof typeof Ionicons.glyphMap;
    text: string;
    route: '/habits' | '/decisions' | '/tasks' | `/journal/${string}`;
  };
  const suggestions: Suggestion[] = [];
  if (habits.length > habitLogs.filter((log) => log.date === today).length) {
    suggestions.push({
      icon: 'checkmark-circle-outline',
      text: 'Some habits are still unrecorded today.',
      route: '/habits',
    });
  }
  if (openDecisionsCount > 0) {
    suggestions.push({
      icon: 'git-branch-outline',
      text: `${openDecisionsCount} open decision${openDecisionsCount === 1 ? '' : 's'} ready for review.`,
      route: '/decisions',
    });
  }
  if (!calendarJournalEntries.some((entry) => entry.date === today) && new Date().getHours() >= 18) {
    suggestions.push({
      icon: 'journal-outline',
      text: 'Evening reflection is ready when you are.',
      route: `/journal/${today}`,
    });
  }
  if (tasks.some((task) => !task.isCompleted && task.dueDate && task.dueDate < today)) {
    suggestions.push({
      icon: 'alert-circle-outline',
      text: 'You have overdue tasks to review.',
      route: '/tasks',
    });
  }

  const chooseDuration = (minutes: number) => {
    if (running) return;
    setDuration(minutes);
    setRemaining(minutes * 60);
    remainingRef.current = minutes * 60;
  };

  const resetQuickAction = () => {
    setQuickAction(null);
    setQuickTitle('');
    setQuickAmount('');
    setQuickPages('');
    setQuickCurrency(defaultCurrency);
  };

  const saveQuickAction = async () => {
    if (quickAction === 'expense') {
      const amount = Number(quickAmount);
      if (!Number.isFinite(amount) || amount <= 0 || !quickTitle.trim()) {
        Alert.alert('Add an amount and title', 'Enter a positive amount and a short expense title.');
        return;
      }
      await addTransaction({
        type: 'expense',
        currency: quickCurrency,
        amountMinor: Math.round(amount * (quickCurrency === 'USD' ? 100 : 1)),
        categoryId: null,
        title: quickTitle.trim(),
        date: today,
      });
    } else if (quickAction === 'task') {
      if (!quickTitle.trim()) {
        Alert.alert('Add a task title', 'Enter what you want to do.');
        return;
      }
      await addTask({ title: quickTitle.trim(), priority: 'medium', dueDate: today });
    } else if (quickAction === 'quran') {
      const pages = Number(quickPages);
      if (!Number.isInteger(pages) || pages < 1 || pages > 604) {
        Alert.alert('Check the page count', 'Enter a whole number from 1 to 604.');
        return;
      }
      await addQuranSession({ date: today, pagesRead: pages });
    }
    resetQuickAction();
    onCloseQuickAdd();
  };

  return (
    <View>
      <SectionHeader title="Month at a glance" />
      <Card>
        <View style={styles.monthHeader}>
          <Pressable accessibilityLabel="Previous month" onPress={() => {
            const next = addMonths(monthKey, -1); setMonthKey(next); setSelectedDate(getMonthDays(next)[0]);
          }} hitSlop={10}>
            <Ionicons name="chevron-back" size={20} color={colors.textSecondary} />
          </Pressable>
          <Text style={[styles.monthTitle, { color: colors.text }]}>{formatMonthLabel(monthKey)}</Text>
          <Pressable accessibilityLabel="Next month" onPress={() => {
            const next = addMonths(monthKey, 1); setMonthKey(next); setSelectedDate(getMonthDays(next)[0]);
          }} hitSlop={10}>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        <View style={styles.calendarGrid}>
          {WEEKDAYS.map((weekday, index) => (
            <Text key={`${weekday}-${index}`} style={[styles.weekday, { color: colors.textMuted }]}>{weekday}</Text>
          ))}
          {cells.map((date, index) => date ? (
            <Pressable
              key={date}
              accessibilityLabel={`${formatDisplayDate(date)} progress`}
              onPress={() => setSelectedDate(date)}
              style={[
                styles.dayCell,
                selectedDate === date && { backgroundColor: colors.accentSoft, borderColor: colors.accent },
                date === today && { borderColor: colors.accent },
              ]}
            >
              <DayRing progress={dateSummary(date)} color={colors.accent} muted={colors.border} />
              <Text style={[styles.dayNumber, { color: colors.text }]}>{Number(date.slice(-2))}</Text>
            </Pressable>
          ) : <View key={`blank-${index}`} style={styles.dayCell} />)}
        </View>
        <View style={[styles.dayDetail, { borderTopColor: colors.border }]}>
          <Text style={[styles.detailDate, { color: colors.text }]}>{formatDisplayDate(selectedDate)}</Text>
          <Text style={[styles.detailText, { color: colors.accent }]}>
            {selected.tracked > 0
              ? `${selected.completed}/${selected.tracked} tracked items complete`
              : 'No activity recorded for this date.'}
          </Text>
          <Text style={[styles.detailText, { color: colors.textSecondary }]}>
            Habits {selected.h.filter((log) => log.status === 'completed').length}/{selected.h.length} recorded
            {'  ·  '}Prayers {selected.p.filter((log) => log.status === 'prayed').length}/{selected.p.length}
          </Text>
          <Text style={[styles.detailText, { color: colors.textSecondary }]}>
            Tasks {selected.due.filter((task) => task.isCompleted).length}/{selected.due.length} complete
            {'  ·  '}Journal {selected.journal ? (selected.journal.title || selected.journal.accomplished || 'entry saved') : 'none'}
          </Text>
          <Text style={[styles.detailText, { color: colors.textSecondary }]}>
            Spending: USD {formatMoney(selected.t.filter((txn) => txn.currency === 'USD' && txn.type === 'expense').reduce((sum, txn) => sum + txn.amountMinor, 0), 'USD')}
            {'  ·  '}Sl.Sh {formatMoney(selected.t.filter((txn) => txn.currency === 'SLSH' && txn.type === 'expense').reduce((sum, txn) => sum + txn.amountMinor, 0), 'SLSH')}
          </Text>
        </View>
      </Card>

      <SectionHeader title="Offline suggestions" />
      <Card style={styles.suggestionsCard}>
        {suggestions.map((item) => (
          <Pressable key={item.text} onPress={() => router.push(item.route)} style={styles.suggestionRow}>
            <Ionicons name={item.icon} size={18} color={colors.accent} />
            <Text style={[styles.suggestionText, { color: colors.textSecondary }]}>{item.text}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        ))}
        {suggestions.length === 0 && (
          <Text style={[styles.detailText, { color: colors.textMuted }]}>No suggestions right now.</Text>
        )}
      </Card>

      <SectionHeader title="Focus timer" />
      <Card style={styles.focusCard}>
        <View style={styles.durationRow}>
          {[25, 45, 60].map((minutes) => (
            <Pressable key={minutes} onPress={() => chooseDuration(minutes)} style={[
              styles.durationButton,
              { borderColor: duration === minutes ? colors.accent : colors.border, backgroundColor: duration === minutes ? colors.accentSoft : colors.surfaceAlt },
            ]}>
              <Text style={[styles.durationText, { color: duration === minutes ? colors.accent : colors.textSecondary }]}>{minutes} min</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[styles.timer, { color: colors.text }]}><MinuteLabel seconds={remaining} /></Text>
        <Text style={[styles.timerHint, { color: colors.textMuted }]}>Choose an optional completion below.</Text>
        {habits.length > 0 && (
          <View style={styles.linkRow}>
            <Text style={[styles.linkLabel, { color: colors.textMuted }]}>Habit</Text>
            {habits.slice(0, 3).map((habit) => (
              <Pressable key={habit.id} onPress={() => setLinkedHabit(linkedHabit === habit.id ? null : habit.id)} style={[
                styles.linkChip,
                { borderColor: linkedHabit === habit.id ? colors.accent : colors.border },
              ]}>
                <Text numberOfLines={1} style={[styles.linkChipText, { color: linkedHabit === habit.id ? colors.accent : colors.textSecondary }]}>{habit.title}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {tasks.filter((task) => !task.isCompleted).length > 0 && (
          <View style={styles.linkRow}>
            <Text style={[styles.linkLabel, { color: colors.textMuted }]}>Task</Text>
            {tasks.filter((task) => !task.isCompleted).slice(0, 3).map((task) => (
              <Pressable key={task.id} onPress={() => setLinkedTask(linkedTask === task.id ? null : task.id)} style={[
                styles.linkChip,
                { borderColor: linkedTask === task.id ? colors.accent : colors.border },
              ]}>
                <Text numberOfLines={1} style={[styles.linkChipText, { color: linkedTask === task.id ? colors.accent : colors.textSecondary }]}>{task.title}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <Pressable onPress={() => {
          if (running) setRunning(false);
          else {
            if (remaining <= 0) {
              remainingRef.current = duration * 60;
              setRemaining(duration * 60);
            }
            setRunning(true);
          }
        }} style={[styles.timerButton, { backgroundColor: colors.accent }]}>
          <Ionicons name={running ? 'pause' : 'play'} size={18} color={colors.accentText} />
          <Text style={[styles.timerButtonText, { color: colors.accentText }]}>{running ? 'Pause' : remaining === duration * 60 ? 'Start focus' : 'Resume'}</Text>
        </Pressable>
        <Pressable onPress={() => { setRunning(false); remainingRef.current = duration * 60; setRemaining(duration * 60); }} style={styles.resetButton}>
          <Text style={[styles.resetText, { color: colors.textMuted }]}>Reset</Text>
        </Pressable>
      </Card>

      <ModalSheet visible={quickAddOpen} title={quickAction ? 'Quick add' : 'Quick add'} onClose={() => { resetQuickAction(); onCloseQuickAdd(); }}>
        <Text style={[styles.quickHint, { color: colors.textMuted }]}>Choose what you want to record.</Text>
        {!quickAction && [
          { icon: 'card-outline' as const, title: 'Expense', detail: 'Open Money to record an expense', route: '/finance' as const },
          { icon: 'checkbox-outline' as const, title: 'Task', detail: 'Add a task', route: '/tasks' as const },
          { icon: 'book-outline' as const, title: 'Quran pages', detail: 'Log a reading session', route: '/islamic' as const },
          { icon: 'journal-outline' as const, title: 'Today’s journal', detail: 'Open today’s reflection', route: `/journal/${today}` as const },
        ].map((item) => (
          <Pressable key={item.title} onPress={() => {
            if (item.title === 'Expense') setQuickAction('expense');
            else if (item.title === 'Task') setQuickAction('task');
            else if (item.title === 'Quran pages') setQuickAction('quran');
            else { onCloseQuickAdd(); router.push(item.route); }
          }} style={[styles.quickAction, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name={item.icon} size={20} color={colors.accent} />
            <View style={styles.quickActionText}>
              <Text style={[styles.quickActionTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.quickActionDetail, { color: colors.textMuted }]}>{item.detail}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        ))}
        {quickAction === 'expense' && (
          <>
            <View style={styles.currencyPicker}>
              {(['USD', 'SLSH'] as const).map((currency) => (
                <Pressable key={currency} onPress={() => setQuickCurrency(currency)} style={[
                  styles.currencyChoice,
                  { borderColor: quickCurrency === currency ? colors.accent : colors.border, backgroundColor: quickCurrency === currency ? colors.accentSoft : colors.surfaceAlt },
                ]}>
                  <Text style={[styles.durationText, { color: quickCurrency === currency ? colors.accent : colors.textSecondary }]}>{currency === 'USD' ? 'USD ($)' : 'Sl.Sh'}</Text>
                </Pressable>
              ))}
            </View>
            <Input label={quickCurrency === 'USD' ? 'Amount (USD)' : 'Amount (Sl.Sh)'} value={quickAmount} onChangeText={setQuickAmount} keyboardType="decimal-pad" placeholder="0" />
            <Input label="What was it for?" value={quickTitle} onChangeText={setQuickTitle} placeholder="Expense title" />
            <Button label="Save expense" onPress={() => void saveQuickAction()} fullWidth />
          </>
        )}
        {quickAction === 'task' && (
          <>
            <Input label="Task" value={quickTitle} onChangeText={setQuickTitle} placeholder="What do you need to do?" />
            <Text style={[styles.quickHint, { color: colors.textMuted }]}>Saved with today as the due date and medium priority.</Text>
            <Button label="Add task" onPress={() => void saveQuickAction()} fullWidth />
          </>
        )}
        {quickAction === 'quran' && (
          <>
            <Input label="Pages read" value={quickPages} onChangeText={setQuickPages} keyboardType="number-pad" placeholder="0" />
            <Button label="Log Quran pages" onPress={() => void saveQuickAction()} fullWidth />
          </>
        )}
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute' },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  monthTitle: { ...typography.h3 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.2857%', textAlign: 'center', ...typography.micro, marginBottom: spacing.xs },
  dayCell: { width: '14.2857%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent', marginBottom: 2 },
  dayNumber: { ...typography.caption, fontSize: 11 },
  dayDetail: { borderTopWidth: 1, marginTop: spacing.sm, paddingTop: spacing.md, gap: 5 },
  detailDate: { ...typography.bodyMedium },
  detailText: { ...typography.caption, lineHeight: 18 },
  suggestionsCard: { gap: 2 },
  suggestionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  suggestionText: { ...typography.body, flex: 1 },
  focusCard: { alignItems: 'center', gap: spacing.sm },
  durationRow: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  durationButton: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderWidth: 1, borderRadius: radius.pill },
  durationText: { ...typography.caption },
  timer: { fontSize: 42, lineHeight: 52, fontWeight: '700', fontVariant: ['tabular-nums'] },
  timerHint: { ...typography.caption },
  linkRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, alignSelf: 'stretch' },
  linkLabel: { ...typography.micro, width: 40 },
  linkChip: { maxWidth: 150, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 5 },
  linkChipText: { ...typography.caption },
  timerButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.pill, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, alignSelf: 'stretch' },
  timerButtonText: { ...typography.bodyMedium },
  resetButton: { padding: 4 },
  resetText: { ...typography.caption },
  quickHint: { ...typography.body },
  currencyPicker: { flexDirection: 'row', gap: spacing.sm },
  currencyChoice: { flex: 1, alignItems: 'center', padding: spacing.sm, borderWidth: 1, borderRadius: radius.md },
  quickAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderWidth: 1, borderRadius: radius.md },
  quickActionText: { flex: 1, gap: 2 },
  quickActionTitle: { ...typography.bodyMedium },
  quickActionDetail: { ...typography.caption },
});

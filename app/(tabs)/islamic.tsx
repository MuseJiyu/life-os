import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ModalSheet } from '@/components/ModalSheet';
import { MiniBarChart, ProgressBar } from '@/components/BarChart';
import { SectionHeader } from '@/components/SectionHeader';
import { DateTimeField } from '@/components/DateTimeField';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { useIslamicStore } from '@/store/islamicStore';
import { useSettingsStore } from '@/store/settingsStore';
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  PrayerLogStatus,
  PrayerName,
  QuranSession,
} from '@/types';
import {
  addDays,
  formatDisplayDate,
  formatShortWeekday,
  getRecentDays,
  isValidDateKey,
  todayKey,
} from '@/utils/dates';
import { validatePositiveInt } from '@/utils/validation';

export default function IslamicScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const settings = useSettingsStore((s) => s.settings);
  const setQuranDailyGoal = useSettingsStore((s) => s.setQuranDailyGoal);
  const setQuranKhatmahPages = useSettingsStore((s) => s.setQuranKhatmahPages);

  const prayerLogs = useIslamicStore((s) => s.prayerLogs);
  const quranSessions = useIslamicStore((s) => s.quranSessions);
  const weeklyQuran = useIslamicStore((s) => s.weeklyQuranSessions);
  const setPrayer = useIslamicStore((s) => s.setPrayer);
  const addQuranSession = useIslamicStore((s) => s.addQuranSession);
  const editQuranSession = useIslamicStore((s) => s.editQuranSession);
  const removeQuranSession = useIslamicStore((s) => s.removeQuranSession);
  const refresh = useIslamicStore((s) => s.refresh);

  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [refreshing, setRefreshing] = useState(false);

  // Quran session modal
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<QuranSession | null>(null);
  const [pagesInput, setPagesInput] = useState('');
  const [referenceInput, setReferenceInput] = useState('');
  const [durationInput, setDurationInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [dateInput, setDateInput] = useState(todayKey());
  const [formError, setFormError] = useState<string | null>(null);

  // Goal modal
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(String(settings.quranDailyGoalPages));
  const [goalError, setGoalError] = useState<string | null>(null);
  const [khatmahModalOpen, setKhatmahModalOpen] = useState(false);
  const [khatmahInput, setKhatmahInput] = useState(String(settings.quranKhatmahPages));
  const [khatmahError, setKhatmahError] = useState<string | null>(null);

  const today = todayKey();

  const prayersForDate = useMemo(() => {
    const map = new Map<PrayerName, PrayerLogStatus>();
    for (const p of prayerLogs) {
      if (p.date === selectedDate) map.set(p.prayerName, p.status);
    }
    return map;
  }, [prayerLogs, selectedDate]);

  const weeklyPrayerStats = useMemo(() => {
    const weekDays = new Set(getRecentDays(7, today));
    let prayed = 0;
    let missed = 0;
    for (const p of prayerLogs) {
      if (!weekDays.has(p.date)) continue;
      if (p.status === 'prayed') prayed++;
      else missed++;
    }
    const recorded = prayed + missed;
    const unrecorded = Math.max(0, 35 - recorded);
    return { prayed, missed, recorded, unrecorded };
  }, [prayerLogs, today]);

  const todayQuranPages = useMemo(
    () =>
      weeklyQuran
        .filter((s) => s.date === selectedDate)
        .reduce((sum, s) => sum + s.pagesRead, 0),
    [weeklyQuran, selectedDate]
  );

  const weeklyQuranChart = useMemo(() => {
    const days = getRecentDays(7, today);
    const sums = new Map<string, number>();
    for (const s of weeklyQuran) {
      sums.set(s.date, (sums.get(s.date) ?? 0) + s.pagesRead);
    }
    return days.map((d) => ({
      label: formatShortWeekday(d),
      value: sums.get(d) ?? 0,
      color: (sums.get(d) ?? 0) >= settings.quranDailyGoalPages ? colors.success : colors.accent,
    }));
  }, [weeklyQuran, today, settings.quranDailyGoalPages, colors.success, colors.accent]);

  const weeklyQuranTotal = useMemo(
    () => weeklyQuran.reduce((sum, s) => sum + s.pagesRead, 0),
    [weeklyQuran]
  );

  const handlePrayerTap = async (name: PrayerName, status: PrayerLogStatus) => {
    const current = prayersForDate.get(name);
    await setPrayer(selectedDate, name, current === status ? null : status);
  };

  const openNewSession = () => {
    setEditingSession(null);
    setPagesInput('');
    setReferenceInput('');
    setDurationInput('');
    setNotesInput('');
    setDateInput(selectedDate);
    setFormError(null);
    setSessionModalOpen(true);
  };

  const openEditSession = (session: QuranSession) => {
    setEditingSession(session);
    setPagesInput(String(session.pagesRead));
    setReferenceInput(session.reference);
    setDurationInput(session.durationMinutes ? String(session.durationMinutes) : '');
    setNotesInput(session.notes);
    setDateInput(session.date);
    setFormError(null);
    setSessionModalOpen(true);
  };

  const handleSaveSession = async () => {
    const pages = validatePositiveInt(pagesInput, 'Pages read', 604);
    if (typeof pages !== 'number') {
      setFormError(pages.error);
      return;
    }
    if (!isValidDateKey(dateInput.trim())) {
      setFormError('Date must be in YYYY-MM-DD format.');
      return;
    }
    let duration: number | null = null;
    if (durationInput.trim()) {
      const parsedDur = validatePositiveInt(durationInput, 'Minutes', 1440);
      if (typeof parsedDur !== 'number') {
        setFormError(parsedDur.error);
        return;
      }
      duration = parsedDur;
    }

    const payload = {
      date: dateInput.trim(),
      pagesRead: pages,
      reference: referenceInput,
      durationMinutes: duration,
      notes: notesInput,
    };

    if (editingSession) {
      await editQuranSession(editingSession.id, payload);
    } else {
      await addQuranSession(payload);
    }
    setSessionModalOpen(false);
  };

  const confirmDeleteSession = (session: QuranSession) => {
    Alert.alert('Delete session?', `Remove ${session.pagesRead} pages on ${session.date}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void removeQuranSession(session.id) },
    ]);
  };

  const handleSaveGoal = async () => {
    const parsed = validatePositiveInt(goalInput, 'Daily page goal', 604);
    if (typeof parsed !== 'number') {
      setGoalError(parsed.error);
      return;
    }
    await setQuranDailyGoal(parsed);
    setGoalModalOpen(false);
  };

  const handleSaveKhatmah = async () => {
    const pages = Number(khatmahInput.trim());
    if (!Number.isInteger(pages) || pages < 0 || pages > 604) {
      setKhatmahError('Enter a whole page count from 0 to 604.');
      return;
    }
    await setQuranKhatmahPages(pages);
    setKhatmahModalOpen(false);
    setKhatmahError(null);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen mood="islamic" onRefresh={() => void handleRefresh()} refreshing={refreshing}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Islamic Companion</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Simple, calm daily tracking
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/settings')}
          style={[
            styles.reminderBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="notifications-outline" size={18} color={colors.accent} />
        </Pressable>
      </View>

      {/* Date switcher */}
      <View
        style={[
          styles.dateSwitcher,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Pressable onPress={() => setSelectedDate((d) => addDays(d, -1))} hitSlop={10}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => setSelectedDate(today)}>
          <Text style={[styles.dateLabel, { color: colors.text }]}>
            {selectedDate === today ? `Today · ${formatDisplayDate(selectedDate)}` : formatDisplayDate(selectedDate)}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSelectedDate((d) => (d < today ? addDays(d, 1) : d))}
          hitSlop={10}
          disabled={selectedDate >= today}
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={selectedDate >= today ? colors.textMuted : colors.text}
          />
        </Pressable>
      </View>

      {/* Daily Prayers Checklist */}
      <SectionHeader title="Five Daily Prayers" />
      <Card padded={false}>
        {PRAYER_ORDER.map((prayer, idx) => {
          const status = prayersForDate.get(prayer) ?? null;
          return (
            <View
              key={prayer}
              style={[
                styles.prayerRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
              ]}
            >
              <View style={styles.prayerInfo}>
                <Text style={[styles.prayerName, { color: colors.text }]}>
                  {PRAYER_LABELS[prayer]}
                </Text>
                <Text style={[styles.prayerTime, { color: colors.textMuted }]}>
                  {status === 'prayed'
                    ? 'Recorded'
                    : status === 'missed'
                    ? 'Missed'
                    : settings.notifications.prayerTimes[prayer]}
                </Text>
              </View>
              <View accessibilityRole="radiogroup" accessibilityLabel={`${PRAYER_LABELS[prayer]} prayer status`} style={styles.prayerActions}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityLabel={`Mark ${PRAYER_LABELS[prayer]} prayed`}
                  accessibilityState={{ checked: status === 'prayed' }}
                  onPress={() => void handlePrayerTap(prayer, 'prayed')}
                  style={[
                    styles.pillBtn,
                    {
                      backgroundColor:
                        status === 'prayed' ? colors.successSoft : colors.surfaceAlt,
                      borderColor: status === 'prayed' ? colors.success : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="checkmark"
                    size={15}
                    color={status === 'prayed' ? colors.success : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.pillText,
                      { color: status === 'prayed' ? colors.success : colors.textSecondary },
                    ]}
                  >
                    Prayed
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityLabel={`Mark ${PRAYER_LABELS[prayer]} missed`}
                  accessibilityState={{ checked: status === 'missed' }}
                  onPress={() => void handlePrayerTap(prayer, 'missed')}
                  style={[
                    styles.pillBtn,
                    {
                      backgroundColor:
                        status === 'missed' ? colors.neutralSoft : colors.surfaceAlt,
                      borderColor: status === 'missed' ? colors.neutral : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: status === 'missed' ? colors.text : colors.textMuted },
                    ]}
                  >
                    Missed
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </Card>

      <Card variant="alt" style={styles.weekSummaryCard}>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryTitle, { color: colors.text }]}>Last 7 Days</Text>
          <Badge label={`${weeklyPrayerStats.prayed} prayed`} tone="success" />
        </View>
        <Text style={[styles.summarySub, { color: colors.textMuted }]}>
          {weeklyPrayerStats.recorded} recorded · {weeklyPrayerStats.missed} missed ·{' '}
          {weeklyPrayerStats.unrecorded} unrecorded
        </Text>
      </Card>

      {/* Quran Reading Tracker */}
      <SectionHeader
        title="Quran Reading"
        actionLabel="Edit Goal"
        onAction={() => {
          setGoalInput(String(settings.quranDailyGoalPages));
          setGoalError(null);
          setGoalModalOpen(true);
        }}
      />
      <Card style={styles.quranCard}>
        <View style={styles.quranTop}>
          <View>
            <Text style={[styles.quranVal, { color: colors.text }]}>
              {todayQuranPages} / {settings.quranDailyGoalPages} pages
            </Text>
            <Text style={[styles.quranSub, { color: colors.textMuted }]}>
              {weeklyQuranTotal} pages in the last 7 days
            </Text>
          </View>
          <Button label="Log Reading" icon="add" size="sm" onPress={openNewSession} />
        </View>
        <ProgressBar
          progress={todayQuranPages / Math.max(1, settings.quranDailyGoalPages)}
          color={todayQuranPages >= settings.quranDailyGoalPages ? colors.success : colors.accent}
        />
        <View style={[styles.khatmahRow, { borderTopColor: colors.border }]}>
          <View style={styles.sessionInfo}>
            <Text style={[styles.sessionTitle, { color: colors.text }]}>Overall Khatmah</Text>
            <Text style={[styles.sessionMeta, { color: colors.textMuted }]}>
              {settings.quranKhatmahPages} / 604 pages · ≈ {((settings.quranKhatmahPages / 604) * 30).toFixed(1)} Juz equivalent
            </Text>
          </View>
          <Button
            label="Update"
            size="sm"
            variant="secondary"
            onPress={() => {
              setKhatmahInput(String(settings.quranKhatmahPages));
              setKhatmahError(null);
              setKhatmahModalOpen(true);
            }}
          />
        </View>
        <ProgressBar progress={settings.quranKhatmahPages / 604} color={colors.success} height={8} />
        <MiniBarChart
          data={weeklyQuranChart}
          height={96}
          emptyLabel="No Quran sessions logged this week"
        />
      </Card>

      <SectionHeader title="Recent Sessions" />
      {quranSessions.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="No reading sessions yet"
          description="Log your daily pages, Surah, or Juz reference to track consistency calmly."
          actionLabel="Log Session"
          onAction={openNewSession}
        />
      ) : (
        quranSessions.slice(0, 12).map((session) => (
          <Card key={session.id} style={styles.sessionCard}>
            <View style={styles.sessionTop}>
              <View style={styles.sessionInfo}>
                <Text style={[styles.sessionTitle, { color: colors.text }]}>
                  {session.pagesRead} {session.pagesRead === 1 ? 'page' : 'pages'}
                  {session.reference ? ` · ${session.reference}` : ''}
                </Text>
                <Text style={[styles.sessionMeta, { color: colors.textMuted }]}>
                  {formatDisplayDate(session.date)}
                  {session.durationMinutes ? ` · ${session.durationMinutes} min` : ''}
                </Text>
              </View>
              <View style={styles.sessionActions}>
                <Pressable onPress={() => openEditSession(session)} hitSlop={8}>
                  <Ionicons name="create-outline" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable onPress={() => confirmDeleteSession(session)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            </View>
            {session.notes ? (
              <Text style={[styles.sessionNotes, { color: colors.textSecondary }]}>
                {session.notes}
              </Text>
            ) : null}
          </Card>
        ))
      )}

      {/* Session Modal */}
      <ModalSheet
        visible={sessionModalOpen}
        title={editingSession ? 'Edit Quran Session' : 'Log Quran Session'}
        onClose={() => setSessionModalOpen(false)}
      >
        <Input
          label="Pages read"
          keyboardType="number-pad"
          placeholder="e.g., 4"
          value={pagesInput}
          onChangeText={(t) => {
            setPagesInput(t);
            setFormError(null);
          }}
        />
        <Input
          label="Surah / Juz reference (optional)"
          placeholder="e.g., Surah Al-Baqarah (p. 20-23)"
          value={referenceInput}
          onChangeText={setReferenceInput}
        />
        <DateTimeField label="Quran session date" mode="date" value={dateInput} onChange={(d) => { setDateInput(d); setFormError(null); }} />
        <Input
          label="Duration in minutes (optional)"
          keyboardType="number-pad"
          placeholder="e.g., 20"
          value={durationInput}
          onChangeText={(t) => {
            setDurationInput(t);
            setFormError(null);
          }}
        />
        <Input
          label="Notes / reflection (optional)"
          placeholder="Optional note about this session"
          value={notesInput}
          onChangeText={setNotesInput}
          multiline
        />
        {formError ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{formError}</Text>
        ) : null}
        <Button
          label={editingSession ? 'Save Changes' : 'Save Session'}
          onPress={() => void handleSaveSession()}
          fullWidth
          size="lg"
        />
      </ModalSheet>

      {/* Goal Modal */}
      <ModalSheet
        visible={goalModalOpen}
        title="Daily Quran Goal"
        onClose={() => setGoalModalOpen(false)}
      >
        <Input
          label="Target pages per day"
          keyboardType="number-pad"
          value={goalInput}
          onChangeText={(t) => {
            setGoalInput(t);
            setGoalError(null);
          }}
          error={goalError}
        />
        <Button label="Save Goal" onPress={() => void handleSaveGoal()} fullWidth size="lg" />
      </ModalSheet>
      <ModalSheet
        visible={khatmahModalOpen}
        title="Overall Khatmah Progress"
        onClose={() => setKhatmahModalOpen(false)}
      >
        <Text style={[styles.quranSub, { color: colors.textMuted }]}>
          Track progress through a standard 604-page Mushaf. This total is separate from your daily goal.
        </Text>
        <Input
          label="Total pages read (0–604)"
          keyboardType="number-pad"
          value={khatmahInput}
          onChangeText={(value) => { setKhatmahInput(value); setKhatmahError(null); }}
          error={khatmahError}
        />
        <Button label="Save Progress" onPress={() => void handleSaveKhatmah()} fullWidth size="lg" />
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
  reminderBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  dateLabel: {
    ...typography.bodyMedium,
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  prayerInfo: {
    gap: 2,
  },
  prayerName: {
    ...typography.h3,
  },
  prayerTime: {
    fontSize: 12,
  },
  prayerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pillBtn: {
    minHeight: 44,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  weekSummaryCard: {
    gap: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    ...typography.bodyMedium,
  },
  summarySub: {
    ...typography.caption,
  },
  quranCard: {
    gap: spacing.md,
  },
  khatmahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  quranTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quranVal: {
    ...typography.h2,
  },
  quranSub: {
    ...typography.caption,
  },
  sessionCard: {
    gap: 6,
  },
  sessionTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sessionInfo: {
    flex: 1,
    gap: 2,
  },
  sessionTitle: {
    ...typography.bodyMedium,
  },
  sessionMeta: {
    ...typography.caption,
  },
  sessionActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  sessionNotes: {
    ...typography.caption,
  },
  errorText: {
    ...typography.caption,
  },
});

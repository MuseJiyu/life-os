import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/Card';
import { SectionHeader } from '@/components/SectionHeader';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, typography } from '@/theme/tokens';
import { ensureNotificationPermissions } from '@/services/notifications';
import { FocusSessionState, loadFocusSession, saveFocusSession } from '@/database/repositories/settingsRepo';

const FOCUS_CHANNEL_ID = 'life-os-focus';

function formatClock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function endClock(endAtMs: number) {
  return new Date(endAtMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function FocusTimer() {
  const { colors } = useTheme();
  const [duration, setDuration] = useState(25);
  const [session, setSession] = useState<FocusSessionState | null>(null);
  const [ready, setReady] = useState(false);
  const [remaining, setRemaining] = useState(25 * 60);
  const running = session?.endAtMs !== null && session?.endAtMs !== undefined;

  useEffect(() => {
    let mounted = true;
    void loadFocusSession().then((saved) => {
      if (!mounted) return;
      if (saved) {
        if (saved.endAtMs && saved.endAtMs <= Date.now()) {
          void saveFocusSession(null);
          setDuration(saved.durationMinutes);
          setRemaining(0);
        } else {
          setSession(saved);
          setDuration(saved.durationMinutes);
          setRemaining(saved.endAtMs
            ? Math.max(0, Math.ceil((saved.endAtMs - Date.now()) / 1000))
            : saved.remainingSeconds);
        }
      }
      setReady(true);
    }).catch(() => setReady(true));
    return () => { mounted = false; };
  }, []);

  const clearNotifications = async (value: FocusSessionState | null) => {
    if (Platform.OS === 'web' || !value) return;
    for (const id of [value.ongoingNotificationId, value.completionNotificationId]) {
      if (!id) continue;
      await Notifications.dismissNotificationAsync(id).catch(() => undefined);
      await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    }
  };

  const finish = async () => {
    await clearNotifications(session);
    setSession(null);
    setRemaining(0);
    await saveFocusSession(null);
    Alert.alert('Focus session complete', 'Nice work. Your focus session is complete.');
  };

  useEffect(() => {
    if (!session?.endAtMs) return;
    const update = () => {
      const seconds = Math.max(0, Math.ceil((session.endAtMs! - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) void finish();
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
    // Finish only when this session reaches its persisted end time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.endAtMs]);

  const selectedDuration = useMemo(() => session?.durationMinutes ?? duration, [duration, session?.durationMinutes]);

  const start = async () => {
    const minutes = session?.durationMinutes ?? duration;
    const endAtMs = Date.now() + (session ? remaining : minutes * 60) * 1000;
    let ongoingNotificationId: string | null = null;
    let completionNotificationId: string | null = null;
    if (Platform.OS !== 'web') {
      const granted = await ensureNotificationPermissions();
      if (granted) {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync(FOCUS_CHANNEL_ID, {
            name: 'Focus sessions',
            importance: AndroidImportance.DEFAULT,
            vibrationPattern: [0, 180, 100, 180],
            lightColor: '#00BFFF',
          });
        }
        ongoingNotificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'LIFE OS · Focus session',
            body: `${minutes} minute session · ends at ${endClock(endAtMs)}`,
            sticky: Platform.OS === 'android',
            autoDismiss: false,
            sound: false,
            ...(Platform.OS === 'android' ? { channelId: FOCUS_CHANNEL_ID } : {}),
          },
          trigger: null,
        });
        completionNotificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Focus session complete',
            body: 'Your focus time is up. Take a short break or start another session.',
            sound: true,
            ...(Platform.OS === 'android' ? { channelId: FOCUS_CHANNEL_ID } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(endAtMs),
            ...(Platform.OS === 'android' ? { channelId: FOCUS_CHANNEL_ID } : {}),
          },
        });
      }
    }
    const next: FocusSessionState = {
      durationMinutes: minutes,
      endAtMs,
      remainingSeconds: Math.ceil((endAtMs - Date.now()) / 1000),
      ongoingNotificationId,
      completionNotificationId,
    };
    setSession(next);
    setRemaining(next.remainingSeconds);
    await saveFocusSession(next);
  };

  const pause = async () => {
    if (!session) return;
    const paused: FocusSessionState = {
      ...session,
      endAtMs: null,
      remainingSeconds: remaining,
      ongoingNotificationId: null,
      completionNotificationId: null,
    };
    await clearNotifications(session);
    setSession(paused);
    await saveFocusSession(paused);
  };

  const reset = async () => {
    await clearNotifications(session);
    setSession(null);
    setRemaining(duration * 60);
    await saveFocusSession(null);
  };

  const chooseDuration = (minutes: number) => {
    if (running) return;
    setDuration(minutes);
    setRemaining(minutes * 60);
    setSession(null);
    void saveFocusSession(null);
  };

  return (
    <View>
      <SectionHeader title="Focus time" />
      <Text style={[styles.sectionHint, { color: colors.textMuted }]}>A quiet space for study and deep work.</Text>
      <Card style={styles.card}>
        <View style={styles.durationRow}>
          {[25, 45, 60].map((minutes) => (
            <Pressable key={minutes} accessibilityRole="radio" accessibilityLabel={`${minutes} minute focus`} accessibilityState={{ checked: selectedDuration === minutes }} onPress={() => chooseDuration(minutes)} style={[
              styles.durationButton,
              { borderColor: selectedDuration === minutes ? colors.accent : colors.border, backgroundColor: selectedDuration === minutes ? colors.accentSoft : colors.surfaceAlt },
            ]}>
              <Text style={[styles.durationText, { color: selectedDuration === minutes ? colors.accent : colors.textSecondary }]}>{minutes} min</Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.timerCircle, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Text style={[styles.timer, { color: colors.text }]}>{formatClock(remaining)}</Text>
          <Text style={[styles.status, { color: running ? colors.success : colors.textMuted }]}>
            {running ? `FOCUSING · ENDS ${endClock(session!.endAtMs!)}` : session ? 'PAUSED' : 'READY WHEN YOU ARE'}
          </Text>
        </View>
        {!ready ? <Text style={[styles.hint, { color: colors.textMuted }]}>Restoring your timer…</Text> : null}
        <Text style={[styles.hint, { color: colors.textMuted }]}>Your session is saved on this device. Android keeps its end time in the notification shade.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={running ? 'Pause focus session' : session ? 'Resume focus session' : `Start ${selectedDuration} minute focus session`} accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={() => running ? void pause() : void start()} style={[styles.startButton, { backgroundColor: colors.accent, opacity: ready ? 1 : 0.6 }]}>
          <Ionicons name={running ? 'pause' : 'play'} size={18} color={colors.accentText} />
          <Text style={[styles.startText, { color: colors.accentText }]}>{running ? 'Pause session' : session ? 'Resume focusing' : 'Start focusing'}</Text>
        </Pressable>
        {session || remaining !== selectedDuration * 60 ? (
          <Pressable onPress={() => void reset()} style={styles.resetButton}>
            <Text style={[styles.resetText, { color: colors.textMuted }]}>End session and reset</Text>
          </Pressable>
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  sectionHint: { ...typography.caption, marginTop: -spacing.sm, marginBottom: spacing.sm },
  durationRow: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  durationButton: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderWidth: 1, borderRadius: radius.pill },
  durationText: { ...typography.caption },
  timerCircle: { width: 204, height: 204, borderWidth: 1, borderRadius: 102, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  timer: { fontSize: 42, lineHeight: 52, fontWeight: '700', fontVariant: ['tabular-nums'] },
  status: { ...typography.micro, fontWeight: '700', letterSpacing: 0.7, textAlign: 'center', paddingHorizontal: spacing.sm },
  hint: { ...typography.caption, textAlign: 'center', lineHeight: 19 },
  startButton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radius.pill, paddingHorizontal: spacing.xl, alignSelf: 'stretch' },
  startText: { ...typography.bodyMedium },
  resetButton: { padding: spacing.xs },
  resetText: { ...typography.caption },
});

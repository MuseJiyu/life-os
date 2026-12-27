import React, { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { GettingStartedGuide } from '@/components/GettingStartedGuide';
import { Input } from '@/components/Input';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SectionHeader, SubScreenHeader } from '@/components/SectionHeader';
import { DateTimeField } from '@/components/DateTimeField';
import { useTheme } from '@/theme/ThemeContext';
import { spacing, typography } from '@/theme/tokens';
import { useSettingsStore } from '@/store/settingsStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useFinanceStore } from '@/store/financeStore';
import { useIslamicStore } from '@/store/islamicStore';
import { useTasksStore } from '@/store/tasksStore';
import { useDecisionsStore } from '@/store/decisionsStore';
import { useJournalStore } from '@/store/journalStore';
import { CURRENT_SCHEMA_VERSION } from '@/database/schema';
import {
  clearAllUserData,
  exportJsonBackup,
  pickAndValidateBackup,
  restoreBackupPayload,
} from '@/services/backup';
import { exportJournalMarkdown, exportTransactionsCsv } from '@/services/exportCsv';
import { sendTestReminder, syncLocalReminders } from '@/services/notifications';
import { PRAYER_LABELS, PRAYER_ORDER, PrayerName } from '@/types';
import { isValidTimeHHMM } from '@/utils/dates';
import { validateExchangeRate } from '@/utils/validation';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const settings = useSettingsStore((s) => s.settings);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setDefaultCurrency = useSettingsStore((s) => s.setDefaultCurrency);
  const setExchangeRate = useSettingsStore((s) => s.setExchangeRate);
  const setNotifications = useSettingsStore((s) => s.setNotifications);
  const setAppLockEnabled = useSettingsStore((s) => s.setAppLockEnabled);

  const [rateInput, setRateInput] = useState(String(settings.exchangeRateSlshPerUsd));
  const [rateError, setRateError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [gettingStartedOpen, setGettingStartedOpen] = useState(false);

  const [quranTime, setQuranTime] = useState(settings.notifications.quranReminderTime);
  const [habitsTime, setHabitsTime] = useState(settings.notifications.habitsReminderTime);
  const [reflectionTime, setReflectionTime] = useState(
    settings.notifications.reflectionReminderTime
  );
  const [prayerTimes, setPrayerTimes] = useState<Record<PrayerName, string>>(
    settings.notifications.prayerTimes
  );

  const refreshAllStores = async () => {
    await Promise.all([
      useSettingsStore.getState().hydrate(),
      useHabitsStore.getState().refresh(),
      useFinanceStore.getState().refresh(),
      useIslamicStore.getState().refresh(),
      useTasksStore.getState().refresh(),
      useDecisionsStore.getState().refresh(),
      useJournalStore.getState().refresh(),
    ]);
  };

  const handleSaveRate = async () => {
    const validated = validateExchangeRate(rateInput);
    if (typeof validated !== 'number') {
      setRateError(validated.error);
      return;
    }
    await setExchangeRate(validated);
    setRateError(null);
    Alert.alert('Saved', `Exchange rate set to 1 USD = ${validated.toLocaleString()} Sl.Sh.`);
  };

  const handleSyncReminders = async (next = settings.notifications) => {
    setBusy('notifications');
    try {
      await setNotifications(next);
      const res = await syncLocalReminders(next);
      if (!res.granted) {
        Alert.alert(
          'Permission needed',
          'Allow notifications in Android settings to receive local offline reminders.'
        );
      } else {
        Alert.alert(
          'Reminders updated',
          res.scheduledCount === 0
            ? 'All local reminders are turned off.'
            : `${res.scheduledCount} daily local reminder(s) scheduled offline.`
        );
      }
    } catch (err) {
      Alert.alert('Notification error', err instanceof Error ? err.message : 'Failed to schedule.');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveTimesAndSync = async () => {
    if (!isValidTimeHHMM(quranTime) || !isValidTimeHHMM(habitsTime) || !isValidTimeHHMM(reflectionTime)) {
      Alert.alert('Invalid time', 'Use 24-hour HH:mm format (e.g., 06:30 or 21:30).');
      return;
    }
    for (const p of PRAYER_ORDER) {
      if (!isValidTimeHHMM(prayerTimes[p])) {
        Alert.alert('Invalid prayer time', `${PRAYER_LABELS[p]} must use HH:mm format.`);
        return;
      }
    }
    await handleSyncReminders({
      ...settings.notifications,
      quranReminderTime: quranTime,
      habitsReminderTime: habitsTime,
      reflectionReminderTime: reflectionTime,
      prayerTimes,
    });
  };

  const handleAppLockChange = async (enabled: boolean) => {
    if (!enabled) {
      await setAppLockEnabled(false);
      return;
    }
    try {
      const [hardware, enrolled] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
      ]);
      if (!hardware || !enrolled) {
        Alert.alert('Biometrics unavailable', 'Set up a fingerprint or device biometric in Android settings before enabling the app lock.');
        return;
      }
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Confirm your identity to enable LIFE OS lock',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      if (result.success) await setAppLockEnabled(true);
    } catch (err) {
      Alert.alert('Biometric setup failed', err instanceof Error ? err.message : 'Could not verify biometrics.');
    }
  };

  const handleExportBackup = async () => {
    setBusy('backup');
    try {
      const res = await exportJsonBackup();
      if (!res.shared) {
        Alert.alert('Backup created', `Saved locally to:\n${res.fileUri}`);
      }
    } catch (err) {
      Alert.alert('Backup failed', err instanceof Error ? err.message : 'Could not export backup.');
    } finally {
      setBusy(null);
    }
  };

  const handleRestoreBackup = async () => {
    setBusy('restore');
    try {
      const picked = await pickAndValidateBackup();
      if (picked.cancelled) return;

      Alert.alert(
        'Restore backup?',
        `Backup version ${picked.payload.schemaVersion}, exported ${picked.payload.exportedAt.slice(0, 10)} · ${picked.totalRecords} total records\n${picked.counts.habits} habits · ${picked.counts.transactions} transactions · ${picked.counts.savingsGoals} savings goals · ${picked.counts.tasks} tasks · ${picked.counts.journalEntries} journal entries\n\nRestore replaces your records and preferences. This phone’s biometric lock and active focus session stay unchanged.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              try {
                await restoreBackupPayload(picked.payload);
                await refreshAllStores();
                let reminderSyncFailed = false;
                try {
                  const reminderResult = await syncLocalReminders(useSettingsStore.getState().settings.notifications);
                  reminderSyncFailed = !reminderResult.granted;
                } catch {
                  reminderSyncFailed = true;
                }
                if (reminderSyncFailed) {
                  Alert.alert('Restored', 'Your data was restored, but local reminders could not be updated. Check notification permission and reminder settings.');
                  return;
                }
                Alert.alert('Restored', 'Your backup has been restored successfully.');
              } catch (e) {
                Alert.alert('Restore failed', e instanceof Error ? e.message : 'Database error.');
              }
            },
          },
        ]
      );
    } catch (err) {
      Alert.alert('Invalid backup', err instanceof Error ? err.message : 'Could not read file.');
    } finally {
      setBusy(null);
    }
  };

  const handleExportCsv = async () => {
    setBusy('csv');
    try {
      const res = await exportTransactionsCsv();
      if (!res.shared) {
        Alert.alert('CSV ready', `Exported ${res.count} transactions.`);
      }
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Could not export CSV.');
    } finally {
      setBusy(null);
    }
  };

  const handleExportJournal = async () => {
    setBusy('journal');
    try {
      const res = await exportJournalMarkdown();
      if (!res.shared) {
        Alert.alert('Journal exported', `Exported ${res.count} entries.`);
      }
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Could not export journal.');
    } finally {
      setBusy(null);
    }
  };

  const handleClearAllData = () => {
    Alert.alert(
      'Clear ALL data?',
      'This will permanently delete all habits, transactions, savings goals, prayers, Quran sessions, tasks, decisions, and journal entries. Export a backup first if unsure.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final confirmation',
              'Are you completely sure you want to wipe LIFE OS back to an empty database?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Wipe Everything',
                  style: 'destructive',
                  onPress: async () => {
                    await clearAllUserData();
                    await refreshAllStores();
                    setRateInput(String(useSettingsStore.getState().settings.exchangeRateSlshPerUsd));
                    Alert.alert('Cleared', 'All user data has been deleted.');
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  return (
    <Screen keyboardAvoiding mood="default">
      <SubScreenHeader
        title="Settings"
        subtitle="Preferences, safety & offline exports"
        onBack={() => router.back()}
      />

      <SectionHeader title="Getting Started" />
      <Card style={styles.card}>
        <Text style={[styles.switchSub, { color: colors.textSecondary }]}>Reopen the short guide to review the main sections or jump to your first entry.</Text>
        <Button label="Open Getting Started Guide" icon="help-circle-outline" variant="secondary" onPress={() => setGettingStartedOpen(true)} fullWidth />
      </Card>

      <GettingStartedGuide
        visible={gettingStartedOpen}
        onClose={() => setGettingStartedOpen(false)}
      />

      {/* Theme */}
      <SectionHeader title="Appearance" />
      <Card style={styles.card}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Theme Mode</Text>
        <SegmentedControl
          options={[
            { value: 'dark', label: 'Dark (Default)' },
            { value: 'light', label: 'Light' },
          ]}
          value={settings.theme}
          onChange={(t) => void setTheme(t)}
        />
      </Card>

      <SectionHeader title="Privacy & App Lock" />
      <Card style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Biometric app lock</Text>
            <Text style={[styles.switchSub, { color: colors.textMuted }]}>Require your device biometrics when LIFE OS opens or returns from the background.</Text>
          </View>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel="Biometric app lock"
            accessibilityState={{ checked: settings.appLockEnabled }}
            value={settings.appLockEnabled}
            onValueChange={(value) => void handleAppLockChange(value)}
            trackColor={{ false: colors.surfaceAlt, true: colors.accentSoft }}
            thumbColor={settings.appLockEnabled ? colors.accent : colors.textMuted}
          />
        </View>
      </Card>

      {/* Currency */}
      <SectionHeader title="Currency & Exchange Rate" />
      <Card style={styles.card}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Default Currency Tab</Text>
        <SegmentedControl
          options={[
            { value: 'USD', label: 'USD ($)' },
            { value: 'SLSH', label: 'Sl.Sh' },
          ]}
          value={settings.defaultCurrency}
          onChange={(c) => void setDefaultCurrency(c)}
        />
        <Input
          label="Manual Rate: Sl.Sh per 1 USD"
          keyboardType="decimal-pad"
          value={rateInput}
          onChangeText={(t) => {
            setRateInput(t);
            setRateError(null);
          }}
          error={rateError}
          hint="Used only for optional labeled estimates. Balances are never mixed."
        />
        <Button label="Save Exchange Rate" variant="secondary" onPress={() => void handleSaveRate()} />
      </Card>

      {/* Notifications */}
      <SectionHeader title="Local Reminders (Offline)" />
      <Card style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Prayer Reminders</Text>
            <Text style={[styles.switchSub, { color: colors.textMuted }]}>
              Daily local alerts at your configured times
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel="Prayer reminders"
            accessibilityState={{ checked: settings.notifications.prayerRemindersEnabled }}
            value={settings.notifications.prayerRemindersEnabled}
            onValueChange={(v) =>
              void handleSyncReminders({ ...settings.notifications, prayerRemindersEnabled: v })
            }
            trackColor={{ false: colors.surfaceAlt, true: colors.accentSoft }}
            thumbColor={
              settings.notifications.prayerRemindersEnabled ? colors.accent : colors.textMuted
            }
          />
        </View>

        {settings.notifications.prayerRemindersEnabled ? (
          <View style={styles.prayerTimeGrid}>
            {PRAYER_ORDER.map((p) => (
              <View key={p} style={styles.prayerTimeItem}>
                <DateTimeField label={PRAYER_LABELS[p]} mode="time" value={prayerTimes[p]} onChange={(t) => setPrayerTimes((prev) => ({ ...prev, [p]: t }))} />
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Quran Reading Reminder</Text>
            <Text style={[styles.switchSub, { color: colors.textMuted }]}>Daily reminder (HH:mm)</Text>
          </View>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel="Quran reading reminder"
            accessibilityState={{ checked: settings.notifications.quranReminderEnabled }}
            value={settings.notifications.quranReminderEnabled}
            onValueChange={(v) =>
              void handleSyncReminders({ ...settings.notifications, quranReminderEnabled: v })
            }
            trackColor={{ false: colors.surfaceAlt, true: colors.accentSoft }}
            thumbColor={
              settings.notifications.quranReminderEnabled ? colors.accent : colors.textMuted
            }
          />
        </View>
        {settings.notifications.quranReminderEnabled ? (
          <DateTimeField label="Quran reminder time" mode="time" value={quranTime} onChange={setQuranTime} />
        ) : null}

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Habits Check-In</Text>
            <Text style={[styles.switchSub, { color: colors.textMuted }]}>Daily reminder (HH:mm)</Text>
          </View>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel="Habits check-in reminder"
            accessibilityState={{ checked: settings.notifications.habitsReminderEnabled }}
            value={settings.notifications.habitsReminderEnabled}
            onValueChange={(v) =>
              void handleSyncReminders({ ...settings.notifications, habitsReminderEnabled: v })
            }
            trackColor={{ false: colors.surfaceAlt, true: colors.accentSoft }}
            thumbColor={
              settings.notifications.habitsReminderEnabled ? colors.accent : colors.textMuted
            }
          />
        </View>
        {settings.notifications.habitsReminderEnabled ? (
          <DateTimeField label="Habits reminder time" mode="time" value={habitsTime} onChange={setHabitsTime} />
        ) : null}

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={[styles.switchTitle, { color: colors.text }]}>Evening Reflection</Text>
            <Text style={[styles.switchSub, { color: colors.textMuted }]}>Journal prompt reminder</Text>
          </View>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel="Evening reflection reminder"
            accessibilityState={{ checked: settings.notifications.reflectionReminderEnabled }}
            value={settings.notifications.reflectionReminderEnabled}
            onValueChange={(v) =>
              void handleSyncReminders({ ...settings.notifications, reflectionReminderEnabled: v })
            }
            trackColor={{ false: colors.surfaceAlt, true: colors.accentSoft }}
            thumbColor={
              settings.notifications.reflectionReminderEnabled ? colors.accent : colors.textMuted
            }
          />
        </View>
        {settings.notifications.reflectionReminderEnabled ? (
          <DateTimeField label="Reflection reminder time" mode="time" value={reflectionTime} onChange={setReflectionTime} />
        ) : null}

        <View style={styles.btnRow}>
          <Button
            label="Save Times"
            variant="secondary"
            loading={busy === 'notifications'}
            onPress={() => void handleSaveTimesAndSync()}
            style={styles.flex}
          />
          <Button
            label="Send Test"
            variant="ghost"
            onPress={() =>
              void (async () => {
                const ok = await sendTestReminder();
                if (!ok) Alert.alert('Unavailable', 'Grant notification permission first.');
              })()
            }
          />
        </View>
      </Card>

      {/* Backup & Export */}
      <SectionHeader title="Backup, Restore & Export" />
      <Card style={styles.card}>
        <Text style={[styles.switchSub, { color: colors.textSecondary }]}>A JSON backup includes your records and app preferences. It is not encrypted, so save it somewhere you trust. Restoring replaces the app’s current records.</Text>
        <Button
          label="Export Full JSON Backup"
          icon="cloud-download-outline"
          loading={busy === 'backup'}
          onPress={() => void handleExportBackup()}
          fullWidth
        />
        <Button
          label="Restore from JSON Backup"
          icon="refresh-outline"
          variant="secondary"
          loading={busy === 'restore'}
          onPress={() => void handleRestoreBackup()}
          fullWidth
        />
        <Button
          label="Export Transactions to CSV"
          icon="document-text-outline"
          variant="secondary"
          loading={busy === 'csv'}
          onPress={() => void handleExportCsv()}
          fullWidth
        />
        <Button
          label="Export Personal Journal (Markdown)"
          icon="book-outline"
          variant="secondary"
          loading={busy === 'journal'}
          onPress={() => void handleExportJournal()}
          fullWidth
        />
      </Card>

      {/* Danger Zone */}
      <SectionHeader title="Data Safety" />
      <Card style={styles.card}>
        <Text style={[styles.switchSub, { color: colors.textMuted }]}>
          All data stays strictly on this device. Clearing data cannot be undone unless you have a
          JSON backup.
        </Text>
        <Button
          label="Clear All Application Data"
          icon="trash-outline"
          variant="danger"
          onPress={handleClearAllData}
          fullWidth
        />
      </Card>

      {/* About */}
      <SectionHeader title="About" />
      <Card style={styles.card}>
        <Text style={[styles.aboutTitle, { color: colors.accent }]}>LIFE OS v1.0.0</Text>
        <Text style={[styles.switchSub, { color: colors.textSecondary }]}>Developed by Musa Abdi Tahir</Text>
        <Text style={[styles.switchSub, { color: colors.textSecondary }]}>
          100% offline personal life management system built with Expo, React Native, TypeScript,
          and local SQLite (schema v{CURRENT_SCHEMA_VERSION}). Zero accounts, zero tracking, zero
          cloud dependency.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: spacing.md },
  label: { ...typography.caption },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchTitle: { ...typography.bodyMedium },
  switchSub: { ...typography.caption },
  prayerTimeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  prayerTimeItem: {
    width: '30%',
    flexGrow: 1,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  aboutTitle: {
    ...typography.h3,
    letterSpacing: 1,
  },
});

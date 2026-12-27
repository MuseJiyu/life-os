import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { NotificationSettings, PRAYER_LABELS, PRAYER_ORDER } from '@/types';
import { isValidTimeHHMM } from '@/utils/dates';

const ANDROID_CHANNEL_ID = 'life-os-reminders';
const LEGACY_REMINDER_TITLES = new Set([
  ...Object.values(PRAYER_LABELS).map((label) => `${label} Reminder`),
  'Quran Reading',
  'Daily Habits Check-In',
  'Evening Reflection',
]);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'LIFE OS Reminders',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#00BFFF',
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

function parseHourMinute(hhmm: string): { hour: number; minute: number } | null {
  if (!isValidTimeHHMM(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return { hour: h, minute: m };
}

/**
 * Replaces all scheduled local offline notifications to match user settings.
 * Returns the count of scheduled reminders and whether permission was granted.
 */
export async function syncLocalReminders(
  settings: NotificationSettings
): Promise<{ granted: boolean; scheduledCount: number }> {
  if (Platform.OS === 'web') {
    return { granted: false, scheduledCount: 0 };
  }

  const anyEnabled =
    settings.prayerRemindersEnabled ||
    settings.quranReminderEnabled ||
    settings.reflectionReminderEnabled ||
    settings.habitsReminderEnabled;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const content = item.content;
    const isLifeOsReminder = content.data?.lifeOsReminder === true ||
      (typeof content.title === 'string' && LEGACY_REMINDER_TITLES.has(content.title));
    if (isLifeOsReminder) await Notifications.cancelScheduledNotificationAsync(item.identifier);
  }

  if (!anyEnabled) {
    return { granted: true, scheduledCount: 0 };
  }

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return { granted: false, scheduledCount: 0 };
  }

  let scheduledCount = 0;

  const scheduleDaily = async (title: string, body: string, hhmm: string) => {
    const parsed = parseHourMinute(hhmm);
    if (!parsed) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        data: { lifeOsReminder: true },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: parsed.hour,
        minute: parsed.minute,
        channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
      },
    });
    scheduledCount++;
  };

  if (settings.prayerRemindersEnabled) {
    for (const name of PRAYER_ORDER) {
      const label = PRAYER_LABELS[name];
      await scheduleDaily(
        `${label} Reminder`,
        `Time to check in for ${label} prayer.`,
        settings.prayerTimes[name]
      );
    }
  }

  if (settings.quranReminderEnabled) {
    await scheduleDaily(
      'Quran Reading',
      'A quiet moment for your daily Quran reading session.',
      settings.quranReminderTime
    );
  }

  if (settings.habitsReminderEnabled) {
    await scheduleDaily(
      'Daily Habits Check-In',
      'Review today’s habits and keep your consistency steady.',
      settings.habitsReminderTime
    );
  }

  if (settings.reflectionReminderEnabled) {
    await scheduleDaily(
      'Evening Reflection',
      'Take a few minutes to log today’s journal reflection.',
      settings.reflectionReminderTime
    );
  }

  return { granted: true, scheduledCount };
}

export async function sendTestReminder(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'LIFE OS Reminder Test',
      body: 'Offline local notifications are working on this device.',
      sound: true,
    },
    trigger: null,
  });
  return true;
}

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  getItems,
  getItemsByTripId,
  getTripById,
  getTrips,
} from '../store/storage';
import {
  getSettings,
  ReminderOffsetDays,
  ReminderSettings,
} from '../store/settings';
import { Item, Trip } from '../store/types';

export const PACKING_REMINDER_CHANNEL_ID = 'packing-reminders';
const REMINDER_OFFSETS: ReminderOffsetDays[] = [3, 1, 0];

// Debounce timers per tripId and for rescheduleAll
const tripTimers = new Map<string, ReturnType<typeof setTimeout>>();
let allTimer: ReturnType<typeof setTimeout> | null = null;

function buildReminderIdentifier(tripId: string, offsetDays: ReminderOffsetDays): string {
  return `packitfy:${tripId}:d${offsetDays}`;
}

function parseTime(timeStr: string): { hour: number; minute: number } {
  const [hStr, mStr] = timeStr.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);
  return {
    hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 8,
    minute: Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 0,
  };
}

function buildTriggerDate(
  departureDate: string,
  offsetDays: ReminderOffsetDays,
  timeStr: string
): Date | null {
  const parts = departureDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const [year, month, day] = parts;
  const { hour, minute } = parseTime(timeStr);
  const date = new Date(year, month - 1, day - offsetDays, hour, minute, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isDepartureInFutureOrToday(departureDate: string): boolean {
  const parts = departureDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return false;
  }
  const [year, month, day] = parts;
  const endOfDepartureDay = new Date(year, month - 1, day, 23, 59, 59, 999);
  return endOfDepartureDay.getTime() > Date.now();
}

function formatReminderBody(
  offsetDays: ReminderOffsetDays,
  totalItems: number,
  uncheckedCount: number
): string {
  if (totalItems === 0) {
    return offsetDays === 0
      ? 'Hari ini berangkat. Belum ada barang di daftar.'
      : `Berangkat ${offsetDays} hari lagi. Belum ada barang di daftar.`;
  }
  if (offsetDays === 0) {
    return `Hari ini berangkat. ${uncheckedCount} barang belum dibawa.`;
  }
  return `Berangkat ${offsetDays} hari lagi. ${uncheckedCount} barang belum dibawa.`;
}

export async function ensureReminderChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    await Notifications.setNotificationChannelAsync(PACKING_REMINDER_CHANNEL_ID, {
      name: 'Pengingat packing',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    return true;
  } catch (error) {
    // Some Expo Go Android runtimes reject native channel setup; scheduling can still be attempted.
    console.warn('[Packitfy] Gagal menyiapkan notification channel:', error);
    return false;
  }
}

/** Schedules an isolated short-lived notification without changing trip reminders. */
export async function scheduleTestNotification(): Promise<{ channelReady: boolean }> {
  if (Platform.OS === 'web') {
    throw new Error('Notifikasi lokal hanya tersedia di perangkat seluler.');
  }

  // Do not let a native channel failure in Expo Go prevent the actual schedule attempt.
  const channelReady = await ensureReminderChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Packitfy: Siap berangkat?',
      body: 'Cek kembali daftar barang perjalananmu sebelum berangkat.',
      data: { type: 'test' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      repeats: false,
      ...(Platform.OS === 'android'
        ? { channelId: PACKING_REMINDER_CHANNEL_ID }
        : {}),
    },
  });
  return { channelReady };
}

export async function getReminderPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.granted) return 'granted';
    if (perms.canAskAgain === false) return 'denied';
    return 'undetermined';
  } catch {
    return 'denied';
  }
}

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureReminderChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function cancelTripReminder(tripId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Promise.all(
      REMINDER_OFFSETS.map((offset) =>
        Notifications.cancelScheduledNotificationAsync(
          buildReminderIdentifier(tripId, offset)
        ).catch(() => {})
      )
    );
    // Also clean up any legacy scheduled notifications that stored tripId in data
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.content.data?.tripId === tripId)
        .map((n) =>
          Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})
        )
    );
  } catch {
    // Do not block trip operations if notification cleanup fails
  }
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore cleanup errors
  }
}

async function scheduleForTrip(
  trip: Trip,
  tripItems: Item[],
  reminderSettings: ReminderSettings
): Promise<void> {
  await cancelTripReminder(trip.id);

  if (!reminderSettings.enabled) return;
  if (!isDepartureInFutureOrToday(trip.departureDate)) return;

  const totalItems = tripItems.length;
  const uncheckedCount = tripItems.filter((item) => !item.packed).length;
  if (totalItems > 0 && uncheckedCount === 0) {
    return;
  }

  const now = Date.now();
  for (const offsetDays of reminderSettings.daysBefore) {
    const triggerDate = buildTriggerDate(
      trip.departureDate,
      offsetDays,
      reminderSettings.time
    );
    if (!triggerDate || triggerDate.getTime() <= now) {
      continue;
    }

    const identifier = buildReminderIdentifier(trip.id, offsetDays);
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: trip.name,
        body: formatReminderBody(offsetDays, totalItems, uncheckedCount),
        data: { tripId: trip.id, offsetDays },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        ...(Platform.OS === 'android'
          ? { channelId: PACKING_REMINDER_CHANNEL_ID }
          : {}),
      },
    });
  }
}

async function runRescheduleTripReminders(tripId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const settings = await getSettings();
    if (!settings.reminders.enabled) {
      await cancelTripReminder(tripId);
      return;
    }

    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    await ensureReminderChannel();
    const [trip, items] = await Promise.all([
      getTripById(tripId),
      getItemsByTripId(tripId),
    ]);

    if (!trip) {
      await cancelTripReminder(tripId);
      return;
    }

    await scheduleForTrip(trip, items, settings.reminders);
  } catch {
    // Keep UI resilient if notification scheduling fails
  }
}

async function runRescheduleAll(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const settings = await getSettings();
    if (!settings.reminders.enabled) {
      await cancelAllReminders();
      return;
    }

    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    await ensureReminderChannel();
    await cancelAllReminders();

    const [trips, allItems] = await Promise.all([getTrips(), getItems()]);
    const itemsByTrip = new Map<string, Item[]>();
    for (const item of allItems) {
      const list = itemsByTrip.get(item.tripId);
      if (list) {
        list.push(item);
      } else {
        itemsByTrip.set(item.tripId, [item]);
      }
    }

    await Promise.all(
      trips.map((trip) =>
        scheduleForTrip(trip, itemsByTrip.get(trip.id) ?? [], settings.reminders)
      )
    );
  } catch {
    // Keep UI resilient if notification scheduling fails
  }
}

/**
 * Debounced async reschedule for a single trip so rapid item toggles never lag the UI.
 */
export function rescheduleTripReminders(tripId: string): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  const existing = tripTimers.get(tripId);
  if (existing) clearTimeout(existing);

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      tripTimers.delete(tripId);
      runRescheduleTripReminders(tripId).finally(resolve);
    }, 250);
    tripTimers.set(tripId, timer);
  });
}

/**
 * Debounced async reschedule for all trips (called on startup, settings change, or import).
 */
export function rescheduleAll(immediate = false): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  if (allTimer) clearTimeout(allTimer);

  if (immediate) {
    allTimer = null;
    return runRescheduleAll();
  }

  return new Promise((resolve) => {
    allTimer = setTimeout(() => {
      allTimer = null;
      runRescheduleAll().finally(resolve);
    }, 200);
  });
}

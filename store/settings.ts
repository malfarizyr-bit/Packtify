import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeMode } from '../theme/tokens';

export const SETTINGS_KEY = 'packitfy:settings';
export const SETTINGS_SCHEMA_VERSION = 1;

export type ReminderOffsetDays = 3 | 1 | 0;

export interface ReminderSettings {
  enabled: boolean;
  /** HH:mm 24-hour format, default "08:00" */
  time: string;
  /** Days before departure to remind: 3, 1, 0 (departure day) */
  daysBefore: ReminderOffsetDays[];
  /** Tracks if permission was explicitly denied so we don't re-prompt repeatedly */
  permissionDenied?: boolean;
}

export interface AppSettings {
  schemaVersion: number;
  themeMode: ThemeMode;
  reminders: ReminderSettings;
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  time: '08:00',
  daysBefore: [3, 1],
  permissionDenied: false,
};

export const DEFAULT_SETTINGS: AppSettings = {
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  themeMode: 'system',
  reminders: DEFAULT_REMINDERS,
};

function sanitizeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;

  const themeMode: ThemeMode =
    raw.themeMode === 'light' || raw.themeMode === 'dark' || raw.themeMode === 'system'
      ? raw.themeMode
      : 'system';

  const rawRem = raw.reminders;
  const timeValid =
    typeof rawRem?.time === 'string' && /^\d{2}:\d{2}$/.test(rawRem.time)
      ? rawRem.time
      : DEFAULT_REMINDERS.time;

  const validDays = Array.isArray(rawRem?.daysBefore)
    ? rawRem.daysBefore.filter(
        (d): d is ReminderOffsetDays => d === 3 || d === 1 || d === 0
      )
    : DEFAULT_REMINDERS.daysBefore;

  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    themeMode,
    reminders: {
      enabled: typeof rawRem?.enabled === 'boolean' ? rawRem.enabled : false,
      time: timeValid,
      daysBefore: validDays,
      permissionDenied: Boolean(rawRem?.permissionDenied),
    },
  };
}

export async function getSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitizeSettings(JSON.parse(raw) as Partial<AppSettings>);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const sanitized = sanitizeSettings(settings);
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitized));
  return sanitized;
}

export async function updateSettings(
  patch: Partial<Omit<AppSettings, 'reminders'>> & {
    reminders?: Partial<ReminderSettings>;
  }
): Promise<AppSettings> {
  const current = await getSettings();
  const next: AppSettings = {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    themeMode: patch.themeMode ?? current.themeMode,
    reminders: {
      ...current.reminders,
      ...(patch.reminders ?? {}),
    },
  };
  return saveSettings(next);
}

export async function resetNotificationSettings(): Promise<AppSettings> {
  const current = await getSettings();
  return saveSettings({
    ...current,
    reminders: DEFAULT_REMINDERS,
  });
}

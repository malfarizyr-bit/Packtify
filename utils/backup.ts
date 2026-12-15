import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import {
  clearAllTripData,
  getItems,
  getTrips,
  replaceAllTripData,
} from '../store/storage';
import { resetNotificationSettings } from '../store/settings';
import { clearProfile } from '../services/accountService';
import { Item, Trip, TripType } from '../store/types';
import { cancelAllReminders, rescheduleAll } from './reminders';

export const BACKUP_APP_ID = 'packitfy';
export const BACKUP_SCHEMA_VERSION = 1;

export interface PackitfyBackup {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  trips: Trip[];
  items: Item[];
}

function formatBackupFilename(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `packitfy-backup-${y}${m}${d}.json`;
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidISODate(val: unknown): val is string {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function validateBackupPayload(raw: unknown): PackitfyBackup | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const data = raw as Record<string, unknown>;

  if (data.app !== BACKUP_APP_ID) return null;
  if (data.schemaVersion !== BACKUP_SCHEMA_VERSION) return null;
  if (!Array.isArray(data.trips) || !Array.isArray(data.items)) return null;

  const tripIds = new Set<string>();
  const validatedTrips: Trip[] = [];

  for (const t of data.trips) {
    if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
    const obj = t as Record<string, unknown>;
    if (!isNonEmptyString(obj.id)) return null;
    if (tripIds.has(obj.id)) return null;
    if (!isNonEmptyString(obj.name)) return null;
    if (!isValidISODate(obj.departureDate)) return null;
    if (typeof obj.createdAt !== 'string' || typeof obj.updatedAt !== 'string') {
      return null;
    }
    if (obj.notes !== undefined && typeof obj.notes !== 'string') return null;
    if (obj.tripType !== undefined && typeof obj.tripType !== 'string') return null;
    if (
      obj.reminderEnabled !== undefined &&
      typeof obj.reminderEnabled !== 'boolean'
    ) {
      return null;
    }

    tripIds.add(obj.id);
    validatedTrips.push({
      id: obj.id,
      name: obj.name.trim(),
      tripType: obj.tripType as TripType | undefined,
      notes: obj.notes,
      reminderEnabled: obj.reminderEnabled,
      departureDate: obj.departureDate,
      createdAt: obj.createdAt,
      updatedAt: obj.updatedAt,
    });
  }

  const itemIds = new Set<string>();
  const validatedItems: Item[] = [];

  for (const i of data.items) {
    if (!i || typeof i !== 'object' || Array.isArray(i)) return null;
    const obj = i as Record<string, unknown>;
    if (!isNonEmptyString(obj.id)) return null;
    if (itemIds.has(obj.id)) return null;
    if (!isNonEmptyString(obj.tripId) || !tripIds.has(obj.tripId)) return null;
    if (!isNonEmptyString(obj.name)) return null;
    if (
      typeof obj.quantity !== 'number' ||
      !Number.isInteger(obj.quantity) ||
      obj.quantity < 1
    ) {
      return null;
    }
    if (!isNonEmptyString(obj.category)) return null;
    if (typeof obj.packed !== 'boolean') return null;
    if (obj.notes !== undefined && typeof obj.notes !== 'string') return null;
    if (obj.imageUri !== undefined && typeof obj.imageUri !== 'string') return null;

    itemIds.add(obj.id);
    validatedItems.push({
      id: obj.id,
      tripId: obj.tripId,
      name: obj.name.trim(),
      quantity: obj.quantity,
      category: obj.category.trim(),
      packed: obj.packed,
      notes: obj.notes,
      ...(obj.imageUri ? { imageUri: obj.imageUri } : {}),
    });
  }

  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt:
      typeof data.exportedAt === 'string'
        ? data.exportedAt
        : new Date().toISOString(),
    trips: validatedTrips,
    items: validatedItems,
  };
}

export async function exportBackupData(): Promise<void> {
  const [trips, items] = await Promise.all([getTrips(), getItems()]);
  const payload: PackitfyBackup = {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    trips,
    items,
  };

  const json = JSON.stringify(payload, null, 2);
  const filename = formatBackupFilename();

  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Fitur berbagi tidak tersedia di perangkat ini.');
  }

  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.write(json);

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Ekspor data Packitfy',
    UTI: 'public.json',
  });
}

export type PickBackupResult =
  | { status: 'canceled' }
  | { status: 'invalid' }
  | { status: 'valid'; backup: PackitfyBackup };

export async function pickAndValidateBackup(): Promise<PickBackupResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return { status: 'canceled' };
  }

  const asset = result.assets[0];
  try {
    let content: string;
    if (Platform.OS === 'web') {
      const response = await fetch(asset.uri);
      content = await response.text();
    } else {
      const file = new File(asset.uri);
      content = await file.text();
    }

    const parsed: unknown = JSON.parse(content);
    const validated = validateBackupPayload(parsed);
    if (!validated) {
      return { status: 'invalid' };
    }
    return { status: 'valid', backup: validated };
  } catch {
    return { status: 'invalid' };
  }
}

export async function applyBackupData(backup: PackitfyBackup): Promise<void> {
  await replaceAllTripData(backup.trips, backup.items);
  await rescheduleAll(true);
}

export async function wipeAllAppData(): Promise<void> {
  await cancelAllReminders();
  await Promise.all([
    clearAllTripData(),
    clearProfile(),
    resetNotificationSettings(),
  ]);
}

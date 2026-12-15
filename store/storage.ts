import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip, Item, CATEGORIES } from './types';
import { clearAllItemImageFiles, deleteItemImageFile } from '../utils/itemImage';

const TRIPS_KEY = '@packitfy:trips';
const ITEMS_KEY = '@packitfy:items';
const SEEDED_KEY = '@packitfy:seeded';
const CUSTOM_CATEGORIES_KEY = '@packitfy:customCategories';

export async function getCustomCategories(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (category): category is string =>
        typeof category === 'string' &&
        !CATEGORIES.some((builtIn) => builtIn.toLocaleLowerCase() === category.toLocaleLowerCase())
    );
  } catch {
    return [];
  }
}

export async function createCustomCategory(name: string): Promise<string[]> {
  const categories = await getCustomCategories();
  const normalized = name.trim().toLocaleLowerCase();
  const existing = categories.find((category) => category.toLocaleLowerCase() === normalized);
  if (existing) return categories;
  const updated = [...categories, name.trim()];
  await AsyncStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(updated));
  return updated;
}

// ─── Trips ────────────────────────────────────────────────────────────────────

export async function getTrips(): Promise<Trip[]> {
  try {
    const raw = await AsyncStorage.getItem(TRIPS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Trip[];
  } catch {
    return [];
  }
}

export async function saveTrips(trips: Trip[]): Promise<void> {
  await AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
}

export async function getTripById(id: string): Promise<Trip | null> {
  const trips = await getTrips();
  return trips.find((t) => t.id === id) ?? null;
}

export async function createTrip(trip: Trip): Promise<void> {
  const trips = await getTrips();
  trips.push(trip);
  await saveTrips(trips);
}

export async function updateTrip(updated: Trip): Promise<void> {
  const trips = await getTrips();
  const idx = trips.findIndex((t) => t.id === updated.id);
  if (idx !== -1) {
    trips[idx] = updated;
    await saveTrips(trips);
  }
}

export async function deleteTrip(tripId: string): Promise<void> {
  const [trips, items] = await Promise.all([getTrips(), getItems()]);
  items
    .filter((item) => item.tripId === tripId && item.imageUri)
    .forEach((item) => deleteItemImageFile(item.imageUri));
  await AsyncStorage.multiSet([
    [TRIPS_KEY, JSON.stringify(trips.filter((trip) => trip.id !== tripId))],
    [ITEMS_KEY, JSON.stringify(items.filter((item) => item.tripId !== tripId))],
  ]);
}

// ─── Items ────────────────────────────────────────────────────────────────────

export async function getItems(): Promise<Item[]> {
  try {
    const raw = await AsyncStorage.getItem(ITEMS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Item[];
  } catch {
    return [];
  }
}

export async function saveItems(items: Item[]): Promise<void> {
  await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

export async function getItemsByTripId(tripId: string): Promise<Item[]> {
  const items = await getItems();
  return items.filter((i) => i.tripId === tripId);
}

export async function getItemById(itemId: string): Promise<Item | null> {
  const items = await getItems();
  return items.find((i) => i.id === itemId) ?? null;
}

export async function createItem(item: Item): Promise<void> {
  const items = await getItems();
  items.push(item);
  await saveItems(items);
}

export async function updateItem(updated: Item): Promise<void> {
  const items = await getItems();
  const idx = items.findIndex((i) => i.id === updated.id);
  if (idx !== -1) {
    items[idx] = updated;
    await saveItems(items);
  }
}

export async function deleteItem(itemId: string): Promise<void> {
  const items = await getItems();
  const target = items.find((i) => i.id === itemId);
  if (target?.imageUri) {
    deleteItemImageFile(target.imageUri);
  }
  const filtered = items.filter((i) => i.id !== itemId);
  await saveItems(filtered);
}

// ─── Seed guard ───────────────────────────────────────────────────────────────

export async function isSeeded(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(SEEDED_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function markSeeded(): Promise<void> {
  await AsyncStorage.setItem(SEEDED_KEY, 'true');
}

export async function replaceAllTripData(trips: Trip[], items: Item[]): Promise<void> {
  await AsyncStorage.multiSet([
    [TRIPS_KEY, JSON.stringify(trips)],
    [ITEMS_KEY, JSON.stringify(items)],
    [SEEDED_KEY, 'true'],
  ]);
}

export async function clearAllTripData(): Promise<void> {
  clearAllItemImageFiles();
  await AsyncStorage.multiSet([
    [TRIPS_KEY, JSON.stringify([])],
    [ITEMS_KEY, JSON.stringify([])],
    [CUSTOM_CATEGORIES_KEY, JSON.stringify([])],
    [SEEDED_KEY, 'true'],
  ]);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

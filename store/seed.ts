import {
  getTrips,
  getItems,
  isSeeded,
  markSeeded,
  replaceAllTripData,
  generateId,
} from './storage';
import { Trip, Item } from './types';

/**
 * Seeds initial example data only when storage is completely empty (first launch).
 * Returns true if seed was applied, false if skipped.
 */
let seedOperation: Promise<boolean> | null = null;

export function seedIfEmpty(): Promise<boolean> {
  if (seedOperation) return seedOperation;
  seedOperation = seedInitialData().finally(() => {
    seedOperation = null;
  });
  return seedOperation;
}

async function seedInitialData(): Promise<boolean> {
  // The marker, not an empty trip list, determines whether this is a first launch.
  if (await isSeeded()) return false;

  const [existingTrips, existingItems] = await Promise.all([
    getTrips(),
    getItems(),
  ]);

  if (existingTrips.length > 0 || existingItems.length > 0) {
    // Existing user data means initialization already happened on an older app version.
    await markSeeded();
    return false;
  }

  const now = new Date().toISOString();

  // Trip 1: Liburan ke Bali — 20 Des 2026
  const trip1Id = generateId();
  const trip1: Trip = {
    id: trip1Id,
    name: 'Liburan ke Bali',
    tripType: 'Jalan-jalan',
    departureDate: '2026-12-20',
    createdAt: now,
    updatedAt: now,
  };

  const trip1Items: Item[] = [
    {
      id: generateId(),
      tripId: trip1Id,
      name: 'Baju renang',
      quantity: 2,
      category: 'Pakaian',
      packed: true,
    },
    {
      id: generateId(),
      tripId: trip1Id,
      name: 'Tabir surya',
      quantity: 1,
      category: 'Kesehatan',
      packed: true,
    },
    {
      id: generateId(),
      tripId: trip1Id,
      name: 'Charger HP',
      quantity: 1,
      category: 'Elektronik',
      packed: false,
    },
    {
      id: generateId(),
      tripId: trip1Id,
      name: 'Kamera',
      quantity: 1,
      category: 'Elektronik',
      packed: false,
    },
  ];

  // Trip 2: Pulang Kampung — 12 Jun 2026
  const trip2Id = generateId();
  const trip2: Trip = {
    id: trip2Id,
    name: 'Pulang Kampung',
    tripType: 'Pulang kampung',
    departureDate: '2026-06-12',
    createdAt: now,
    updatedAt: now,
  };

  const trip2Items: Item[] = [
    {
      id: generateId(),
      tripId: trip2Id,
      name: 'Baju ganti',
      quantity: 3,
      category: 'Pakaian',
      packed: true,
    },
    {
      id: generateId(),
      tripId: trip2Id,
      name: 'Sikat gigi',
      quantity: 1,
      category: 'Perlengkapan mandi',
      packed: false,
    },
    {
      id: generateId(),
      tripId: trip2Id,
      name: 'KTP',
      quantity: 1,
      category: 'Dokumen',
      packed: false,
    },
    {
      id: generateId(),
      tripId: trip2Id,
      name: 'Power bank',
      quantity: 1,
      category: 'Elektronik',
      packed: false,
    },
    {
      id: generateId(),
      tripId: trip2Id,
      name: 'Obat pribadi',
      quantity: 1,
      category: 'Kesehatan',
      packed: false,
    },
  ];

  // Persist the example data and one-time marker together to avoid partial seeding.
  await replaceAllTripData(
    [trip1, trip2],
    [...trip1Items, ...trip2Items]
  );
  return true;
}

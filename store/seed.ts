import {
  createTrip,
  createItem,
  getTrips,
  getItems,
  markSeeded,
  generateId,
} from './storage';
import { Trip, Item } from './types';

/**
 * Seeds initial example data only when storage is completely empty (first launch).
 * Returns true if seed was applied, false if skipped.
 */
export async function seedIfEmpty(): Promise<boolean> {
  const [existingTrips, existingItems] = await Promise.all([
    getTrips(),
    getItems(),
  ]);

  if (existingTrips.length > 0 || existingItems.length > 0) {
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

  // Write all in parallel
  await Promise.all([
    createTrip(trip1),
    createTrip(trip2),
    ...trip1Items.map(createItem),
    ...trip2Items.map(createItem),
  ]);

  await markSeeded();
  return true;
}

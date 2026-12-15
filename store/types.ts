// Core data types for Packitfy

export type TripType = 'Jalan-jalan' | 'Pulang kampung' | 'Dinas' | 'Lainnya';

export type BuiltInCategory =
  | 'Pakaian'
  | 'Elektronik'
  | 'Kesehatan'
  | 'Perlengkapan mandi'
  | 'Dokumen'
  | 'Lainnya';

export type Category = BuiltInCategory | (string & {});

export interface Trip {
  id: string;
  name: string;
  tripType?: TripType;
  notes?: string;
  reminderEnabled?: boolean;
  departureDate: string; // ISO date string "YYYY-MM-DD"
  createdAt: string;     // ISO timestamp
  updatedAt: string;     // ISO timestamp
}

export interface Item {
  id: string;
  tripId: string;
  name: string;
  quantity: number;      // integer >= 1
  category: Category;
  packed: boolean;
  notes?: string;
  imageUri?: string;
}

export const TRIP_TYPES: TripType[] = [
  'Jalan-jalan',
  'Pulang kampung',
  'Dinas',
  'Lainnya',
];

export const CATEGORIES: BuiltInCategory[] = [
  'Pakaian',
  'Elektronik',
  'Kesehatan',
  'Perlengkapan mandi',
  'Dokumen',
  'Lainnya',
];

export const CATEGORY_SUGGESTIONS: Record<BuiltInCategory, string[]> = {
  Pakaian: ['Baju', 'Celana', 'Jaket', 'Pakaian dalam', 'Kaos kaki', 'Piyama', 'Baju renang'],
  Elektronik: ['Charger', 'Power bank', 'Earphone', 'Adaptor', 'Kamera'],
  Kesehatan: ['Obat pribadi', 'P3K', 'Vitamin', 'Masker'],
  'Perlengkapan mandi': ['Sikat gigi', 'Pasta gigi', 'Sabun', 'Sampo', 'Handuk'],
  Dokumen: ['KTP', 'Paspor', 'Tiket', 'SIM', 'Konfirmasi pemesanan'],
  Lainnya: ['Botol minum', 'Kacamata', 'Payung', 'Tas kecil'],
};

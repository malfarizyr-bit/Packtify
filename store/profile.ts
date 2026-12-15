import AsyncStorage from '@react-native-async-storage/async-storage';

export const PROFILE_KEY = 'packitfy:profile';
export const PROFILE_SCHEMA_VERSION = 1;
export const MAX_PROFILE_NAME_LENGTH = 40;

export interface UserProfile {
  schemaVersion: number;
  name: string;
  photoUri: string | null;
  updatedAt: string;
}

export const DEFAULT_PROFILE: UserProfile = {
  schemaVersion: PROFILE_SCHEMA_VERSION,
  name: '',
  photoUri: null,
  updatedAt: '',
};

function sanitizeProfile(raw: Partial<UserProfile> | null | undefined): UserProfile {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROFILE };
  }

  const name =
    typeof raw.name === 'string'
      ? raw.name.trim().slice(0, MAX_PROFILE_NAME_LENGTH)
      : '';

  const photoUri =
    typeof raw.photoUri === 'string' && raw.photoUri.trim().length > 0
      ? raw.photoUri
      : null;

  const updatedAt =
    typeof raw.updatedAt === 'string' ? raw.updatedAt : '';

  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    name,
    photoUri,
    updatedAt,
  };
}

export async function readProfileStorage(): Promise<UserProfile> {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    return sanitizeProfile(JSON.parse(raw) as Partial<UserProfile>);
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export async function writeProfileStorage(profile: UserProfile): Promise<UserProfile> {
  const sanitized = sanitizeProfile({
    ...profile,
    schemaVersion: PROFILE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  });
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(sanitized));
  return sanitized;
}

export async function removeProfileStorage(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_KEY);
}

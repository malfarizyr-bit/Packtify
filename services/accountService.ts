import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import {
  MAX_PROFILE_NAME_LENGTH,
  readProfileStorage,
  removeProfileStorage,
  UserProfile,
  writeProfileStorage,
} from '../store/profile';

export type ProfileUpdateInput = {
  name?: string;
  /** Pass a new picked image URI, `null` to remove photo, or `undefined` to keep existing. */
  photoUri?: string | null;
};

const AVATAR_FILENAME = 'packitfy-avatar.jpg';

function deleteStoredAvatarFile(): void {
  if (Platform.OS === 'web') return;
  try {
    const existing = new File(Paths.document, AVATAR_FILENAME);
    if (existing.exists) {
      existing.delete();
    }
  } catch {
    // Ignore cleanup errors for missing or locked files
  }
}

async function processAndStoreAvatar(sourceUri: string): Promise<string> {
  const manipulated = await manipulateAsync(
    sourceUri,
    [{ resize: { width: 512, height: 512 } }],
    { compress: 0.85, format: SaveFormat.JPEG }
  );

  if (Platform.OS === 'web') {
    return manipulated.uri;
  }

  deleteStoredAvatarFile();
  const sourceFile = new File(manipulated.uri);
  const targetFile = new File(Paths.document, AVATAR_FILENAME);
  sourceFile.copy(targetFile);
  return targetFile.uri;
}

/**
 * Local-only account/profile service (guest mode by default).
 * Designed with a minimal interface so a remote backend can replace it later
 * without changing any UI screens.
 */
export async function getProfile(): Promise<UserProfile> {
  return readProfileStorage();
}

export async function updateProfile(patch: ProfileUpdateInput): Promise<UserProfile> {
  const current = await readProfileStorage();

  const nextName =
    patch.name !== undefined
      ? patch.name.trim().slice(0, MAX_PROFILE_NAME_LENGTH)
      : current.name;

  let nextPhotoUri = current.photoUri;
  if (patch.photoUri === null) {
    deleteStoredAvatarFile();
    nextPhotoUri = null;
  } else if (typeof patch.photoUri === 'string' && patch.photoUri !== current.photoUri) {
    nextPhotoUri = await processAndStoreAvatar(patch.photoUri);
  }

  return writeProfileStorage({
    ...current,
    name: nextName,
    photoUri: nextPhotoUri,
  });
}

export async function clearProfile(): Promise<void> {
  deleteStoredAvatarFile();
  await removeProfileStorage();
}

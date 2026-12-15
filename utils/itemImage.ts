import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const ITEM_IMAGES_DIR = 'item-images';
const MAX_IMAGE_WIDTH = 1200;

function getItemImagesDirectory(): Directory {
  const dir = new Directory(Paths.document, ITEM_IMAGES_DIR);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

export function isManagedItemImageUri(uri?: string | null): boolean {
  if (!uri || Platform.OS === 'web') return false;
  return uri.includes(`/${ITEM_IMAGES_DIR}/`) || uri.includes(`\\${ITEM_IMAGES_DIR}\\`);
}

export function itemImageExists(uri?: string | null): boolean {
  if (!uri) return false;
  if (Platform.OS === 'web') return true;
  try {
    const file = new File(uri);
    return file.exists;
  } catch {
    return false;
  }
}

export function deleteItemImageFile(uri?: string | null): void {
  if (!isManagedItemImageUri(uri) || !uri) return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup errors for missing or already deleted files
  }
}

export function clearAllItemImageFiles(): void {
  if (Platform.OS === 'web') return;
  try {
    const dir = new Directory(Paths.document, ITEM_IMAGES_DIR);
    if (dir.exists) {
      dir.delete();
    }
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Compresses/resizes an item photo (max width 1200px, quality 0.8) and
 * stores it permanently under `Paths.document/item-images/`.
 */
export async function saveItemImage(sourceUri: string, itemId: string): Promise<string> {
  const manipulated = await manipulateAsync(
    sourceUri,
    [{ resize: { width: MAX_IMAGE_WIDTH } }],
    { compress: 0.8, format: SaveFormat.JPEG }
  );

  if (Platform.OS === 'web') {
    return manipulated.uri;
  }

  const dir = getItemImagesDirectory();
  const filename = `item-${itemId}-${Date.now()}.jpg`;
  const sourceFile = new File(manipulated.uri);
  const targetFile = new File(dir, filename);
  sourceFile.copy(targetFile);
  return targetFile.uri;
}

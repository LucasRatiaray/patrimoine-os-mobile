import * as ImagePicker from 'expo-image-picker';
import { ATTACHMENT_LIMITS, mimeTypeFromName, type LocalFile } from '../../lib/attachments';

export type PhotoSource = 'camera' | 'library';

function toLocalFile(asset: ImagePicker.ImagePickerAsset, index: number): LocalFile {
  const name = asset.fileName ?? `photo-${Date.now()}-${index}.jpg`;
  return {
    uri: asset.uri,
    name,
    type: asset.mimeType ?? mimeTypeFromName(name),
    size: asset.fileSize,
  };
}

/**
 * Prend une photo ou en choisit dans la galerie. Renvoie `null` si l'utilisateur
 * annule, lève une erreur lisible si la permission est refusée.
 */
export async function pickPhotos(
  source: PhotoSource,
  remaining: number,
): Promise<LocalFile[] | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      source === 'camera'
        ? 'L’accès à l’appareil photo a été refusé. Autorisez-le dans les réglages du téléphone.'
        : 'L’accès aux photos a été refusé. Autorisez-le dans les réglages du téléphone.',
    );
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    // Compressé : les photos d'un téléphone dépassent souvent la limite de 5 Mo.
    quality: 0.6,
    allowsMultipleSelection: source === 'library',
    selectionLimit: Math.max(1, Math.min(remaining, ATTACHMENT_LIMITS.perUpload)),
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled) return null;
  return result.assets.map(toLocalFile);
}

import * as DocumentPicker from 'expo-document-picker';
import { ATTACHMENT_LIMITS, mimeTypeFromName, type LocalFile } from '../../lib/attachments';
import { pickPhotos } from '../incidents/pickPhotos';

export type DocumentSource = 'camera' | 'library' | 'file';

/**
 * Un justificatif : photo prise sur le moment, image de la galerie ou fichier
 * (PDF reçu par e-mail, scan…). Renvoie `null` si l'utilisateur annule.
 */
export async function pickDocument(source: DocumentSource): Promise<LocalFile | null> {
  if (source !== 'file') {
    const photos = await pickPhotos(source, 1);
    return photos?.[0] ?? null;
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: [...ATTACHMENT_LIMITS.mimeTypes],
    multiple: false,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    name: asset.name,
    type: asset.mimeType ?? mimeTypeFromName(asset.name),
    size: asset.size,
  };
}

/** Limites appliquées par l'API, vérifiées aussi avant l'envoi. */
export const ATTACHMENT_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  perUpload: 5,
  perIncident: 10,
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
} as const;

/** Fichier local prêt à être envoyé en multipart (format attendu par React Native). */
export interface LocalFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

/** Message d'erreur si les fichiers ne respectent pas les limites, sinon `null`. */
export function validateAttachments(files: LocalFile[], alreadyAttached = 0): string | null {
  if (files.length > ATTACHMENT_LIMITS.perUpload) {
    return `${ATTACHMENT_LIMITS.perUpload} fichiers maximum par envoi.`;
  }
  if (alreadyAttached + files.length > ATTACHMENT_LIMITS.perIncident) {
    return `${ATTACHMENT_LIMITS.perIncident} pièces jointes maximum par incident.`;
  }
  const accepted: readonly string[] = ATTACHMENT_LIMITS.mimeTypes;
  const wrongType = files.find((file) => !accepted.includes(file.type));
  if (wrongType) {
    return `« ${wrongType.name} » n'est ni une image (JPEG, PNG, WebP) ni un PDF.`;
  }
  const tooBig = files.find((file) => (file.size ?? 0) > ATTACHMENT_LIMITS.maxBytes);
  if (tooBig) {
    return `« ${tooBig.name} » dépasse 5 Mo.`;
  }
  return null;
}

/** Type MIME déduit de l'extension quand le sélecteur ne le fournit pas. */
export function mimeTypeFromName(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'pdf':
      return 'application/pdf';
    default:
      return 'application/octet-stream';
  }
}

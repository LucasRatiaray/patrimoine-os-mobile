import { Alert, Platform } from 'react-native';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Action irréversible : bouton rouge sur iOS */
  destructive?: boolean;
}

/**
 * Demande confirmation avant une action. Boîte de dialogue native sur
 * téléphone ; `window.confirm` dans l'aperçu web, où `Alert.alert` ne fait rien.
 */
export function confirmAction({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Annuler',
  destructive = false,
}: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        {
          text: confirmLabel,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

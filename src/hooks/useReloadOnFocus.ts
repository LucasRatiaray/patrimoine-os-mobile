import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/**
 * Recharge l'écran quand on y revient. Le premier focus est ignoré : il
 * correspond au chargement initial, déjà fait par `useAsync`.
 */
export function useReloadOnFocus(reload: () => Promise<void>): void {
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void reload();
    }, [reload]),
  );
}

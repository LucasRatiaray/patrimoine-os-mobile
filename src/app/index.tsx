import { Redirect } from 'expo-router';
import { useAuthStore } from '../store/authStore';

/** Point d'entrée : oriente vers l'espace correspondant à la session. */
export default function Index() {
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore((s) => s.user?.role);

  if (status !== 'signedIn') return <Redirect href="/login" />;
  return <Redirect href={role === 'TENANT' ? '/home' : '/owner'} />;
}

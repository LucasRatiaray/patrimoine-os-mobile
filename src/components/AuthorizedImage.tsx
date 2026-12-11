import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { API_URL } from '../config/env';
import { useAuthStore } from '../store/authStore';

interface Props {
  /** Chemin relatif à l'API (ex. `/listings/…/photos/…`) ou URL absolue publique */
  path: string;
  accessibilityLabel: string;
  style: StyleProp<ImageStyle>;
}

/** Image servie par l'API : le jeton est passé en en-tête, jamais dans l'URL. */
export function AuthorizedImage({ path, accessibilityLabel, style }: Props) {
  const token = useAuthStore((s) => s.accessToken);
  const absolute = /^https?:\/\//.test(path);
  return (
    <Image
      accessibilityLabel={accessibilityLabel}
      source={
        absolute
          ? { uri: path }
          : { uri: `${API_URL}${path}`, headers: { Authorization: `Bearer ${token ?? ''}` } }
      }
      style={style}
    />
  );
}

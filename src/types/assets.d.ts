/** Images importées dans le code : Metro les remplace par un identifiant de ressource. */
declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';

  const source: ImageSourcePropType;
  export default source;
}

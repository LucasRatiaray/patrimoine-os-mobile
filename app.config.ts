import type { ExpoConfig } from 'expo/config';

/**
 * Domaine public du site web (ex. `patrimoine-os.fr`). S'il est renseigné, les
 * liens magiques reçus par e-mail (`https://<domaine>/magic-link?token=…`)
 * ouvrent directement l'application (Android App Links / iOS Universal Links).
 */
const webDomain = process.env.EXPO_PUBLIC_WEB_DOMAIN;

/** Projet EAS (`npx eas-cli@latest init`) : requis pour obtenir un jeton de notification. */
const easProjectId = process.env.EAS_PROJECT_ID;

const config: ExpoConfig = {
  name: 'PatrimoineOS',
  slug: 'patrimoine-os-mobile',
  version: '1.0.0',
  scheme: 'patrimoineos',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'fr.patrimoineos.mobile',
    supportsTablet: true,
    associatedDomains: webDomain ? [`applinks:${webDomain}`] : undefined,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'fr.patrimoineos.mobile',
    adaptiveIcon: {
      // Fond blanc : le logo (marine et vert) reste lisible dans toutes les formes d'icône.
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    // Le refresh token est dans le Keystore : il ne doit pas partir dans les sauvegardes Google.
    allowBackup: false,
    intentFilters: webDomain
      ? [
          {
            action: 'VIEW',
            autoVerify: true,
            data: [{ scheme: 'https', host: webDomain, pathPrefix: '/magic-link' }],
            category: ['BROWSABLE', 'DEFAULT'],
          },
        ]
      : undefined,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-status-bar',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 220,
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
      },
    ],
    'expo-sharing',
    [
      'expo-notifications',
      {
        color: '#4F46E5',
        defaultChannel: 'default',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'PatrimoineOS accède à vos photos pour les joindre à un signalement d’incident.',
        cameraPermission:
          'PatrimoineOS utilise l’appareil photo pour photographier un incident dans votre logement.',
        microphonePermission: false,
      },
    ],
  ],
  extra: easProjectId ? { eas: { projectId: easProjectId } } : undefined,
  experiments: {
    typedRoutes: true,
  },
};

export default config;

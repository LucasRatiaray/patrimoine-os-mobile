# PatrimoineOS – Application mobile (Android / iOS)

Application native de l’espace **locataire** de PatrimoineOS, réalisée pour le bonus
« Application Android et iOS » du projet annuel. Elle consomme la même API NestJS que le site web
(`patrimoine-os-api`).

| Dépôt | Rôle |
| :--- | :--- |
| [patrimoine-os-api](https://github.com/LucasRatiaray/patrimoine-os-api) | API NestJS, base PostgreSQL, e-mails, WebSocket |
| [patrimoine-os-web](https://github.com/LucasRatiaray/patrimoine-os-web) | site web React |
| **patrimoine-os-mobile** (ce dépôt) | application Android / iOS de l’espace locataire |
| [patrimoine-os-e2e](https://github.com/Nasraoui1/patrimoine-os-e2e) | tests de bout en bout (Playwright) |

| Fonctionnalité | Détail |
| :--- | :--- |
| Connexion | E-mail + mot de passe, **lien magique**, **2FA TOTP** (code à 6 chiffres) |
| Inscription | Règles de mot de passe fort (12 caractères, lettre, chiffre, symbole), vérification par e-mail |
| Mot de passe oublié | Envoi du lien de réinitialisation (rappel : changement exigé tous les 60 jours) |
| Accueil | Logement, loyer et charges, impayés, prochaine échéance |
| Quittances | Génération du PDF **sur l’appareil** (expo-print) et partage |
| Dossier candidat | Annonces publiées, dépôt d’un dossier avec justificatifs (photo, galerie ou PDF), suivi de la réponse, retrait |
| Incidents | Signalement avec **photos (appareil photo ou galerie)**, suivi, annulation |
| Messagerie | Conversation avec le bailleur, **temps réel** via Socket.IO |
| Notifications push | Nouveau message, suivi d’incident, rappel de loyer ; le toucher ouvre le bon écran |
| Profil | 2FA, état des notifications, pages légales, déconnexion |

Les comptes propriétaires qui se connectent sont orientés vers le site web, la gestion du
patrimoine n'étant pas encore disponible sur mobile.

## Technologies

- **Expo SDK 58**, React Native 0.88, React 19, TypeScript strict
- **Expo Router** (navigation par fichiers dans `src/app/`, liens profonds)
- **expo-secure-store** : refresh token dans le Keychain iOS / Keystore Android
- Axios, Zustand, socket.io-client
- Jest (`jest-expo`) + React Native Testing Library

## Démarrage

Prérequis : Node.js 22 ou plus récent, l’API lancée (voir le
[README de patrimoine-os-api](https://github.com/LucasRatiaray/patrimoine-os-api#démarrage-en-local),
données de démonstration comprises), et l’application **Expo Go** sur le téléphone (ou un
émulateur Android / simulateur iOS).

```bash
git clone https://github.com/LucasRatiaray/patrimoine-os-mobile.git
cd patrimoine-os-mobile
npm install
cp .env.example .env   # puis ajuster EXPO_PUBLIC_API_URL
npm start              # QR code à scanner avec Expo Go ; « a » pour Android, « i » pour iOS
```

`EXPO_PUBLIC_API_URL` dépend de la cible :

| Cible | Valeur |
| :--- | :--- |
| Émulateur Android | `http://10.0.2.2:3000/api/v1` |
| Simulateur iOS | `http://localhost:3000/api/v1` |
| Téléphone physique | `http://<IP locale du PC>:3000/api/v1` (même réseau Wi-Fi) |

Aperçu rapide dans un navigateur : `npm run web`. Limites de l’aperçu : la session est gardée
en mémoire (pas de trousseau dans un navigateur, elle ne survit pas à un rechargement), pas de
notifications push, et l’API doit autoriser l’origine de l’aperçu
(`CORS_ORIGIN=http://localhost:8081` au lancement de l’API). Sur téléphone, rien de tout cela
n’est nécessaire.

### Comptes de démonstration

Créés par `npm run seed` côté API (mot de passe : celui passé dans `SEED_PASSWORD`) :

| Compte | Ce qu’on voit |
| :--- | :--- |
| `chloe.bernard@patrimoine-os.example` | locataire : logement, quittances, incident en cours, messagerie |
| `lucas.martin@patrimoine-os.example` | locataire avec un loyer en retard |
| `candidat@patrimoine-os.example` | candidat : annonces et dossier en attente |

Un compte propriétaire (`proprietaire@patrimoine-os.example`) est redirigé vers le site web.

### Dépannage

| Symptôme | Cause et solution |
| :--- | :--- |
| « Serveur injoignable » / délai dépassé | API arrêtée, ou mauvaise adresse dans `EXPO_PUBLIC_API_URL` pour la cible (tableau ci-dessus) ; relancer `npm start` après modification de `.env` |
| Rien ne répond sur un téléphone physique | téléphone et PC doivent être sur le même Wi-Fi ; autoriser Node.js dans le pare-feu de Windows (réseau privé) ; l’API doit écouter sur `0.0.0.0` (`HOST` de l’API) |
| Le QR code ne s’ouvre pas | lancer `npx expo start --tunnel` (passe par Internet) |
| Aperçu web bloqué par CORS | ajouter `http://localhost:8081` à `CORS_ORIGIN` de l’API (déjà présent dans son `.env.example`) |
| Pas de notification push | normal dans Expo Go et sur simulateur : il faut une build sur un vrai téléphone (voir plus bas) |

## Scripts

| Commande | Rôle |
| :--- | :--- |
| `npm start` | Serveur de développement Expo |
| `npm test` | Tests unitaires, fonctionnels et d’interface |
| `npm run test:coverage` | Tests + couverture (`coverage/`) |
| `npm run lint` | ESLint (config Expo, règles React Hooks) |
| `npm run typecheck` | Vérification TypeScript |
| `npm run format` | Prettier |

## Architecture

```
src/
  app/                  Écrans (Expo Router) : un fichier = une route
    _layout.tsx         Reprise de session + gardes de navigation (Stack.Protected)
    (auth)/             login, register, forgot-password, magic-link
    (tenant)/           Onglets : home, receipts, incidents/, chat/, profile
    owner.tsx           Message pour les comptes propriétaires
  api/                  Client HTTP (renouvellement des jetons), appels REST, Socket.IO
  components/           Composants d’interface accessibles (Button, TextField, Banner…)
  features/             Logique métier pure : loyers, quittance, incidents, messagerie
  hooks/                useAsync (chargement + « tirer pour actualiser »)
  lib/                  Validation, formatage, erreurs API, liens magiques
  store/                Session (Zustand)
  storage/              Trousseau sécurisé
  theme/                Jetons du design system (clair / sombre)
__tests__/              Tests Jest
```

## Sécurité

- **Transport des jetons** : l’en-tête `X-Client-Type: mobile` demande à l’API de renvoyer le
  refresh token dans le corps de la réponse (pas de cookie en natif). Il est stocké dans le
  trousseau chiffré (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`, exclu des sauvegardes ; `allowBackup: false`
  sur Android). Le jeton d’accès reste **en mémoire**.
- **Rotation** : chaque renouvellement remplace le refresh token. Un seul renouvellement est
  lancé à la fois, car l’API détecte le rejeu d’un jeton et fermerait la session.
- **Expiration** : un 401 déclenche un renouvellement puis rejoue la requête une fois ; un refus
  du refresh token efface la session de l’appareil.
- **Verrouillage, mot de passe expiré, 2FA** : les réponses de l’API (423, 403, `TWO_FACTOR_REQUIRED`)
  sont affichées telles quelles à l’utilisateur.
- **Quittance** : toutes les données insérées dans le HTML du PDF sont échappées.
- **Pièces jointes** : affichées avec le jeton en en-tête, jamais par lien public.

## Accessibilité

- Rôles et états exposés aux lecteurs d’écran (TalkBack / VoiceOver) : boutons, en-têtes, groupes
  radio, alertes annoncées (`accessibilityLiveRegion`), champs reliés à leur libellé et à leur erreur.
- Zones tactiles d’au moins 48 px, statuts portés par le texte et pas seulement par la couleur.
- Thème clair / sombre suivant le système ; contrastes AA (couleurs du web assombries si besoin).
- Saisie facilitée : `autoComplete`, `textContentType` (gestionnaires de mots de passe, code SMS/TOTP).

## Notifications push

L’API (module `notifications`) envoie les notifications via le service Expo, qui relaie vers
FCM (Android) et APNs (iOS).

| Événement | Destinataire | Écran ouvert au toucher |
| :--- | :--- | :--- |
| Nouveau message | L’autre participant (jamais l’expéditeur) | La conversation |
| Changement de statut d’un incident | Le locataire (ou le propriétaire si le locataire annule) | L’incident |
| Nouvel incident | Le propriétaire | L’incident |
| Relance / mise en demeure | Le locataire | Les quittances |

Fonctionnement :

1. À l’ouverture de l’espace locataire, l’app demande l’autorisation, obtient le jeton Expo de
   l’appareil et l’envoie à `PUT /api/v1/notifications/devices`.
2. À la déconnexion, `DELETE /api/v1/notifications/devices` : le téléphone ne reçoit plus rien
   pour ce compte. Un jeton devenu invalide (app désinstallée) est purgé automatiquement par l’API.
3. Un envoi raté n’empêche jamais l’action d’aboutir (le message est posté, l’incident mis à jour…).

Mise en place (une fois) :

```bash
npx eas-cli@latest init          # crée le projet EAS et affiche son identifiant
```

Renseigner `EAS_PROJECT_ID` dans `.env`, puis construire l’app :

```bash
npx eas-cli@latest build --platform android --profile preview
```

Pour Android, EAS demande les identifiants FCM (fichier `google-services.json` / clé de compte de
service Firebase) ; pour iOS, une clé APNs, générée automatiquement par EAS avec un compte Apple
Developer. Les notifications ne fonctionnent que sur un **vrai téléphone** et dans une build (pas
dans Expo Go sur Android, ni sur simulateur). Côté API, `EXPO_ACCESS_TOKEN` n’est nécessaire que
si la « sécurité renforcée des notifications » est activée sur le projet Expo.

## Liens magiques

L’e-mail envoyé par l’API pointe vers `<FRONTEND_URL>/magic-link?token=…`. L’application les
prend en charge de trois façons :

1. **Lien universel** : avec `EXPO_PUBLIC_WEB_DOMAIN=<domaine>` au moment du build, Android (App
   Links) et iOS (Universal Links) ouvrent directement l’application. Le site doit alors publier
   `/.well-known/assetlinks.json` et `/.well-known/apple-app-site-association`.
2. **Schéma de l’app** : `patrimoineos://magic-link?token=…`.
3. **Copier-coller** du lien dans l’écran « Lien magique ».

## Publication sur les stores

La configuration est dans `app.config.ts` (identifiant `fr.patrimoineos.mobile`) et `eas.json`.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview      # APK installable
npx eas-cli@latest build --platform android --profile production   # AAB pour le Play Store
npx eas-cli@latest submit --platform android                       # piste « internal »
```

La compilation se fait dans le cloud Expo (EAS) : ni Android Studio ni Xcode ne sont nécessaires.
Les dossiers `android/` et `ios/` sont générés et ne doivent pas être modifiés à la main.

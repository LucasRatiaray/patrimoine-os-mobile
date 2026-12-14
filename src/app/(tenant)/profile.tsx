import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Linking, StyleSheet, View } from 'react-native';
import { disableTwoFactor, enableTwoFactor, fetchMe, logout, setupTwoFactor } from '../../api/auth';
import { AppearanceSection } from '../../components/AppearanceSection';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Row, Screen } from '../../components/ui/Layout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { TextField } from '../../components/ui/TextField';
import { Body, Muted, Subheading } from '../../components/ui/Typography';
import { WEB_URL } from '../../config/env';
import { registerForPushNotifications } from '../../features/notifications/pushRegistration';
import { getApiErrorMessage } from '../../lib/apiError';
import { isTotpCode } from '../../lib/password';
import { useAuthStore } from '../../store/authStore';
import { spacing } from '../../theme/tokens';
import type { TwoFactorSetup } from '../../types/api';

function TwoFactorSection() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [disabling, setDisabling] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const enabled = user?.twoFactorEnabled ?? false;

  async function run(action: () => Promise<string | void>) {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const result = await action();
      if (typeof result === 'string') setMessage(result);
    } catch (err) {
      setError(getApiErrorMessage(err, 'L’opération a échoué.'));
    } finally {
      setBusy(false);
    }
  }

  const start = () => run(async () => setSetup(await setupTwoFactor()));

  const confirm = (mode: 'enable' | 'disable') => {
    if (!isTotpCode(code)) {
      setError('Le code comporte 6 chiffres.');
      return;
    }
    void run(async () => {
      const result = mode === 'enable' ? await enableTwoFactor(code) : await disableTwoFactor(code);
      setUser(await fetchMe());
      setSetup(null);
      setDisabling(false);
      setCode('');
      return result;
    });
  };

  const codeField = (
    <TextField
      label="Code à 6 chiffres"
      value={code}
      onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={6}
    />
  );

  return (
    <Card>
      <Row>
        <Subheading>Double authentification</Subheading>
        <StatusBadge
          label={enabled ? 'Activée' : 'Désactivée'}
          tone={enabled ? 'success' : 'warning'}
        />
      </Row>
      <Body>
        Un code temporaire (TOTP) généré par Google Authenticator, Microsoft Authenticator… est
        demandé à chaque connexion.
      </Body>
      {message ? <Banner tone="success" message={message} /> : null}
      {error ? <Banner tone="error" message={error} /> : null}
      <View style={styles.gap} />

      {!enabled && !setup ? (
        <Button
          label="Activer la double authentification"
          onPress={() => void start()}
          loading={busy}
        />
      ) : null}

      {!enabled && setup ? (
        <>
          <Body>1. Ajoutez le compte dans votre application d’authentification :</Body>
          <Button
            label="Ouvrir l’application d’authentification"
            variant="secondary"
            onPress={() => void Linking.openURL(setup.otpauthUrl)}
          />
          <Muted style={styles.center}>ou scannez ce QR code depuis un autre appareil</Muted>
          <Image
            source={{ uri: setup.qrCodeDataUrl }}
            style={styles.qr}
            accessibilityLabel="QR code de configuration de la double authentification"
          />
          <Muted>Clé secrète : {setup.secret}</Muted>
          <Button
            label="Copier la clé secrète"
            variant="ghost"
            onPress={() => {
              void Clipboard.setStringAsync(setup.secret);
              setMessage('Clé copiée dans le presse-papiers.');
            }}
          />
          <Body>2. Saisissez le code affiché pour confirmer :</Body>
          <View style={styles.gap} />
          {codeField}
          <Button label="Confirmer l’activation" onPress={() => confirm('enable')} loading={busy} />
        </>
      ) : null}

      {enabled && !disabling ? (
        <Button label="Désactiver" variant="secondary" onPress={() => setDisabling(true)} />
      ) : null}
      {enabled && disabling ? (
        <>
          {codeField}
          <Button
            label="Confirmer la désactivation"
            variant="danger"
            onPress={() => confirm('disable')}
            loading={busy}
          />
        </>
      ) : null}
    </Card>
  );
}

/** État des notifications ; si elles sont refusées, seuls les réglages du téléphone peuvent les rétablir. */
function NotificationsSection() {
  const [granted, setGranted] = useState<boolean | null>(null);
  const wasDenied = useRef(false);

  // Revenir des réglages du téléphone remet l'écran au premier plan : on relit l'autorisation.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Notifications.getPermissionsAsync()
        .then((p) => {
          if (cancelled) return;
          setGranted(p.granted);
          // Autorisées depuis les réglages : on inscrit l'appareil maintenant.
          if (p.granted && wasDenied.current) {
            registerForPushNotifications().catch(() => undefined);
          }
          wasDenied.current = !p.granted;
        })
        .catch(() => setGranted(null));
      return () => {
        cancelled = true;
      };
    }, []),
  );

  return (
    <Card>
      <Row>
        <Subheading>Notifications</Subheading>
        {granted !== null ? (
          <StatusBadge
            label={granted ? 'Activées' : 'Désactivées'}
            tone={granted ? 'success' : 'warning'}
          />
        ) : null}
      </Row>
      <Body>Nouveaux messages de votre bailleur, suivi de vos incidents et rappels de loyer.</Body>
      {granted === false ? (
        <Button
          label="Autoriser dans les réglages du téléphone"
          variant="secondary"
          onPress={() => void Linking.openSettings()}
          style={styles.top}
        />
      ) : null}
    </Card>
  );
}

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const [leaving, setLeaving] = useState(false);
  const openWeb = (path: string) => void Linking.openURL(`${WEB_URL}${path}`);

  return (
    <Screen>
      <Card>
        <Subheading>
          {user?.firstName} {user?.lastName}
        </Subheading>
        <Body>{user?.email}</Body>
      </Card>

      <TwoFactorSection />

      <NotificationsSection />

      <AppearanceSection />

      <Card>
        <Subheading>Informations légales</Subheading>
        <Button
          label="Conditions générales d’utilisation"
          variant="ghost"
          onPress={() => openWeb('/cgu')}
        />
        <Button
          label="Politique de confidentialité"
          variant="ghost"
          onPress={() => openWeb('/confidentialite')}
        />
        <Button label="Nous contacter" variant="ghost" onPress={() => openWeb('/contact')} />
        <Muted>
          Export et suppression de vos données (RGPD, articles 17 et 20) : rendez-vous dans les
          paramètres du compte sur le site web.
        </Muted>
      </Card>

      <Button
        label="Se déconnecter"
        variant="secondary"
        loading={leaving}
        onPress={() => {
          setLeaving(true);
          void logout().finally(() => setLeaving(false));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: spacing.sm },
  gap: { height: spacing.sm },
  qr: { width: 200, height: 200, alignSelf: 'center', marginVertical: spacing.sm },
  center: { textAlign: 'center', marginTop: spacing.sm },
});

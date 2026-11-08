import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { requestMagicLink, verifyMagicLink } from '../../api/auth';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Screen } from '../../components/ui/Layout';
import { TextField } from '../../components/ui/TextField';
import { Body, Subheading } from '../../components/ui/Typography';
import { getApiErrorMessage, isTwoFactorRequired } from '../../lib/apiError';
import { extractMagicLinkToken } from '../../lib/magicLink';
import { isTotpCode, isValidEmail } from '../../lib/password';

/**
 * Connexion sans mot de passe. Le lien reçu par e-mail ouvre cet écran avec
 * `?token=…` (lien profond) ; à défaut, on peut le coller à la main.
 */
export default function MagicLinkScreen() {
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [pasted, setPasted] = useState('');
  const [token, setToken] = useState<string | null>(params.token ?? null);
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const autoVerified = useRef(false);

  async function verify(value: string, twoFactorCode?: string) {
    setError(null);
    setBusy(true);
    try {
      await verifyMagicLink(value, twoFactorCode);
    } catch (err) {
      if (isTwoFactorRequired(err)) {
        setToken(value);
        setNeedsCode(true);
      } else {
        setError(getApiErrorMessage(err, 'Le lien magique est invalide ou a expiré.'));
      }
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (params.token && !autoVerified.current) {
      autoVerified.current = true;
      void verify(params.token);
    }
  }, [params.token]);

  async function sendLink() {
    setError(null);
    setInfo(null);
    if (!isValidEmail(email)) return setError('L’adresse e-mail n’est pas valide.');
    setBusy(true);
    try {
      setInfo(await requestMagicLink(email));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Le lien n’a pas pu être envoyé.'));
    } finally {
      setBusy(false);
    }
  }

  function submitPastedLink() {
    const extracted = extractMagicLinkToken(pasted);
    if (!extracted) return setError('Ce lien ne contient pas de jeton de connexion.');
    void verify(extracted);
  }

  if (needsCode && token) {
    return (
      <Screen>
        <Card>
          {error ? <Banner tone="error" message={error} /> : null}
          <Subheading>Double authentification</Subheading>
          <Body>Saisissez le code à 6 chiffres de votre application d’authentification.</Body>
          <View style={{ height: 12 }} />
          <TextField
            label="Code d’authentification"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
            autoFocus
          />
          <Button
            label="Valider"
            loading={busy}
            onPress={() => {
              if (!isTotpCode(code)) return setError('Le code comporte 6 chiffres.');
              void verify(token, code);
            }}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      {error ? <Banner tone="error" message={error} /> : null}
      {info ? <Banner tone="success" message={info} /> : null}
      <Card>
        <Subheading>1. Recevoir un lien</Subheading>
        <Body>Nous vous envoyons un lien de connexion valable quelques minutes.</Body>
        <View style={{ height: 12 }} />
        <TextField
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <Button label="Envoyer le lien" onPress={() => void sendLink()} loading={busy && !pasted} />
      </Card>
      <Card>
        <Subheading>2. Ouvrir le lien</Subheading>
        <Body>
          Touchez le lien depuis l’e-mail sur ce téléphone. S’il s’ouvre dans le navigateur,
          copiez-le et collez-le ici.
        </Body>
        <View style={{ height: 12 }} />
        <TextField
          label="Lien reçu par e-mail"
          value={pasted}
          onChangeText={setPasted}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://…/magic-link?token=…"
        />
        <Button
          label="Se connecter avec ce lien"
          variant="secondary"
          onPress={submitPastedLink}
          loading={busy && !!pasted}
        />
      </Card>
    </Screen>
  );
}

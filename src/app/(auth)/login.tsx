import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { login } from '../../api/auth';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Screen } from '../../components/ui/Layout';
import { TextField } from '../../components/ui/TextField';
import { Body } from '../../components/ui/Typography';
import { getApiErrorMessage, isTwoFactorRequired } from '../../lib/apiError';
import { isTotpCode, isValidEmail } from '../../lib/password';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export default function LoginScreen() {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError(null);
    if (!isValidEmail(email) || password.length === 0) {
      setError('Saisissez votre adresse e-mail et votre mot de passe.');
      return;
    }
    if (needsCode && !isTotpCode(code)) {
      setError('Le code d’authentification comporte 6 chiffres.');
      return;
    }
    setSubmitting(true);
    try {
      // La navigation suit le changement de session (garde du layout racine).
      await login({ email, password, twoFactorCode: needsCode ? code : undefined });
    } catch (err) {
      if (isTwoFactorRequired(err)) {
        setNeedsCode(true);
      } else {
        setError(getApiErrorMessage(err, 'Connexion impossible. Réessayez.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: theme.bgPage }]}>
      <Screen>
        <View style={styles.header}>
          <BrandLogo width={180} />
          <Body style={styles.tagline}>
            Votre logement, vos quittances et votre bailleur au même endroit.
          </Body>
        </View>

        <Card>
          {error ? <Banner tone="error" message={error} /> : null}
          <View style={styles.gap} />
          <TextField
            label="Adresse e-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
            editable={!needsCode}
          />
          <TextField
            label="Mot de passe"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType={needsCode ? 'next' : 'go'}
            onSubmitEditing={() => void submit()}
            editable={!needsCode}
          />
          {needsCode ? (
            <>
              <Banner
                tone="info"
                message="La double authentification est activée : saisissez le code à 6 chiffres affiché par votre application d’authentification."
              />
              <View style={styles.gap} />
              <TextField
                label="Code d’authentification"
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
                autoFocus
                onSubmitEditing={() => void submit()}
              />
            </>
          ) : null}
          <Button
            label={needsCode ? 'Valider le code' : 'Se connecter'}
            onPress={() => void submit()}
            loading={submitting}
            testID="login-submit"
          />
          {needsCode ? (
            <Button
              label="Changer de compte"
              variant="ghost"
              onPress={() => {
                setNeedsCode(false);
                setCode('');
                setError(null);
              }}
            />
          ) : null}
        </Card>

        <View style={styles.links}>
          <Button
            label="Recevoir un lien de connexion par e-mail"
            variant="secondary"
            onPress={() => router.push('/magic-link')}
          />
          <Button
            label="Mot de passe oublié ?"
            variant="ghost"
            onPress={() => router.push('/forgot-password')}
          />
          <Button
            label="Créer un compte"
            variant="ghost"
            onPress={() => router.push('/register')}
          />
        </View>
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { marginTop: spacing.xl, marginBottom: spacing.sm, gap: spacing.sm },
  tagline: { textAlign: 'center' },
  gap: { height: spacing.sm },
  links: { gap: spacing.sm },
});

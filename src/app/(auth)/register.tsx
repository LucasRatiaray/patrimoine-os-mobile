import { router } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';
import { signup } from '../../api/auth';
import { WEB_URL } from '../../config/env';
import { PasswordChecklist } from '../../components/PasswordChecklist';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Screen } from '../../components/ui/Layout';
import { TextField } from '../../components/ui/TextField';
import { Body, Heading } from '../../components/ui/Typography';
import { getApiErrorMessage } from '../../lib/apiError';
import { isStrongPassword, isValidEmail } from '../../lib/password';

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError(null);
    if (!firstName.trim() || !lastName.trim())
      return setError('Indiquez votre prénom et votre nom.');
    if (!isValidEmail(email)) return setError('L’adresse e-mail n’est pas valide.');
    if (!isStrongPassword(password))
      return setError('Le mot de passe ne respecte pas toutes les règles.');
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');

    setSubmitting(true);
    try {
      // L'app mobile est l'espace locataire : le compte est créé avec ce rôle.
      await signup({ firstName, lastName, email, password, role: 'TENANT' });
      setDone(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Inscription impossible. Réessayez.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <Screen>
        <Card>
          <Heading>Vérifiez votre boîte mail</Heading>
          <Body>
            Un e-mail de confirmation a été envoyé à {email.trim()}. Cliquez sur le lien qu’il
            contient, puis revenez vous connecter.
          </Body>
        </Card>
        <Button label="Retour à la connexion" onPress={() => router.replace('/login')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card>
        <Heading>Espace locataire</Heading>
        <Body>
          Utilisez l’adresse e-mail communiquée à votre bailleur : votre bail sera relié
          automatiquement à votre compte.
        </Body>
      </Card>
      <Card>
        {error ? <Banner tone="error" message={error} /> : null}
        <TextField
          label="Prénom"
          value={firstName}
          onChangeText={setFirstName}
          autoComplete="given-name"
          textContentType="givenName"
        />
        <TextField
          label="Nom"
          value={lastName}
          onChangeText={setLastName}
          autoComplete="family-name"
          textContentType="familyName"
        />
        <TextField
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextField
          label="Mot de passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <PasswordChecklist password={password} />
        <TextField
          label="Confirmer le mot de passe"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={() => void submit()}
        />
        <Body>
          En créant un compte, vous acceptez les conditions générales d’utilisation et la politique
          de confidentialité de PatrimoineOS.
        </Body>
        <Button
          label="Lire les CGU et la politique de confidentialité"
          variant="ghost"
          onPress={() => void Linking.openURL(`${WEB_URL}/cgu`)}
        />
        <Button label="Créer mon compte" onPress={() => void submit()} loading={submitting} />
      </Card>
    </Screen>
  );
}

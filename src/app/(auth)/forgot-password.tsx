import { useState } from 'react';
import { forgotPassword } from '../../api/auth';
import { Button } from '../../components/ui/Button';
import { Banner, Card, Screen } from '../../components/ui/Layout';
import { TextField } from '../../components/ui/TextField';
import { Body } from '../../components/ui/Typography';
import { getApiErrorMessage } from '../../lib/apiError';
import { isValidEmail } from '../../lib/password';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError(null);
    setMessage(null);
    if (!isValidEmail(email)) return setError('L’adresse e-mail n’est pas valide.');
    setSubmitting(true);
    try {
      setMessage(await forgotPassword(email));
    } catch (err) {
      setError(getApiErrorMessage(err, 'La demande n’a pas pu être envoyée.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Body>
          Saisissez l’adresse de votre compte : vous recevrez un lien pour choisir un nouveau mot de
          passe. Pour votre sécurité, il vous est aussi demandé de le changer tous les 60 jours.
        </Body>
      </Card>
      <Card>
        {message ? <Banner tone="success" message={message} /> : null}
        {error ? <Banner tone="error" message={error} /> : null}
        <TextField
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onSubmitEditing={() => void submit()}
        />
        <Button label="Envoyer le lien" onPress={() => void submit()} loading={submitting} />
      </Card>
    </Screen>
  );
}

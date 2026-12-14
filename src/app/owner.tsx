import { useState } from 'react';
import { logout } from '../api/auth';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card, Screen } from '../components/ui/Layout';
import { Body, Heading } from '../components/ui/Typography';
import { useAuthStore } from '../store/authStore';

/** Les comptes propriétaires gèrent leur patrimoine depuis le site web pour l'instant. */
export default function OwnerNoticeScreen() {
  const user = useAuthStore((s) => s.user);
  const [leaving, setLeaving] = useState(false);

  return (
    <Screen>
      <BrandLogo width={140} />
      <Card>
        <Heading>Bonjour {user?.firstName}</Heading>
        <Body>
          L’application mobile est dédiée aux locataires : quittances, signalement d’incidents et
          messagerie avec le bailleur. La gestion des biens, des baux et des loyers reste disponible
          sur le site web PatrimoineOS.
        </Body>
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

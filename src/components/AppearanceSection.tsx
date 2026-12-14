import { useThemeStore, type ThemePreference } from '../store/themeStore';
import { ChoiceGroup } from './ui/ChoiceGroup';
import { Card } from './ui/Layout';
import { Muted, Subheading } from './ui/Typography';

const OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'system', label: 'Comme le téléphone' },
];

/** Choix du thème, mémorisé sur l'appareil. Clair par défaut. */
export function AppearanceSection() {
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);

  return (
    <Card>
      <Subheading>Apparence</Subheading>
      <Muted>L’application s’affiche en clair, sauf si vous choisissez un autre thème.</Muted>
      <ChoiceGroup
        label="Thème"
        options={OPTIONS}
        value={preference}
        onChange={(value) => void setPreference(value)}
      />
    </Card>
  );
}

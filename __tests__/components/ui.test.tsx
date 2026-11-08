import { fireEvent, render, screen } from '@testing-library/react-native';
import { PasswordChecklist } from '../../src/components/PasswordChecklist';
import { Button } from '../../src/components/ui/Button';
import { ChoiceGroup } from '../../src/components/ui/ChoiceGroup';
import { TextField } from '../../src/components/ui/TextField';

describe('composants accessibles', () => {
  it('un bouton occupé est annoncé comme tel et ne répond plus', async () => {
    const onPress = jest.fn();
    await render(<Button label="Envoyer" onPress={onPress} loading />);
    const button = screen.getByRole('button', { name: 'Envoyer' });
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('un champ expose son libellé et annonce son erreur', async () => {
    await render(
      <TextField label="Titre" value="" onChangeText={jest.fn()} error="Titre trop court." />,
    );
    expect(screen.getByLabelText('Titre')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Titre trop court.');
  });

  it('le choix unique se comporte comme un groupe de boutons radio', async () => {
    const onChange = jest.fn();
    await render(
      <ChoiceGroup
        label="Urgence"
        value="faible"
        onChange={onChange}
        options={[
          { value: 'faible', label: 'Faible' },
          { value: 'haute', label: 'Haute' },
        ]}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Faible' }).props.accessibilityState).toMatchObject({
      checked: true,
    });
    await fireEvent.press(screen.getByRole('radio', { name: 'Haute' }));
    expect(onChange).toHaveBeenCalledWith('haute');
  });

  it('la liste des règles indique celles qui sont respectées', async () => {
    await render(<PasswordChecklist password="abc1" />);
    expect(screen.getByLabelText('Au moins une lettre : respecté')).toBeTruthy();
    expect(screen.getByLabelText('Au moins 12 caractères : non respecté')).toBeTruthy();
  });
});

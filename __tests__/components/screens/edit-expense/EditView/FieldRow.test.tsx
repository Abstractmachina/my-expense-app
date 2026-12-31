import { fireEvent, render, screen } from '@testing-library/react-native';

import FieldRow from '@/components/screens/edit-expense/EditView/FieldRow';

jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));

describe('FieldRow', () => {
  it('shows the field with its value and reports a tap', async () => {
    const onPress = jest.fn();
    await render(<FieldRow label="Date" value="22/12/2026" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: /Date.*22\/12\/2026/ }));
    expect(onPress).toHaveBeenCalled();
  });
});

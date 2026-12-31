import { fireEvent, render, screen } from '@testing-library/react-native';

import { EditViewContext, EditViewContextProps } from '@/components/screens/edit-expense/EditView/EditViewContext';
import SubmitButton from '@/components/screens/edit-expense/EditView/SubmitButton';

const show = (value: Partial<EditViewContextProps>) =>
  render(
    <EditViewContext.Provider value={value as EditViewContextProps}>
      <SubmitButton />
    </EditViewContext.Provider>,
  );

describe('SubmitButton', () => {
  it('saves the expense', async () => {
    const submit = jest.fn();
    await show({ submit });
    await fireEvent.press(screen.getByRole('button', { name: 'Save expense' }));
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('is disabled while saving', async () => {
    await show({ isSaving: true });
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  });
});

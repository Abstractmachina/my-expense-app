import { act, fireEvent, render, screen } from '@testing-library/react-native';

import AmountPanel, { parseAmount } from '@/components/screens/edit-expense/EditView/AmountPanel';
import {
  EditViewContext,
  EditViewContextProps,
} from '@/components/screens/edit-expense/EditView/EditViewContext';

/**
 * Renders the amount panel inside the edit-view context.
 *
 * @param {Partial<EditViewContextProps>} value - Context fields to override
 * @returns {ReturnType<typeof render>} The render result
 */
const renderWith = (value: Partial<EditViewContextProps>) =>
  render(
    <EditViewContext.Provider
      value={{ amount: null, setAmount: jest.fn(), ...value } as EditViewContextProps}
    >
      <AmountPanel />
    </EditViewContext.Provider>,
  );

describe('AmountPanel', () => {
  it('autofocuses the amount input when adding a new expense', async () => {
    await renderWith({ isNew: true });

    expect(screen.getByDisplayValue('').props.autoFocus).toBe(true);
  });

  it('does not autofocus the amount input when editing an existing expense', async () => {
    await renderWith({ isNew: false, amount: 12.5 });

    expect(screen.getByDisplayValue('12.5').props.autoFocus).toBeFalsy();
  });

  it('shows the existing amount when editing', async () => {
    await renderWith({ isNew: false, amount: 12.5 });

    expect(screen.getByDisplayValue('12.5')).toBeTruthy();
  });

  it('commits the amount while typing and tidies it on blur', async () => {
    const setAmount = jest.fn();
    await renderWith({ isNew: true, setAmount });

    await act(async () => fireEvent.changeText(screen.getByDisplayValue(''), '12.5'));
    // Tapping Save does not blur the input, so the amount must be there already.
    expect(setAmount).toHaveBeenLastCalledWith(12.5);

    await act(async () => fireEvent(screen.getByDisplayValue('12.5'), 'blur'));
    expect(screen.getByDisplayValue('12.50')).toBeTruthy();
  });

  it('reads typed text as an amount', () => {
    expect(['', '.', '12.', '.5', '0', '12.50'].map(parseAmount)).toEqual([null, null, 12, 0.5, 0, 12.5]);
  });

  it('ignores input with more than two decimals', async () => {
    await renderWith({ isNew: true });

    await act(async () => fireEvent.changeText(screen.getByDisplayValue(''), '1.234'));

    expect(screen.getByDisplayValue('')).toBeTruthy();
  });
});

import { fireEvent, render, screen } from '@testing-library/react-native';

import BrushBar from '@/components/screens/hours/BrushBar';

const category = (id: number, label: string, color: string) => ({ id, label, color, order: 0, updatedAt: '', createdAt: '' });

describe('BrushBar', () => {
  it('marks the current brush in its color and reports a new one', async () => {
    const setBrush = jest.fn();
    const categories = [category(1, 'PhD', '#3b82f6'), category(2, 'Coding', '#e86a1f')];
    await render(<BrushBar categories={categories} brush={2} setBrush={setBrush} />);

    expect(screen.getByRole('button', { name: 'Coding' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Coding' })).toHaveStyle({ backgroundColor: '#e86a1f' });
    expect(screen.getByRole('button', { name: 'PhD' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Erase' })).not.toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'PhD' }));
    expect(setBrush).toHaveBeenLastCalledWith(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Erase' }));
    expect(setBrush).toHaveBeenLastCalledWith(null);
  });
});

import { fireEvent, render, screen } from '@testing-library/react-native';

import BrushBar from '@/components/screens/hours/BrushBar';

describe('BrushBar', () => {
  it('marks the current brush and reports a new one', async () => {
    const setBrush = jest.fn();
    await render(<BrushBar brush="Coding" setBrush={setBrush} />);

    expect(screen.getByRole('button', { name: 'Coding' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'PhD' })).not.toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'PhD' }));
    expect(setBrush).toHaveBeenLastCalledWith('PhD');
    await fireEvent.press(screen.getByRole('button', { name: 'Erase' }));
    expect(setBrush).toHaveBeenLastCalledWith(null);
  });
});

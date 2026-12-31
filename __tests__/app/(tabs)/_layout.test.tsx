import { render, screen } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import { Text as MockText } from 'react-native';

import TabsLayout from '@/app/(tabs)/_layout';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
jest.mock('@/components/app-tabs', () => ({ __esModule: true, default: () => <MockText>Tabs</MockText> }));

describe('tabs layout', () => {
  it('waits for the fonts, but does not block if they fail', async () => {
    jest.mocked(useFonts).mockReturnValue([false, null]);
    await render(<TabsLayout />);
    expect(screen.toJSON()).toBeNull();
    jest.mocked(useFonts).mockReturnValue([false, new Error('missing')]);
    await screen.rerender(<TabsLayout />);
    expect(screen.getByText('Tabs')).toBeTruthy();
  });
});

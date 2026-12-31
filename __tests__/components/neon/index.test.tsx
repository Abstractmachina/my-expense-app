import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import ChoiceGrid from '@/components/neon/ChoiceGrid';
import CutButton from '@/components/neon/CutButton';
import Hatch from '@/components/neon/Hatch';
import IconButton from '@/components/neon/IconButton';
import NeonButton from '@/components/neon/NeonButton';
import NeonScreen from '@/components/neon/NeonScreen';
import NeonText from '@/components/neon/NeonText';
import NeonToaster from '@/components/neon/NeonToaster';
import Pager from '@/components/neon/Pager';
import Panel from '@/components/neon/Panel';
import Segmented from '@/components/neon/Segmented';
import Sheet from '@/components/neon/Sheet';
import Stepper from '@/components/neon/Stepper';
import { Toaster } from '@/components/rnr/sonner';

// lucide-react-native ships ES modules that Jest cannot load, so it is stubbed.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));
jest.mock('@/components/rnr/sonner', () => ({ Toaster: jest.fn(() => null) }));

const press = (label: string) => fireEvent.press(screen.getByRole('button', { name: label }));

describe('neon components', () => {
  it('NeonText, Panel and Hatch show their content', async () => {
    await render(
      <Panel hasBrackets>
        <Hatch color="#fff" />
        <NeonText font="mono">12</NeonText>
      </Panel>,
    );
    expect(screen.getByText('12')).toBeTruthy();
  });

  it('buttons report a press, unless disabled', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <NeonButton label="Plain" onPress={onPress} />
        <NeonButton label="Primary" isPrimary onPress={onPress} />
        <NeonButton label="Plain off" disabled onPress={onPress} />
        <CutButton label="Cut" onPress={onPress} />
        <IconButton icon={(() => null) as never} label="Icon" onPress={onPress} />
        <CutButton label="Cut off" disabled onPress={onPress} />
        <IconButton icon={(() => null) as never} label="Icon off" disabled onPress={onPress} />
      </>,
    );
    for (const label of ['Plain', 'Primary', 'Cut', 'Icon']) await press(label);
    expect(onPress).toHaveBeenCalledTimes(4);
    for (const label of ['Cut off', 'Icon off', 'Plain off']) await press(label);
    expect(onPress).toHaveBeenCalledTimes(4);
  });

  it('NeonToaster passes its id and position on', async () => {
    await render(<NeonToaster id="some" position="bottom-center" />);
    expect(jest.mocked(Toaster).mock.calls[0][0]).toMatchObject({ id: 'some', position: 'bottom-center', theme: 'dark' });
  });

  it('Pager only goes where there is something', async () => {
    const onNext = jest.fn();
    await render(<Pager title="Cycle 1" unit="cycle" onNext={onNext} />);
    expect(screen.getByRole('button', { name: 'Previous cycle' })).toBeDisabled();
    await press('Next cycle');
    expect(onNext).toHaveBeenCalled();
  });

  it('Segmented and ChoiceGrid mark the selected option and report others', async () => {
    const onChange = jest.fn();
    await render(
      <>
        <Segmented value={4} onChange={onChange} options={[{ value: 4, label: '4' }, { value: 5, label: '5' }, { value: 6, label: '6', disabled: true }]} />
        <ChoiceGrid columns={2} options={['Steep', 'Slab', 'Roof']} value="Slab" onChange={onChange} />
      </>,
    );
    expect(screen.getByRole('button', { name: '4' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Slab' })).toBeSelected();
    for (const label of ['5', '6', 'Roof']) await press(label);
    expect(onChange.mock.calls).toEqual([[5], ['Roof']]);
  });

  it('Stepper goes both ways', async () => {
    const [onLess, onMore] = [jest.fn(), jest.fn()];
    await render(<Stepper value="3 sets" lessLabel="Less" moreLabel="More" onLess={onLess} onMore={onMore} />);
    await press('Less');
    await press('More');
    expect([onLess, onMore].map((fn) => fn.mock.calls.length)).toEqual([1, 1]);
  });

  it('Sheet closes from its button and from outside', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet title="Pick one" onClose={onClose}>
        <Text>Content</Text>
      </Sheet>,
    );
    expect(screen.getByText('Content')).toBeTruthy();
    await press('Close');
    await fireEvent.press(screen.getByTestId('sheet-backdrop', { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('NeonScreen shows all its parts and goes back', async () => {
    const onBack = jest.fn();
    await render(
      <NeonScreen title="Day" subtitle="Cycle 1" onBack={onBack} actions={<Text>A</Text>} top={<Text>T</Text>} footer={<Text>F</Text>}>
        <Text>C</Text>
      </NeonScreen>,
    );
    for (const text of ['Day', 'Cycle 1', 'A', 'T', 'F', 'C']) expect(screen.getByText(text)).toBeTruthy();
    await press('Back');
    expect(onBack).toHaveBeenCalled();
  });
});

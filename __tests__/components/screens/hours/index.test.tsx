import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { usePanGesture } from 'react-native-gesture-handler';

import HoursScreen from '@/app/(tabs)/hours';
import { DaySlots } from '@/lib/types/hours';
import { emptyDay, fillSlots } from '@/util/hours/slots';

// lucide-react-native and rn-primitives ship ES modules that Jest cannot load, so they are stubbed.
jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));
jest.mock('@/components/rnr/sonner', () => ({ Toaster: () => null }));
jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
// Gestures need native code, so the test calls the pan callbacks itself.
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: jest.fn(),
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));

let store: Record<string, string>;

const savedDay = (dateKey: string): DaySlots => JSON.parse(store[`hours_${dateKey}`]);
const summaryOf = (day: DaySlots) => day.map((slot, i) => (slot ? `${i}:${slot}` : '')).filter(Boolean);

/**
 * Finds the callbacks a gesture got on the last render.
 *
 * @param testID - The gesture's test id.
 * @returns The gesture config.
 */
function gesture(testID: string) {
  // any: the tests pass only the event fields that are read
  return jest.mocked(usePanGesture).mock.calls.map(([config]) => config as any).findLast((config) => config.testID === testID);
}

/**
 * Drags the hour numbers.
 *
 * @param distances - How far down the finger is from its start, at each step.
 */
async function scroll(...distances: number[]) {
  await act(async () => gesture('scroll-gesture').onBegin({}));
  for (const translationY of distances) await act(async () => gesture('scroll-gesture').onUpdate({ translationY }));
}

/**
 * Drags over the grid, laid out as 400 x 440: a cell is 100 wide and 40 high, and the first row is 07:00.
 *
 * @param points - The touch positions, first to last.
 * @param release - Whether to lift the finger at the end.
 */
async function drag(points: { x: number; y: number }[], release = true) {
  const pan = () => gesture('paint-gesture');
  await act(async () => pan().onBegin(points[0]));
  for (const point of points.slice(1)) await act(async () => pan().onUpdate(point));
  if (release) await act(async () => pan().onFinalize());
}

/** Renders the screen and waits until today is loaded. */
async function renderScreen() {
  await render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } })}>
      <HoursScreen />
    </QueryClientProvider>,
  );
  await fireEvent(screen.getByTestId('day-grid'), 'layout', { nativeEvent: { layout: { width: 400, height: 440 } } });
}

describe('HoursScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Tuesday, 15:30. Only the date is faked, so queries still resolve.
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 15, 30), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] });
    store = {
      'hours_2026-12-22': JSON.stringify(fillSlots(emptyDay(), 36, 39, 'PhD')),
      'hours_2026-12-21': JSON.stringify(fillSlots(emptyDay(), 32, 39, 'Reading')),
    };
    jest.mocked(SecureStore.getItemAsync).mockImplementation(async (key) => store[key] ?? null);
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
      store[key] = value;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows today with its total, block labels and the current time', async () => {
    await renderScreen();

    expect(await screen.findByText('Today, Tue 22 Dec')).toBeTruthy();
    expect(await screen.findByText('1h 00m')).toBeTruthy();
    expect(screen.getByText('PhD 1h 00m', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('now-marker')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();
  });

  it('paints a drag, shows what it replaces, saves it and undoes it', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');

    // 09:30 to 10:30, over half of the PhD block.
    await drag([{ x: 250, y: 90 }, { x: 150, y: 130 }], false);
    expect(screen.getByText('09:30 to 10:30')).toBeTruthy();
    expect(screen.getByText('Coding 1h 00m, replaces 30m PhD')).toBeTruthy();
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();

    await drag([{ x: 250, y: 90 }, { x: 150, y: 130 }]);
    await waitFor(() =>
      expect(summaryOf(savedDay('2026-12-22'))).toEqual(['36:PhD', '37:PhD', '38:Coding', '39:Coding', '40:Coding', '41:Coding']),
    );
    expect(await screen.findByText('1h 30m')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(summaryOf(savedDay('2026-12-22'))).toHaveLength(4));
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('stops at the current time and ignores a drag that starts after it', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');

    await drag([{ x: 350, y: 330 }]);
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();

    // From 15:00 past the end of the grid.
    await drag([{ x: 10, y: 330 }, { x: 900, y: 900 }]);
    await waitFor(() => expect(summaryOf(savedDay('2026-12-22')).slice(4)).toEqual(['60:Coding', '61:Coding']));
  });

  it('paints one slot for screen readers', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');

    await fireEvent(screen.getByLabelText('11:00, empty'), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
    await waitFor(() => expect(savedDay('2026-12-22')[44]).toBe('Coding'));
  });

  it('erases', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');

    await fireEvent.press(screen.getByRole('button', { name: 'Erase' }));
    await drag([{ x: 10, y: 90 }, { x: 390, y: 90 }]);
    await waitFor(() => expect(summaryOf(savedDay('2026-12-22'))).toEqual([]));
  });

  it('opens other days', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));

    expect(await screen.findByText('Yesterday, Mon 21 Dec')).toBeTruthy();
    expect(await screen.findByText('2h 00m')).toBeTruthy();
    expect(screen.queryByTestId('now-marker')).toBeNull();
  });

  it('scrolls by dragging the hour numbers, without painting', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');
    const visible = () => screen.getByTestId('hour-column').props.accessibilityValue.text;
    expect(visible()).toBe('07:00 to 18:00');

    // A row is 40 high; the hours follow the finger, both ways within one drag.
    await scroll(85);
    expect(visible()).toBe('05:00 to 16:00');
    await scroll(120, 40);
    expect(visible()).toBe('04:00 to 15:00');

    await scroll(2000);
    expect(visible()).toBe('00:00 to 11:00');
    await scroll(-2000);
    expect(visible()).toBe('07:00 to 18:00');
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('paints the hours scrolled into view, up to midnight on past days', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
    await screen.findByText('2h 00m');

    await scroll(-2000);
    await drag([{ x: 350, y: 430 }]);
    await waitFor(() => expect(savedDay('2026-12-21')[95]).toBe('Coding'));
  });

  it('scrolls with screen reader actions', async () => {
    await renderScreen();
    const column = screen.getByTestId('hour-column');

    await fireEvent(column, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(screen.getByTestId('hour-column').props.accessibilityValue.text).toBe('06:00 to 17:00');
    await fireEvent(column, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByTestId('hour-column').props.accessibilityValue.text).toBe('07:00 to 18:00');
  });

  it('does not overwrite a day it cannot read', async () => {
    store['hours_2026-12-22'] = 'damaged';
    await renderScreen();

    expect(await screen.findByText('Could not read this day')).toBeTruthy();
    await drag([{ x: 10, y: 90 }, { x: 390, y: 90 }]);
    expect(store['hours_2026-12-22']).toBe('damaged');
  });

  it('sums up the week and filters by day', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Week' }));

    expect(await screen.findByText('This week, 21 to 27 Dec')).toBeTruthy();
    expect(await screen.findByText('3h 00m')).toBeTruthy();
    expect(screen.getByText('2h 00m a day on average, before today')).toBeTruthy();
    expect(screen.getByText('67%')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Wed 23 Dec, nothing yet' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Today, Tue 22 Dec, 1h 00m' }));
    expect(screen.getByText('100%')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show whole week' }));
    expect(screen.getByText('Whole week')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Previous week' }));
    expect(await screen.findByText('Last week, 14 to 20 Dec')).toBeTruthy();
    expect(screen.getByText('0m a day on average')).toBeTruthy();
  });

  describe('month view', () => {
    /** Opens the month view and waits for its data: 1h PhD today, 2h Reading yesterday. */
    async function openMonthView() {
      await renderScreen();
      await fireEvent.press(screen.getByRole('tab', { name: 'Month' }));
      await screen.findByText('3h 00m');
    }

    it('sums up the month and marks the days still to come', async () => {
      await openMonthView();

      expect(screen.getByText('December 2026')).toBeTruthy();
      // 2 hours over 21 days rounds to nothing.
      expect(screen.getByText('0m a day on average, before today')).toBeTruthy();
      expect(screen.getByText('Full height is 8 hours')).toBeTruthy();
      expect(screen.getByLabelText('Today, Tue 22 Dec, 1h 00m')).toBeEnabled();
      expect(screen.getByLabelText('Sun 20 Dec, nothing logged')).toBeTruthy();
      expect(screen.getByLabelText('Wed 23 Dec, still to come')).toBeDisabled();
      expect(screen.getByLabelText('Next month')).toBeDisabled();
    });

    it('filters by day', async () => {
      await openMonthView();

      await fireEvent.press(screen.getByLabelText('Today, Tue 22 Dec, 1h 00m'));
      expect(screen.getByText('Today, Tue 22 Dec, 1h 00m')).toBeTruthy();
      expect(screen.getByLabelText('Reading, 0m. Show only Reading')).toBeTruthy();

      await fireEvent.press(screen.getByLabelText('Today, Tue 22 Dec, 1h 00m'));
      expect(screen.getByText('Whole month')).toBeTruthy();
      expect(screen.getByLabelText('Reading, 2h 00m. Show only Reading')).toBeTruthy();
    });

    it('filters by category and shows all again', async () => {
      await openMonthView();
      expect(screen.getByTestId('segment-2026-12-22-PhD')).toBeTruthy();

      await fireEvent.press(screen.getByLabelText('Reading, 2h 00m. Show only Reading'));
      expect(screen.getByText('Only Reading')).toBeTruthy();
      expect(screen.queryByTestId('segment-2026-12-22-PhD')).toBeNull();
      expect(screen.getByTestId('segment-2026-12-21-Reading')).toBeTruthy();
      expect(screen.getByLabelText('Yesterday, Mon 21 Dec, 2h 00m of Reading')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: 'Show all' }));
      expect(screen.getByTestId('segment-2026-12-22-PhD')).toBeTruthy();
    });

    it('opens other months and scales to the longest day', async () => {
      store['hours_2026-11-30'] = JSON.stringify(fillSlots(emptyDay(), 0, 40, 'Admin'));
      await openMonthView();

      // November 2026 starts on a Sunday, so it takes six rows.
      await fireEvent.press(screen.getByLabelText('Previous month'));
      expect(await screen.findByText('Full height is 11 hours')).toBeTruthy();
      expect(screen.getByText('November 2026')).toBeTruthy();
      expect(screen.getByLabelText('Mon 30 Nov, 10h 15m')).toHaveStyle({ height: 52 });

      await fireEvent.press(screen.getByLabelText('Next month'));
      expect(screen.getByText('December 2026')).toBeTruthy();
    });
  });
});

import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { usePanGesture } from 'react-native-gesture-handler';

import HoursScreen from '@/app/(tabs)/hours';
import { createQueryClient } from '@/lib/queryClient';
import { DaySlots } from '@/lib/types/hours';
import { Hour, HourCategory } from '@/payload-types';
import { blocksToSlots, emptyDay, fillSlots, slotsToBlocks } from '@/util/hours/slots';

// lucide-react-native and rn-primitives ship ES modules that Jest cannot load, so they are stubbed.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));
jest.mock('sonner-native', () => ({}));
jest.mock('@/components/rnr/sonner', () => ({ Toaster: () => null }));
jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
// Gestures need native code, so the test calls the pan callbacks itself.
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: jest.fn(),
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(async () => 'secret-key') }));
jest.mock('expo-network', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({}));

const [CODING, PHD, READING, ADMIN] = [2, 1, 3, 4];
const category = (id: number, label: string, archived = false): HourCategory => ({
  id,
  label,
  color: '#3b82f6',
  order: 0,
  archived,
  updatedAt: '',
  createdAt: '',
});

/** What the fake backend holds. */
let store: Record<string, Hour['blocks']>;
let categories: HourCategory[];
let saves: string[];

const LABELS: Record<number, string> = { [CODING]: 'Coding', [PHD]: 'PhD', [READING]: 'Reading', [ADMIN]: 'Admin' };
const savedDay = (dateKey: string): DaySlots => blocksToSlots(store[dateKey] ?? []) ?? [];
const summaryOf = (day: DaySlots) => day.map((slot, i) => (slot ? `${i}:${LABELS[slot]}` : '')).filter(Boolean);

/** Answers like Payload: lists a month or the categories, and updates or creates a day. */
async function fakeBackend(url: string, { method, body }: { method: string; body?: string }) {
  const { pathname, searchParams } = new URL(url);
  const data = body && JSON.parse(body);
  let json: unknown;
  if (pathname === '/api/hourCategories') {
    json = { docs: categories };
  } else if (method === 'GET') {
    const from = searchParams.get('where[date][greater_than_equal]') ?? '';
    const to = searchParams.get('where[date][less_than_equal]') ?? '';
    json = { docs: Object.entries(store).filter(([date]) => date >= from && date <= to).map(([date, blocks]) => ({ date, blocks })) };
  } else {
    const date = data.date ?? searchParams.get('where[date][equals]');
    const exists = date in store;
    saves.push(`${method} ${date}`);
    if (exists || method === 'POST') store[date] = data.blocks;
    json = { docs: exists ? [{ date }] : [] };
  }
  return { ok: true, status: 200, json: async () => json };
}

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
 * Drags over the grid, laid out as 400 x 400: a cell is 100 wide and 40 high, and the first row is 07:00.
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
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } });
  await render(
    <QueryClientProvider client={client}>
      <HoursScreen />
    </QueryClientProvider>,
  );
  await fireEvent(screen.getByTestId('day-grid'), 'layout', { nativeEvent: { layout: { width: 400, height: 400 } } });
}

describe('HoursScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Tuesday, 15:30. Only the date is faked, so queries still resolve.
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 15, 30), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] });
    process.env.EXPO_PUBLIC_BACKEND_URL = 'https://payload.test';
    saves = [];
    categories = [category(CODING, 'Coding'), category(PHD, 'PhD'), category(READING, 'Reading'), category(ADMIN, 'Admin')];
    store = {
      '2026-12-22': slotsToBlocks(fillSlots(emptyDay(), 36, 39, PHD)),
      '2026-12-21': slotsToBlocks(fillSlots(emptyDay(), 32, 39, READING)),
    };
    global.fetch = jest.fn(fakeBackend) as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.useRealTimers();
    onlineManager.setOnline(true);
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
    expect(saves).toEqual([]);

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
    expect(saves).toEqual([]);

    // From 15:00 past the end of the grid.
    await drag([{ x: 10, y: 330 }, { x: 900, y: 900 }]);
    await waitFor(() => expect(summaryOf(savedDay('2026-12-22')).slice(4)).toEqual(['60:Coding', '61:Coding']));
  });

  it('paints one slot for screen readers', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');

    await fireEvent(screen.getByLabelText('11:00, empty'), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
    await waitFor(() => expect(savedDay('2026-12-22')[44]).toBe(CODING));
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
    expect(visible()).toBe('07:00 to 17:00');

    // A row is 40 high; the hours follow the finger, both ways within one drag.
    await scroll(85);
    expect(visible()).toBe('05:00 to 15:00');
    await scroll(120, 40);
    expect(visible()).toBe('04:00 to 14:00');

    await scroll(2000);
    expect(visible()).toBe('00:00 to 10:00');
    await scroll(-2000);
    expect(visible()).toBe('07:00 to 17:00');
    expect(saves).toEqual([]);
  });

  it('scrolls with the Earlier and Later buttons, within the day', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');
    const visible = () => screen.getByTestId('hour-column').props.accessibilityValue.text;
    // Today stops one hour past the current one.
    expect(screen.getByRole('button', { name: 'Later' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Earlier' }));
    expect(visible()).toBe('03:00 to 13:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Earlier' }));
    expect(visible()).toBe('00:00 to 10:00');
    expect(screen.getByRole('button', { name: 'Earlier' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Later' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Later' }));
    expect(visible()).toBe('07:00 to 17:00');
  });

  it('paints the hours scrolled into view, up to midnight on past days', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
    await screen.findByText('2h 00m');

    await scroll(-2000);
    await drag([{ x: 350, y: 390 }]);
    await waitFor(() => expect(savedDay('2026-12-21')[95]).toBe(CODING));
  });

  it('scrolls with screen reader actions', async () => {
    await renderScreen();
    const column = screen.getByTestId('hour-column');

    await fireEvent(column, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(screen.getByTestId('hour-column').props.accessibilityValue.text).toBe('06:00 to 16:00');
    await fireEvent(column, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByTestId('hour-column').props.accessibilityValue.text).toBe('07:00 to 17:00');
  });

  it('does not overwrite a day it cannot read', async () => {
    const odd = [{ start: 545, end: 600, category: PHD }];
    store['2026-12-22'] = odd;
    await renderScreen();

    expect(await screen.findByText('Could not read this day')).toBeTruthy();
    await drag([{ x: 10, y: 90 }, { x: 390, y: 90 }]);
    expect(store['2026-12-22']).toBe(odd);
    expect(saves).toEqual([]);
  });

  it('creates a day that has nothing logged yet', async () => {
    await renderScreen();
    await fireEvent.press(await screen.findByRole('button', { name: 'Previous day' }));
    await screen.findByText('2h 00m');
    await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
    await drag([{ x: 10, y: 90 }]);
    await waitFor(() => expect(summaryOf(savedDay('2026-12-20'))).toEqual(['36:Coding']));
    expect(saves).toEqual(['PATCH 2026-12-20', 'POST 2026-12-20']);
  });

  it('keeps strokes painted offline and sends them once online', async () => {
    await renderScreen();
    await screen.findByText('1h 00m');

    await act(async () => onlineManager.setOnline(false));
    await drag([{ x: 10, y: 170 }]);
    await drag([{ x: 110, y: 170 }]);
    expect(await screen.findByText('1h 30m')).toBeTruthy();
    expect(screen.getByText('Saved on this phone, not sent yet')).toBeTruthy();
    expect(saves).toEqual([]);

    await act(async () => onlineManager.setOnline(true));
    await waitFor(() => expect(summaryOf(savedDay('2026-12-22')).slice(4)).toEqual(['44:Coding', '45:Coding']));
    await waitFor(() => expect(screen.queryByText('Saved on this phone, not sent yet')).toBeNull());
  });

  it('cannot paint offline in a month that was never loaded', async () => {
    onlineManager.setOnline(false);
    await renderScreen();
    expect(await screen.findByText('Offline, this month is not loaded yet')).toBeTruthy();
    await drag([{ x: 10, y: 170 }]);
    await act(async () => onlineManager.setOnline(true));
    expect(await screen.findByText('1h 00m')).toBeTruthy();
    expect(saves).toEqual([]);
  });

  it('does not offer archived categories, but still counts and names their hours', async () => {
    categories = [category(CODING, 'Coding'), category(PHD, 'PhD', true), category(ADMIN, 'Admin', true)];
    await renderScreen();
    expect(await screen.findByText('PhD 1h 00m', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'PhD' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Week' }));
    expect(await screen.findByText('PhD')).toBeTruthy();
    expect(screen.queryByText('Admin')).toBeNull();
  });

  it('asks for a category when there is none', async () => {
    categories = [];
    await renderScreen();
    expect(await screen.findByText('Add a category in the admin panel first')).toBeTruthy();
    await drag([{ x: 10, y: 170 }]);
    expect(saves).toEqual([]);
  });

  it('sums up the week and filters by day', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Week' }));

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
      await fireEvent.press(screen.getByRole('button', { name: 'Month' }));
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
      store['2026-11-30'] = slotsToBlocks(fillSlots(emptyDay(), 0, 40, ADMIN));
      await openMonthView();

      // November 2026 starts on a Sunday, so it takes six rows.
      await fireEvent.press(screen.getByLabelText('Previous month'));
      expect(await screen.findByText('Full height is 11 hours')).toBeTruthy();
      expect(screen.getByText('November 2026')).toBeTruthy();
      expect(screen.getByLabelText('Mon 30 Nov, 10h 15m')).toHaveStyle({ height: 50 });

      await fireEvent.press(screen.getByLabelText('Next month'));
      expect(screen.getByText('December 2026')).toBeTruthy();
    });
  });
});

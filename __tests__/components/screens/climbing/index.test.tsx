import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ReactElement } from 'react';
import { Dimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';

import { sendMessage } from '@/components/informative/sendMessage';
import ClimbingGate from '@/components/screens/climbing/ClimbingGate';
import DayScreen from '@/components/screens/climbing/day';
import ExercisesScreen from '@/components/screens/climbing/exercises';
import GoalScreen from '@/components/screens/climbing/goal';
import OverviewScreen from '@/components/screens/climbing/overview';
import PlanScreen from '@/components/screens/climbing/plan';
import SeasonScreen from '@/components/screens/climbing/season';
import { fetchClimbing } from '@/lib/fetchers/climbingFetchers';
import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { climbingOptions } from '@/lib/queries/climbingQueries';
import { ClimbingData } from '@/lib/types/climbing';
import { EMPTY_CLIMBING } from '@/util/climbing/changes';

// lucide-react-native ships ES modules that Jest cannot load, so it is stubbed.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));
jest.mock('sonner-native', () => ({ toast: { dismiss: jest.fn() } }));
jest.mock('@/components/informative/sendMessage', () => ({ sendMessage: jest.fn() }));
// Gestures need native code, so the test calls the pan callbacks itself.
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: jest.fn(),
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => ({
  __esModule: true,
  default: ({ children, renderRightActions }: { children: React.ReactNode; renderRightActions: () => React.ReactNode }) => (
    <>
      {children}
      {renderRightActions()}
    </>
  ),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/lib/fetchers/climbingFetchers', () => ({ fetchClimbing: jest.fn() }));
jest.mock('@/lib/serverActions/climbingActions', () => ({ saveClimbing: jest.fn(async () => undefined) }));

const TODAY = '2026-12-22';
let mockToday = TODAY;
jest.mock('@/hooks/use-today', () => ({ useToday: () => mockToday }));

let client: QueryClient;
const current = () => client.getQueryData(climbingOptions.queryKey) as ClimbingData;

/**
 * Renders a screen over the sample data.
 *
 * @param element - The screen.
 * @param data - Other data, or null if nothing is loaded yet.
 */
async function show(element: ReactElement, data: ClimbingData | null = createClimbingSample(TODAY)) {
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: false }, mutations: { gcTime: Infinity } },
  });
  if (data) client.setQueryData(climbingOptions.queryKey, data);
  await render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

/** Presses the first button with this name. */
const press = (name: string | RegExp, role = 'button') => fireEvent.press(screen.getAllByRole(role as 'button', { name })[0]);

beforeEach(() => {
  mockToday = TODAY;
  jest.clearAllMocks();
});

describe('climbing gate', () => {
  it('shows the screens only once the data is there, and can try again', async () => {
    jest.mocked(fetchClimbing).mockRejectedValueOnce(new Error('down')).mockResolvedValue(EMPTY_CLIMBING);
    await show(<ClimbingGate><GoalScreen onBack={jest.fn()} /></ClimbingGate>, null);
    await waitFor(() => expect(screen.getByText('Could not load your training.')).toBeTruthy());
    expect(screen.queryByText('Projects')).toBeNull();
    await press('Try again');
    await waitFor(() => expect(screen.getByText('Projects')).toBeTruthy());
  });

  it('says so when offline', async () => {
    onlineManager.setOnline(false);
    await show(<ClimbingGate><></></ClimbingGate>, null);
    expect(screen.getByText('Offline, and your training is not loaded yet.')).toBeTruthy();
    await act(async () => onlineManager.setOnline(true));
  });
});

describe('overview', () => {
  const handlers = {
    onCycle: jest.fn(), onOpenDay: jest.fn(), onOpenPlan: jest.fn(), onOpenExercises: jest.fn(), onOpenGoal: jest.fn(), onOpenSeason: jest.fn(),
  };

  /** Finds the pan callbacks of the last render. */
  // any: the tests pass only the event fields that are read
  const pan = () => jest.mocked(usePanGesture).mock.calls.at(-1)?.[0] as any;
  /** The middle of a day: the grid is 394 wide, so a day is 40 wide and 44 high. */
  const at = (round: number, day: number) => ({ x: 34 + day * 40 + 20, y: round * 44 + 22 });

  /** Holds a day and drags it over others. */
  async function drag(points: { x: number; y: number }[], canceled = false) {
    await fireEvent(screen.getByTestId('cycle-grid'), 'layout', { nativeEvent: { layout: { width: 394 } } });
    await act(async () => pan().onActivate(points[0]));
    for (const point of points.slice(1)) await act(async () => pan().onUpdate(point));
    await act(async () => pan().onFinalize({ ...points.at(-1), canceled }));
  }

  it('sums up the running cycle and leads everywhere', async () => {
    await show(<OverviewScreen {...handlers} />);
    for (const text of ['Cycle 7, 30 Nov to 22 Jan', 'Round 3 of 6', '13 sessions done, 1 missed', '2.5']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    await press(/^Tue 22 Dec, today, Strength planned/);
    expect(handlers.onOpenDay).toHaveBeenCalledWith(TODAY);
    await press('Exercises');
    expect(handlers.onOpenExercises).toHaveBeenCalledWith(7);
    await press('Previous cycle');
    expect(handlers.onCycle).toHaveBeenCalledWith(6);
  });

  it('moves a held day where it is dropped', async () => {
    await show(<OverviewScreen {...handlers} />);
    await drag([at(2, 6), at(2, 7)]);
    expect(current().cycles[7].planned['2026-12-24']).toBeUndefined();
    expect(current().cycles[7].planned['2026-12-25']).toBe('power');
    expect(sendMessage).toHaveBeenCalled();
    expect(handlers.onOpenDay).not.toHaveBeenCalled();
  });

  it('moves nothing when the drag is cancelled or dropped outside', async () => {
    await show(<OverviewScreen {...handlers} />);
    const before = current();
    await drag([at(2, 6), at(2, 7)], true);
    await drag([at(2, 6), { x: -20, y: 900 }]);
    expect(current()).toBe(before);
    expect(handlers.onOpenDay).not.toHaveBeenCalled();
  });

  it('opens the day after a slow tap', async () => {
    await show(<OverviewScreen {...handlers} />);
    await drag([at(2, 5)]);
    expect(handlers.onOpenDay).toHaveBeenCalledWith('2026-12-23');
  });

  it('offers to plan when there is no cycle', async () => {
    await show(<OverviewScreen {...handlers} />, EMPTY_CLIMBING);
    await press('Plan the first cycle');
    expect(handlers.onOpenPlan).toHaveBeenCalled();
  });

  it('allows an outdoor day in the rest week', async () => {
    mockToday = '2027-01-25';
    await show(<OverviewScreen {...handlers} />);
    expect(screen.getByText(/^Rest week. The next cycle can start on Sat 30 Jan/)).toBeTruthy();
    await press('Log an outdoor day');
    expect(current().sessions['2027-01-25'].type).toBe('outdoor');
    expect(handlers.onOpenDay).toHaveBeenCalledWith('2027-01-25');
  });
});

describe('day', () => {
  const session = () => current().sessions[TODAY];
  const showDay = async (date = TODAY) => {
    const onBack = jest.fn();
    const onOpenDay = jest.fn();
    await show(<DayScreen date={date} onOpenDay={onOpenDay} onBack={onBack} />);
    return { onBack, onOpenDay };
  };

  it('ticks, selects and corrects sets', async () => {
    await showDay();
    const set = (n: number) => press(new RegExp(`^Set ${n},`), 'checkbox');
    await set(4);
    expect(session().exercises[0].sets.map(({ done }) => done)).toEqual([true, true, true, true, false]);
    // The first tap on a ticked set selects it, the second takes the tick away.
    await set(1);
    expect(session().exercises[0].sets[0].done).toBe(true);
    await set(1);
    expect(session().exercises[0].sets[0].done).toBe(false);
    await press('1 kg heavier');
    expect(session().exercises[0].sets[0].kg).toBe(16);
  });

  it('closes and opens exercises by their label, one at a time', async () => {
    await showDay();
    const before = session();
    const sets = () => screen.queryAllByRole('checkbox', { name: /^Set / }).length;
    expect(sets()).toBe(5);
    await press(/^Max hangs, Last time/);
    expect(sets()).toBe(0);
    await press(/^Deadlift, 0 of 4/);
    expect(sets()).toBe(4);
    await press(/^Max hangs, 3 of 5/);
    expect(sets()).toBe(5);
    expect(screen.getByRole('checkbox', { name: /^Set 3,/ })).toBeSelected();
    expect(session()).toBe(before);
  });

  it('removes and adds exercises', async () => {
    await showDay();
    await press('Delete Deadlift from this session');
    expect(session().exercises.map(({ name }) => name)).toEqual(['Max hangs', 'Weighted pull-up', 'Core']);
    expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({ message: 'Removed Deadlift' }));

    await press('Add exercise');
    await press('Lock-offs');
    expect(session().exercises.at(-1)?.name).toBe('Lock-offs');
    await press('Add exercise');
    await fireEvent.changeText(screen.getByLabelText('Your own exercise'), ' Rows ');
    await press('Add');
    expect(session().exercises.at(-1)?.name).toBe('Rows');
  });

  it('finishes only with a fitness score', async () => {
    const { onBack } = await showDay();
    expect(screen.getByRole('button', { name: 'Rate your fitness to finish' })).toBeDisabled();
    await press('4, Good');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Finish session' })).toBeTruthy());
    await press('Finish session');
    expect(session()).toMatchObject({ fitness: 4, finished: true });
    expect(onBack).toHaveBeenCalled();
  });

  it('saves a comment when the screen is left while typing', async () => {
    await showDay();
    await fireEvent.changeText(screen.getByLabelText('Comments'), 'Good skin');
    await act(async () => screen.unmount());
    expect(session().comment).toBe('Good skin');
  });

  it('starts a session on a rest day', async () => {
    await showDay('2026-12-21');
    await press('Free');
    expect(current().sessions['2026-12-21'].type).toBe('free');
  });

  it('logs climbs on an outdoor day', async () => {
    await showDay('2026-12-12');
    await press('Log a climb');
    await fireEvent.changeText(screen.getByLabelText('Name of the boulder'), 'Slab');
    await press('Save');
    const climb = Object.values(current().climbs).find(({ name }) => name === 'Slab');
    expect(climb).toMatchObject({ sent: true, days: [{ date: '2026-12-12', sent: true }] });
  });

  it('only shows the plan of days to come, and moves them', async () => {
    const { onOpenDay } = await showDay('2026-12-24');
    expect(screen.getByRole('button', { name: 'Strength' })).toBeDisabled();
    expect(screen.queryByText('How fit did you feel?')).toBeNull();
    await press('Move day');
    await press('Fri 25 Dec, rest day');
    expect(current().cycles[7].planned['2026-12-25']).toBe('power');
    expect(onOpenDay).toHaveBeenCalledWith('2026-12-25');
  });
});

describe('plan', () => {
  it('changes nothing until it is saved, then only the picked cycle', async () => {
    const onSaved = jest.fn();
    await show(<PlanScreen onSaved={onSaved} onBack={jest.fn()} />);
    const before = current();
    await press('Cycle 8');
    await press('5 rounds');
    await press('One day longer');
    await press('Rest');
    await press(/^Day 3, Power/);
    await press('Strength');
    await press(/^Skill first/);
    await press('Hip movement');
    await press(/^Max hangs/);
    await press('One more set');
    await press('Max hangs, Starting target');
    expect(screen.queryByRole('button', { name: 'One more set' })).toBeNull();
    await press('Easy last round, half the sets', 'switch');
    expect(current()).toBe(before);

    await press(/^Save plan, 4 sessions a round/);
    const cycle = current().cycles[8];
    expect(cycle).toMatchObject({ rounds: 5, skillFocus: 'Hip movement', easyLastRound: false, start: '2027-01-30' });
    expect(cycle.roundDays).toHaveLength(10);
    expect(cycle.roundDays[2]).toBeNull();
    expect(cycle.exercises.strength[0].sets).toBe(6);
    expect(current().cycles[7]).toBe(before.cycles[7]);
    expect(onSaved).toHaveBeenCalledWith(8);
  });

  it('only allows start days after a week of rest', async () => {
    await show(<PlanScreen cycleNumber={8} onSaved={jest.fn()} onBack={jest.fn()} />);
    await press(/^Starts Sat 30 Jan/);
    expect(screen.getByRole('button', { name: 'Fri 29 Jan' })).toBeDisabled();
    await press('Sun 31 Jan');
    expect(screen.getByText('Starts Sun 31 Jan')).toBeTruthy();
  });

  it('plans the first cycle', async () => {
    await show(<PlanScreen onSaved={jest.fn()} onBack={jest.fn()} />, EMPTY_CLIMBING);
    await press(/^Save plan/);
    expect(current().cycles[1].number).toBe(1);
  });
});

describe('goal', () => {
  it('shows the pyramid and logs another day on a project', async () => {
    await show(<GoalScreen onBack={jest.fn()} />);
    expect(screen.getByLabelText('7A, 7 of 7 sent')).toBeTruthy();
    await press(/^7BExample project|Example project/);
    await press('Not yet');
    await press('Head');
    await press('Save');
    expect(current().climbs['project-1'].days.at(-1)).toEqual({ date: TODAY, sent: false, stoppedBy: 'Head' });
  });
});

describe('exercises', () => {
  it('opens sessions, collapses, expands a round and changes a target', async () => {
    const onOpenDay = jest.fn();
    await show(<ExercisesScreen onCycle={jest.fn()} onOpenDay={onOpenDay} onBack={jest.fn()} />);
    await press('Open, Mon 30 Nov, Test');
    expect(onOpenDay).toHaveBeenCalledWith('2026-11-30');

    await press(/^Collapse/);
    await press('Expand round 3, running now');
    // Round 1 and 2 have six sessions each, and a column for the counts.
    expect(screen.getByTestId('exercise-table').props.contentOffset.x).toBe(14 * 18);

    await press(/^Max hangs/);
    await press('Once more a round');
    expect(current().cycles[7].targets['Max hangs']).toBe(3);
  });

  it('works without a cycle', async () => {
    await show(<ExercisesScreen onCycle={jest.fn()} onOpenDay={jest.fn()} onBack={jest.fn()} />, EMPTY_CLIMBING);
    expect(screen.getByText(/once a cycle is planned/)).toBeTruthy();
  });
});

describe('season', () => {
  it('looks closer at a cycle and opens it', async () => {
    const onOpenCycle = jest.fn();
    await show(<SeasonScreen onOpenCycle={onOpenCycle} onBack={jest.fn()} />);
    expect(screen.getByText('156 sessions, 91% of the plan')).toBeTruthy();
    await press('Cycle 5');
    expect(screen.getByText('26 sessions, 96% of the plan')).toBeTruthy();
    await press('Open cycle 5');
    expect(onOpenCycle).toHaveBeenCalledWith(5);
  });

  it('picks a cycle by its band', async () => {
    await show(<SeasonScreen onOpenCycle={jest.fn()} onBack={jest.fn()} />);
    // 10 September is in cycle 5.
    const { width } = Dimensions.get('window');
    await fireEvent.press(screen.getByTestId('month-9', { includeHiddenElements: true }), {
      nativeEvent: { locationX: 30 + ((Math.min(width, 430) - 70) / 31) * 9.5 },
    });
    expect(screen.getByText(/^Cycle 5, /)).toBeTruthy();
  });

  it('says so when a year has nothing', async () => {
    await show(<SeasonScreen onOpenCycle={jest.fn()} onBack={jest.fn()} />, EMPTY_CLIMBING);
    expect(screen.getByText(/No cycle starts in this year yet/)).toBeTruthy();
  });
});

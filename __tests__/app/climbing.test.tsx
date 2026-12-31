import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactElement } from 'react';

import ClimbingLayout from '@/app/(tabs)/climbing/_layout';
import ClimbingRoute from '@/app/(tabs)/climbing';
import DayRoute from '@/app/(tabs)/climbing/day/[date]';
import ExercisesRoute from '@/app/(tabs)/climbing/exercises';
import GoalRoute from '@/app/(tabs)/climbing/goal';
import PlanRoute from '@/app/(tabs)/climbing/plan';
import SeasonRoute from '@/app/(tabs)/climbing/season';
import { createClimbingSample } from '@/lib/mocks/climbingSample';
import { climbingOptions } from '@/lib/queries/climbingQueries';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));
jest.mock('@/components/rnr/sonner', () => ({ Toaster: () => null }));
jest.mock('sonner-native', () => ({ toast: Object.assign(jest.fn(), { dismiss: jest.fn() }) }));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: jest.fn(),
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(), getItem: jest.fn() }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/lib/serverActions/climbingActions', () => ({ saveClimbing: jest.fn(async () => undefined) }));
jest.mock('@/hooks/use-today', () => ({ useToday: () => '2026-12-22' }));

const mockRouter = {
  push: jest.fn(), setParams: jest.fn(), dismissTo: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true),
};
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  Stack: () => null,
  DarkTheme: {},
  DefaultTheme: {},
}));

/** Renders a route over the sample data. */
async function show(element: ReactElement, params: Record<string, string> = {}) {
  mockParams = params;
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  client.setQueryData(climbingOptions.queryKey, createClimbingSample('2026-12-22'));
  await render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}
const press = (name: string | RegExp) => fireEvent.press(screen.getAllByRole('button', { name })[0]);

describe('climbing routes', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens every screen from the overview', async () => {
    await show(<><ClimbingLayout /><ClimbingRoute /></>);
    for (const name of [/, today,/, 'Plan', 'Exercises', /^Goal 8A/, /^Season/, 'Previous cycle']) await press(name);
    expect(mockRouter.push.mock.calls.map(([to]) => to)).toEqual([
      { pathname: '/climbing/day/[date]', params: { date: '2026-12-22' } },
      { pathname: '/climbing/plan', params: { cycle: 7 } },
      { pathname: '/climbing/exercises', params: { cycle: 7 } },
      '/climbing/goal',
      '/climbing/season',
    ]);
    expect(mockRouter.setParams).toHaveBeenCalledWith({ cycle: '6' });
  });

  it('returns to the overview, with the cycle that was looked at', async () => {
    const routes: [ReactElement, unknown][] = [
      [<PlanRoute key="plan" />, '/climbing'],
      [<GoalRoute key="goal" />, '/climbing'],
      [<SeasonRoute key="season" />, '/climbing'],
      [<ExercisesRoute key="exercises" />, { pathname: '/climbing', params: { cycle: '5' } }],
    ];
    for (const [route, target] of routes) {
      await show(route, { cycle: '5' });
      await press('Back');
      expect(mockRouter.dismissTo).toHaveBeenLastCalledWith(target);
      await act(async () => screen.unmount());
    }
  });

  it('switches days in place and goes back to where it came from', async () => {
    await show(<DayRoute />, { date: '2026-12-22' });
    await press('Next day');
    expect(mockRouter.setParams).toHaveBeenCalledWith({ date: '2026-12-23' });
    await press('Back');
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

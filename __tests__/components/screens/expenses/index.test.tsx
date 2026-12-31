import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import ExpensesScreen from '@/components/screens/expenses';
import { fetchExpenses } from '@/lib/fetchers/expensesFetchers';
import { fetchExpenseTags } from '@/lib/fetchers/expenseTagFetchers';

// lucide-react-native ships ES modules that Jest cannot load, so it is stubbed.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/rnr/icon', () => ({ Icon: () => null }));
jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('@/lib/fetchers/expensesFetchers', () => ({ fetchExpenses: jest.fn() }));
jest.mock('@/lib/fetchers/expenseTagFetchers', () => ({ fetchExpenseTags: jest.fn() }));

const TAGS = [
  { id: 't1', name: 'Groceries', category: ['personalRecurring'] },
  { id: 't2', name: 'Laptop', category: ['business'] },
];
const expense = (id: string, day: number, amount: number, category: string, tag?: unknown, comment?: string) => ({
  id,
  date: new Date(2026, 11, day, 12).toISOString(),
  amount,
  category,
  tag,
  comment,
});

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

/** Renders the screen with its own query client. */
async function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={client}>
      <ExpensesScreen />
    </QueryClientProvider>,
  );
}

describe('ExpensesScreen', () => {
  const push = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 15, 30), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] });
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.mocked(fetchExpenseTags).mockResolvedValue(TAGS as never);
    jest.mocked(fetchExpenses).mockResolvedValue([
      expense('a', 22, 20.5, 'personalRecurring', 't1', 'Weekly shop'),
      expense('b', 21, 1000, 'business', TAGS[1]),
      // Neither its tag nor its category is known.
      expense('c', 21, 1, 'somethingNew'),
    ] as never);
  });

  afterEach(() => jest.useRealTimers());

  it('lists the month by day, with its total, and opens an expense', async () => {
    await show();
    expect(await screen.findByText('€1021.50')).toBeTruthy();
    expect(screen.getByText('Today 22.12')).toBeTruthy();
    expect(screen.getByText('€1001.00')).toBeTruthy();
    expect(screen.getByText('SomethingNew')).toBeTruthy();

    await press(/Groceries.*Weekly shop.*20\.50/);
    expect(push).toHaveBeenCalledWith({ pathname: '/edit-expense', params: { id: 'a' } });
  });

  it('lists the month by category, the largest first', async () => {
    await show();
    await screen.findByText('Today 22.12');
    await press('By category');
    expect(screen.getAllByRole('header').map(({ props }) => props.children)).toEqual([
      'Expenses',
      'Business',
      'Personal Recurring',
      'SomethingNew',
    ]);
  });

  it('opens other months, up to the current one', async () => {
    await show();
    await screen.findByText('Today 22.12');
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();

    jest.mocked(fetchExpenses).mockResolvedValue([]);
    await press('Previous month');
    expect(await screen.findByText('No expenses this month.')).toBeTruthy();
    expect(screen.getByText('November 2026')).toBeTruthy();
    expect(fetchExpenses).toHaveBeenLastCalledWith({ year: 2026, month: 10 });
  });

  it('says when loading failed and tries again', async () => {
    jest.mocked(fetchExpenses).mockRejectedValueOnce(new Error('down'));
    await show();
    expect(await screen.findByText('Could not load your expenses.')).toBeTruthy();
    await press('Try again');
    expect(await screen.findByText('€1021.50')).toBeTruthy();
  });

  it('says that a batch change is not possible yet', async () => {
    await show();
    await screen.findByText('Today 22.12');
    await press('Batch');
    expect(screen.getByRole('button', { name: 'Change category' })).toBeDisabled();

    await press('From tag');
    await press('Groceries');
    await press('Food');
    await press('Change category');
    expect(await screen.findByText(/Nothing was changed/)).toBeTruthy();
  });
});

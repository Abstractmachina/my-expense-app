import { useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import NeonButton from "@/components/neon/NeonButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import { useExpensesQuery } from "@/lib/queries/expensesQueries";
import { useExpenseTagsQuery } from "@/lib/queries/expenseTagsQueries";
import { NEON } from "@/lib/theme";
import { Expense, ExpenseTag } from "@/payload-types";
import { formatDateTime, isEqualToformattedDates } from "@/util/formatDateTime";
import { getTotal } from "@/util/math/getTotal";
import BatchOperationsPanel from "./BatchOperations";
import CategoryCompositionBar from "./ExpensesListTable/category-composition-bar";
import CategorySelectionNav from "./ExpensesListTable/category-selection-nav";
import CategoryTable from "./ExpensesListTable/category-table";
import DateTable from "./ExpensesListTable/date-table";
import TabNav, { ExpensesTab } from "./ExpensesListTable/tab-nav";
import HeaderPanel from "./header-panel";

/**
 * Loads the expenses of a month and shows them by date or category.
 *
 * @returns The screen without its add button.
 */
const ExpensesListController = () => {
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [selectedTab, setSelectedTab] = useState<ExpensesTab>("date");

  const expensesQuery = useExpensesQuery(selectedYear, selectedMonth);
  const tagsQuery = useExpenseTagsQuery();
  const expenses = expensesQuery.data;
  const tags = tagsQuery.data;

  const byDate = useMemo(() => expenses && tags && _orderExpensesByDay(expenses, tags), [expenses, tags]);
  const byCategory = useMemo(() => expenses && _sortExpensesByCategory(expenses), [expenses]);
  const monthlyTotal = useMemo(() => expenses && getTotal(expenses.map(({ amount }) => amount || 0)), [expenses]);

  let content = <ActivityIndicator color={NEON.accent} accessibilityLabel="Loading" className="mt-10" />;
  if (expenses && tags) {
    content = (
      <>
        <CategoryCompositionBar expenses={expenses} />
        <CategorySelectionNav />
        <TabNav selectedTab={selectedTab} onChange={setSelectedTab} />
        {selectedTab === "batch" ? (
          <BatchOperationsPanel />
        ) : expenses.length === 0 ? (
          <NeonText font="medium" className="text-[17px] text-neon-muted">
            No expenses this month.
          </NeonText>
        ) : selectedTab === "date" ? (
          <DateTable expensesByDate={byDate} />
        ) : (
          <CategoryTable expenses={byCategory ?? new Map()} />
        )}
      </>
    );
  } else if (expensesQuery.isError || tagsQuery.isError) {
    content = (
      <>
        <NeonText font="medium" className="text-[17px] text-neon-muted">
          Could not load your expenses.
        </NeonText>
        <NeonButton
          label="Try again"
          onPress={() => {
            expensesQuery.refetch();
            tagsQuery.refetch();
          }}
          className="self-start"
        />
      </>
    );
  }

  return (
    <NeonScreen title="Expenses">
      <HeaderPanel
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        monthlyTotal={monthlyTotal}
      />
      {content}
      {/* Keeps the end of the list clear of the add button. */}
      <View className="h-16" />
    </NeonScreen>
  );
};

export default ExpensesListController;

function _orderExpensesByDay(input: Expense[], tags: ExpenseTag[]) {
  const output = new Map<string, Expense[]>();

  for (let i = 0; i < input.length; i++) {
    let expense = input[i];
    if (!expense) continue;

    if (typeof expense.tag === "string") {
      // fetch full document.
      const fullTag = tags.find((tag) => tag.id === expense?.tag);
      if (fullTag) expense = { ...expense, tag: fullTag };
    }
    // this compares the date as a string.
    // // so wont necessarily match the same day.
    const current = _getExpensesByDate(output, expense.date);
    if (current) {
      output.set(formatDateTime(expense.date, true), [...current, expense]);
    } else {
      output.set(formatDateTime(expense.date, true), [expense]);
    }
  }

  const sortedMap = new Map([...output.entries()].sort().reverse());
  return sortedMap;
}

function _getExpensesByDate(
  map: Map<string, Expense[]>,
  date: string,
): Expense[] | undefined {
  for (const k of map.keys()) {
    const equal = isEqualToformattedDates(date, k);
    if (equal) return map.get(k);
  }
}

function _sortExpensesByCategory(
  input: Expense[],
): Map<string, Map<string, Expense[]>> {
  const output = new Map<string, Map<string, Expense[]>>();

  for (let i = 0; i < input.length; i++) {
    const expense = input[i];
    if (!expense) continue;
    const hasTag =
      typeof expense.tag !== "string" &&
      expense.tag !== null &&
      expense.tag !== undefined;
    const tag = hasTag ? (expense.tag as ExpenseTag).name : "Untagged";

    // sort expenses into map
    const foundCategoryMap = _getExpensesByCategory(output, expense.category);
    if (foundCategoryMap) {
      const foundTagArray = _getExpensesByTag(
        foundCategoryMap,
        (expense.tag as ExpenseTag)?.name || "",
      );
      if (foundTagArray) {
        // category exists, tag exists.
        foundCategoryMap.set(tag, [...foundTagArray, expense]);
      } else {
        // category exists, tag does not exist => create new array
        foundCategoryMap.set(tag, [expense]);
      }
    } else {
      //category does not exist => create new category map and new tag array.

      output.set(
        expense.category,
        new Map<string, Expense[]>([[tag, [expense]]]),
      );
    }
  }

  // sort map by total amount descending.
  // get each category as array [key, value][]
  let categoryArray = Array.from(output);

  // for each category, get each tag as array [key, value][]
  // sort each category by total amount descending as well

  categoryArray = categoryArray.map((group) => {
    const sortedTagArray = Array.from(group[1]).sort((a, b) => {
      const totalA = getTotal(a[1].map((doc: Expense) => doc.amount || 0));
      const totalB = getTotal(b[1].map((doc: Expense) => doc.amount || 0));
      return totalB - totalA;
    });
    return [group[0], new Map<string, Expense[]>(sortedTagArray)];
  });
  const sortedCategoryArray = categoryArray.sort((a, b) => {
    const tagArrayA = Array.from(a[1]);
    const totalA: number = tagArrayA.reduce((acc, curr) => {
      const subTotal = getTotal(curr[1].map((doc: Expense) => doc.amount || 0));
      return acc + subTotal;
    }, 0);
    const tagArrayB = Array.from(b[1]);
    const totalB: number = tagArrayB.reduce((acc, curr) => {
      const subTotal = getTotal(curr[1].map((doc: Expense) => doc.amount || 0));
      return acc + subTotal;
    }, 0);
    return totalB - totalA;
  });

  return new Map(sortedCategoryArray);
}

/***
 *
 */
function _getExpensesByCategory(
  map: Map<string, Map<string, Expense[]>>,
  category: string,
): Map<string, Expense[]> | undefined {
  for (const k of map.keys()) {
    if (k === category) return map.get(k);
  }
}

function _getExpensesByTag(
  map: Map<string, Expense[]>,
  tag: string,
): Expense[] | undefined {
  for (const k of map.keys()) {
    if (k === tag) return map.get(k);
  }
}

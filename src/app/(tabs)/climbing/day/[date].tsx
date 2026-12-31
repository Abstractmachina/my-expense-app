import { useLocalSearchParams, useRouter } from "expo-router";

import DayScreen from "@/components/screens/climbing/day";

/**
 * The log of one day: `/climbing/day/<yyyy-mm-dd>`.
 *
 * @returns The daily log.
 */
export default function DayRoute() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date: string }>();

  return (
    <DayScreen
      key={date}
      date={date}
      onOpenDay={(next) => router.setParams({ date: next })}
      // Back to the overview or the exercise table, wherever it was opened from.
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/climbing"))}
    />
  );
}

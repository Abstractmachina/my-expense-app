import { useLocalSearchParams, useRouter } from "expo-router";

import OverviewScreen from "@/components/screens/climbing/overview";

/**
 * The start of the Climbing section. `/climbing?cycle=<number>` shows that cycle, otherwise the running one.
 *
 * @returns The overview.
 */
export default function ClimbingRoute() {
  const router = useRouter();
  const { cycle } = useLocalSearchParams<{ cycle?: string }>();

  return (
    <OverviewScreen
      cycleNumber={cycle ? Number(cycle) : undefined}
      onCycle={(number) => router.setParams({ cycle: String(number) })}
      onOpenDay={(date) => router.push({ pathname: "/climbing/day/[date]", params: { date } })}
      onOpenPlan={(number) => router.push({ pathname: "/climbing/plan", params: number ? { cycle: number } : {} })}
      onOpenExercises={(number) => router.push({ pathname: "/climbing/exercises", params: { cycle: number } })}
      onOpenGoal={() => router.push("/climbing/goal")}
      onOpenSeason={() => router.push("/climbing/season")}
    />
  );
}

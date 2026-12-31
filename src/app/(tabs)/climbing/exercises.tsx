import { useLocalSearchParams, useRouter } from "expo-router";

import ExercisesScreen from "@/components/screens/climbing/exercises";

/**
 * The exercises of a cycle: `/climbing/exercises?cycle=<number>`, the running one by default.
 *
 * @returns The exercise table.
 */
export default function ExercisesRoute() {
  const router = useRouter();
  const { cycle } = useLocalSearchParams<{ cycle?: string }>();

  return (
    <ExercisesScreen
      cycleNumber={cycle ? Number(cycle) : undefined}
      onCycle={(number) => router.setParams({ cycle: String(number) })}
      onOpenDay={(date) => router.push({ pathname: "/climbing/day/[date]", params: { date } })}
      onBack={() => router.dismissTo({ pathname: "/climbing", params: cycle ? { cycle } : {} })}
    />
  );
}

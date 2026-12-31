import { useLocalSearchParams, useRouter } from "expo-router";

import PlanScreen from "@/components/screens/climbing/plan";

/**
 * Plans the running or the next cycle. `/climbing/plan?cycle=<number>` opens with that one, if it can be planned.
 *
 * @returns The plan.
 */
export default function PlanRoute() {
  const router = useRouter();
  const { cycle } = useLocalSearchParams<{ cycle?: string }>();

  return (
    <PlanScreen
      cycleNumber={cycle ? Number(cycle) : undefined}
      onSaved={(number) => router.dismissTo({ pathname: "/climbing", params: { cycle: number } })}
      onBack={() => router.dismissTo("/climbing")}
    />
  );
}

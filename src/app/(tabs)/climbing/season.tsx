import { useRouter } from "expo-router";

import SeasonScreen from "@/components/screens/climbing/season";

/**
 * A year of training.
 *
 * @returns The season screen.
 */
export default function SeasonRoute() {
  const router = useRouter();
  return (
    <SeasonScreen
      onOpenCycle={(number) => router.dismissTo({ pathname: "/climbing", params: { cycle: number } })}
      onBack={() => router.dismissTo("/climbing")}
    />
  );
}

import { PropsWithChildren } from "react";
import { ActivityIndicator } from "react-native";

import NeonButton from "@/components/neon/NeonButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import { useClimbingQuery } from "@/lib/queries/climbingQueries";
import { NEON } from "@/lib/theme";

/**
 * Shows the Climbing screens once their data is there. Until then nothing can be entered, so nothing gets overwritten.
 *
 * @param props - The screens.
 * @returns The screens, or what is keeping them.
 */
const ClimbingGate = ({ children }: PropsWithChildren) => {
  const { data, isError, isPaused, refetch } = useClimbingQuery();
  if (data) return children;
  return (
    <NeonScreen title="Climbing">
      {isError || isPaused ? (
        <>
          <NeonText font="medium" className="text-[17px] text-neon-muted">
            {isPaused ? "Offline, and your training is not loaded yet." : "Could not load your training."}
          </NeonText>
          <NeonButton label="Try again" onPress={() => refetch()} className="self-start" />
        </>
      ) : (
        <ActivityIndicator color={NEON.accent} accessibilityLabel="Loading" className="mt-10" />
      )}
    </NeonScreen>
  );
};

export default ClimbingGate;

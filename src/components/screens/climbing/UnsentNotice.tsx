import NeonText from "@/components/neon/NeonText";
import { useUnsentClimbing } from "@/lib/mutations/climbingMutations";

/**
 * Says so while entries are only on the phone.
 *
 * @returns One line, or nothing if everything is sent.
 */
const UnsentNotice = () => {
  const reason = useUnsentClimbing();
  if (!reason) return null;
  return (
    <NeonText font="medium" accessibilityLiveRegion="polite" className="text-[15px] text-neon-muted">
      {reason === "offline"
        ? "Offline. Your entries are saved on this phone and sent later."
        : "The server can’t be reached. Your entries are saved on this phone."}
    </NeonText>
  );
};

export default UnsentNotice;

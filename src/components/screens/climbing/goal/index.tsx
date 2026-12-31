import { Plus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import CutButton from "@/components/neon/CutButton";
import NeonScreen from "@/components/neon/NeonScreen";
import NeonText from "@/components/neon/NeonText";
import Panel from "@/components/neon/Panel";
import { Icon } from "@/components/rnr/icon";
import { useClimbing } from "@/hooks/use-climbing";
import { Climb } from "@/lib/types/climbing";
import {
  countSends,
  describeNextStep,
  describeProgress,
  describeProject,
  getTopStoppers,
} from "@/util/climbing/climbs";
import { PYRAMID } from "@/util/climbing/constants";
import { cn } from "@/util/ui";
import ClimbSheet from "../ClimbSheet";
import UnsentNotice from "../UnsentNotice";

const MAX_BOXES = 9;

type Props = { onBack: () => void };

/**
 * The way to 8A: a pyramid of outdoor sends, open projects and what stops sends.
 *
 * @param props - Where the back button leads.
 * @returns The screen.
 */
const GoalScreen = ({ onBack }: Props) => {
  const { data, today, save } = useClimbing();
  const [entry, setEntry] = useState<{ project?: Climb } | null>(null);

  const climbs = Object.values(data.climbs);
  const projects = climbs.filter((climb) => !climb.sent);
  const stoppers = getTopStoppers(climbs);

  return (
    <NeonScreen
      title="Goal 8A"
      onBack={onBack}
      actions={
        <NeonText font="medium" className="text-[17px] text-neon-muted">
          Outdoors, {describeProgress(climbs)}
        </NeonText>
      }
      footer={<CutButton label="Log a climb" onPress={() => setEntry({})} />}
    >
      <UnsentNotice />
      <Panel className="px-3.5 pt-2.5">
        {PYRAMID.toReversed().map(({ grade, needed }, i) => {
          const count = countSends(climbs, grade);
          return (
            <View
              key={grade}
              accessible
              accessibilityLabel={`${grade}, ${count} of ${needed} sent`}
              className="h-[25px] flex-row items-center"
            >
              <NeonText font="mono" className={cn("w-[46px] text-[17px]", i === 0 && "text-neon-accent")}>
                {grade}
              </NeonText>
              <View className="flex-1 flex-row justify-center gap-1">
                {Array.from({ length: Math.min(MAX_BOXES, Math.max(count, needed)) }, (_, box) => (
                  <View
                    key={box}
                    className={cn("size-[17px] border border-neon-disabled", box < count && "border-neon-accent bg-neon-accent")}
                  />
                ))}
              </View>
              <NeonText font="medium" className="w-[46px] text-right text-[16px] text-neon-muted">
                {count} of {needed}
              </NeonText>
            </View>
          );
        })}
        <NeonText font="medium" className="mt-2 text-[16px] leading-[20px]">
          {describeNextStep(climbs)}
        </NeonText>
      </Panel>

      <View className="mt-1 gap-1.5">
        <NeonText accessibilityRole="header" className="text-[17px] text-neon-muted">
          Projects
        </NeonText>
        {projects.map((climb) => (
          <Pressable
            key={climb.key}
            onPress={() => setEntry({ project: climb })}
            accessibilityRole="button"
            accessibilityHint="Logs another day"
            className="h-[54px] flex-row items-center gap-3 rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5"
          >
            <NeonText font="mono" className="w-[34px] text-[17px]">
              {climb.grade}
            </NeonText>
            <View className="flex-1">
              <NeonText numberOfLines={1} className="text-[17px] leading-[20px]">
                {climb.name}
              </NeonText>
              <NeonText font="medium" numberOfLines={1} className="text-[15px] leading-[18px] text-neon-muted">
                {describeProject(climb)}
              </NeonText>
            </View>
            <Icon as={Plus} size={18} strokeWidth={2.4} className="text-neon-muted" />
          </Pressable>
        ))}
        {projects.length === 0 && (
          <NeonText font="medium" className="text-[16px] text-neon-muted">
            No open projects. Log a climb you haven’t sent yet to add one.
          </NeonText>
        )}
      </View>

      {stoppers.length > 0 && (
        <View className="mt-1">
          <NeonText accessibilityRole="header" className="mb-1.5 text-[17px] text-neon-muted">
            What stops you outside
          </NeonText>
          {stoppers.map(({ name, count }) => (
            <View key={name} accessible accessibilityLabel={`${name}, ${count} times`} className="h-[23px] flex-row items-center">
              <NeonText className="w-[86px] text-[16px]">{name}</NeonText>
              <View className="h-2 flex-1 bg-neon-track">
                <View className="h-2 bg-neon-text" style={{ width: `${(count / stoppers[0].count) * 100}%` }} />
              </View>
              <NeonText font="medium" className="w-[34px] text-right text-[16px] text-neon-muted">
                {count}×
              </NeonText>
            </View>
          ))}
        </View>
      )}

      {entry && (
        <ClimbSheet climbs={climbs} project={entry.project} date={today} onSave={save} onClose={() => setEntry(null)} />
      )}
    </NeonScreen>
  );
};

export default GoalScreen;

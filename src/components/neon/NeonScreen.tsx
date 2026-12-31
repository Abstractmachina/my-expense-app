import { ArrowLeft } from "lucide-react-native";
import { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, Pattern, Rect } from "react-native-svg";

import { NEON } from "@/lib/theme";
import { cn } from "@/util/ui";
import IconButton from "./IconButton";
import NeonText from "./NeonText";

const TITLE_GLOW = { textShadowColor: "rgba(0,240,255,0.5)", textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } };

const ALL_EDGES: Edge[] = ["top", "left", "right", "bottom"];
// On Android the tab bar already keeps clear of the bottom edge.
const TAB_EDGES: Edge[] = Platform.OS === "android" ? ["top", "left", "right"] : ALL_EDGES;

type Props = {
  title: string;
  /** A line under the title. The title is then set in the text font, because it is longer. */
  subtitle?: string;
  /** Shows a back button. */
  onBack?: () => void;
  /** To the right of the title. */
  actions?: ReactNode;
  /** Above the scrolling part. */
  top?: ReactNode;
  /** Below the scrolling part, always in view. */
  footer?: ReactNode;
  /** `false` if the content scrolls by itself. */
  isScrollable?: boolean;
  /** `false` if the screen covers the tab bar. */
  hasTabBar?: boolean;
  children?: ReactNode;
};

/**
 * The frame of a neon screen: header, scrolling content and footer, in a column as wide as a phone.
 *
 * @param props - The title and the parts of the screen.
 * @returns The screen.
 */
const NeonScreen = ({ title, subtitle, onBack, actions, top, footer, isScrollable = true, hasTabBar = true, children }: Props) => (
  <SafeAreaView edges={hasTabBar ? TAB_EDGES : ALL_EDGES} className="flex-1 bg-neon-page">
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <View className="w-full max-w-[430px] flex-1 gap-2.5 self-center pt-4">
        <View className={cn("h-[50px] flex-row items-center px-5", onBack && "pl-2")}>
          {onBack && <IconButton icon={ArrowLeft} size={22} label="Back" onPress={onBack} />}
          <View className="flex-1">
            <NeonText
              accessibilityRole="header"
              font={subtitle === undefined ? "title" : "bold"}
              numberOfLines={1}
              style={TITLE_GLOW}
              className={cn(
                "uppercase text-neon-accent",
                subtitle !== undefined
                  ? "text-[25px] leading-[28px] tracking-[0.7px]"
                  : onBack
                    ? "text-[21px] tracking-[1.7px]"
                    : "text-[26px] tracking-[2px]",
              )}
            >
              {title}
            </NeonText>
            {subtitle !== undefined && (
              <NeonText font="medium" numberOfLines={1} adjustsFontSizeToFit className="text-[16px] leading-[20px] text-neon-muted">
                {subtitle}
              </NeonText>
            )}
          </View>
          {actions}
        </View>
        {top && <View className="gap-2.5 px-5">{top}</View>}
        {isScrollable ? (
          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName={cn("gap-2.5 px-5", !footer && "pb-5")}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {footer && <View className="gap-2.5 px-5 pb-2.5">{footer}</View>}
      </View>
    </KeyboardAvoidingView>
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id="scanLines" width={4} height={4} patternUnits="userSpaceOnUse">
          <Rect y={2} width={4} height={2} fill={NEON.accent} opacity={0.022} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#scanLines)" />
    </Svg>
  </SafeAreaView>
);

export default NeonScreen;

import { X } from "lucide-react-native";
import { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import IconButton from "./IconButton";
import NeonText from "./NeonText";

type Props = PropsWithChildren<{ title: string; onClose: () => void }>;

/**
 * A panel that slides in from the bottom over the whole screen. Render it only while it is open.
 *
 * @param props - The title, the content and what closing does.
 * @returns The sheet.
 */
const Sheet = ({ title, onClose, children }: Props) => {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end bg-black/[0.72]">
        <Pressable className="min-h-11 flex-1" onPress={onClose} accessible={false} testID="sheet-backdrop" />
        <View
          accessibilityViewIsModal
          className="max-h-[90%] w-full max-w-[430px] self-center border-t-2 border-neon-text bg-neon-sheet"
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-3 px-5 pt-3"
            contentContainerStyle={{ paddingBottom: 24 + bottom }}
          >
            <View className="flex-row items-center justify-between">
              <NeonText accessibilityRole="header" className="flex-1 text-[20px]">
                {title}
              </NeonText>
              <IconButton icon={X} label="Close" onPress={onClose} className="-mr-2.5" />
            </View>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default Sheet;

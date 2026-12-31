import { Textarea } from '@/components/inputs/TextArea';
import { MessageSquareText } from 'lucide-react-native';
import { useContext, useRef, useState } from 'react';
import { Modal, View, type TextInputInstance } from 'react-native';
import NeonButton from '@/components/neon/NeonButton';
import { EditViewContext } from './EditViewContext';
import FieldRow from './FieldRow';

type Props = {};

/**
 * Comment row for the edit form. Tapping it opens a popup with the comment input.
 *
 * @param props - No props.
 * @returns The row and the comment popup.
 */
const CommentPanel = (props: Props) => {
  const ctx = useContext(EditViewContext);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const hasComment = !!ctx?.comment?.trim();

  return (
    <>
      <FieldRow
        label="Comment"
        value={ctx?.comment}
        icon={hasComment ? MessageSquareText : undefined}
        onPress={() => setIsOpen(true)}
      />

      {/* Anchored to the top so the input stays above the keyboard. Focus waits for onShow:
          autoFocus fires while the modal is still animating in, and the keyboard does not open. */}
      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        // shortcut: 100ms delay so the focus lands after the modal's first frame; upgrade if it still misses on a device
        onShow={() => {
          setTimeout(() => inputRef.current?.focus(), 100);
        }}
        onRequestClose={() => setIsOpen(false)}
      >
        <View className="flex-1 justify-start bg-black/[0.72] px-5 pt-24">
          <View className="w-full max-w-[430px] gap-3 self-center border border-neon-text bg-neon-sheet p-4">
            <Textarea
              ref={inputRef}
              accessibilityLabel="Comment"
              multiline={false}
              returnKeyType="done"
              onSubmitEditing={() => setIsOpen(false)}
              className="h-12 min-h-0 w-full rounded-sharp border-neon-accent/[0.22] bg-neon-control px-3.5 font-neon-medium text-[18px] text-neon-text dark:bg-neon-control"
              value={ctx?.comment || undefined}
              onChangeText={(text) => ctx?.setComment(text)}
            />
            <View className="flex-row justify-between">
              <NeonButton label="Clear" disabled={!hasComment} onPress={() => ctx?.setComment(null)} />
              <NeonButton label="Done" isPrimary onPress={() => setIsOpen(false)} className="h-11" />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default CommentPanel;

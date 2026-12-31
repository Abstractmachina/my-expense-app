import { useEffect, useRef, useState } from "react";
import { TextInput } from "react-native";

import { NEON } from "@/lib/theme";

const SAVE_AFTER_MS = 400;

type Props = { value: string; onSave: (comment: string) => void };

/**
 * The comment of a session. Saves by itself while typing, and at once when it is left.
 *
 * @param props - The saved comment and the function that saves it.
 * @returns The input.
 */
const CommentInput = ({ value, onSave }: Props) => {
  // Null while there is nothing unsaved, so that an undo from elsewhere shows.
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<{ text: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const saveRef = useRef(onSave);

  useEffect(() => {
    saveRef.current = onSave;
  });

  function flush() {
    if (!pending.current) return;
    clearTimeout(pending.current.timer);
    const { text } = pending.current;
    pending.current = null;
    saveRef.current(text);
  }

  // Leaving the screen does not always blur the input first.
  const flushRef = useRef(flush);
  useEffect(() => {
    const flushLast = flushRef.current;
    return () => flushLast();
  }, []);

  return (
    <TextInput
      multiline
      value={draft ?? value}
      onChangeText={(text) => {
        setDraft(text);
        if (pending.current) clearTimeout(pending.current.timer);
        pending.current = { text, timer: setTimeout(flush, SAVE_AFTER_MS) };
      }}
      onBlur={() => {
        flush();
        setDraft(null);
      }}
      accessibilityLabel="Comments"
      placeholder="Comments, e.g. skin, sleep, what felt hard"
      placeholderTextColor={NEON.muted}
      className="max-h-24 min-h-[46px] rounded-sharp border border-neon-accent/[0.22] bg-neon-control px-3.5 py-2.5 font-neon-medium text-[18px] text-neon-text"
    />
  );
};

export default CommentInput;

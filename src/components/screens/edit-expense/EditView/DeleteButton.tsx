import { Alert, Pressable } from "react-native";
import { Trash2 } from "lucide-react-native";
import { useContext } from "react";
import { EditViewContext } from "./EditViewContext";
import { Icon } from "@/components/rnr/icon";
import { cn } from "@/util/ui";

type Props = {
  className?: string;
};

/**
 * Delete button for an existing expense. Asks for confirmation before deleting. Hidden for new expenses.
 *
 * @param props - Optional extra class names for the button.
 * @returns The button, or null when adding a new expense.
 */
const DeleteButton = ({ className }: Props) => {
  const ctx = useContext(EditViewContext);

  if (!ctx || ctx.isNew) return null;
  const isBusy = ctx.isDeleting || ctx.isSaving;

  function handleDelete() {
    Alert.alert("Delete expense?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => ctx?.remove() },
    ]);
  }

  return (
    <Pressable
      onPress={handleDelete}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityLabel="Delete expense"
      className={cn(
        "size-[52px] items-center justify-center rounded-sharp border border-neon-danger/50 active:bg-neon-option",
        isBusy && "opacity-35",
        className,
      )}
    >
      <Icon as={Trash2} size={22} className="text-neon-danger" />
    </Pressable>
  );
};

export default DeleteButton;

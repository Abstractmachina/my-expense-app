import Collapsible from "@/components/layout/Collapsible";
import { useExpenseQuery } from "@/lib/queries/expensesQueries";
import { X } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";

import IconButton from "@/components/neon/IconButton";
import NeonScreen from "@/components/neon/NeonScreen";
import { NEON } from "@/lib/theme";
import AmountPanel from "./AmountPanel";
import CategoriesPanel from "./categories-panel";
import CommentPanel from "./CommentPanel";
import DatePanel from "./DatePanel";
import EditViewController from "./EditViewController";
import DeleteButton from "./DeleteButton";
import Providers from "./Providers";
import SubmitButton from "./SubmitButton";
import TagsPanel from "./TagsPanel";

type Props = {
  id?: string;
  onSaved?: () => void;
  onClose?: () => void;
};

/**
 * Add or edit form for an expense. Loads the expense first and shows a loader until then.
 *
 * @param props - `id` of the expense to edit (omit to add), plus save and close handlers.
 * @returns The form, or a loader while the expense is loading.
 */
export const EditView = ({ id, onSaved, onClose }: Props) => {
  // isLoading, not isPending: a disabled query (add mode, no id) is pending forever.
  const { data: existingDoc, isLoading } = useExpenseQuery(id);

  // The form reads existingDoc once, on mount, so it must not render before the load finishes.
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-neon-page">
        <ActivityIndicator color={NEON.accent} accessibilityLabel="Loading" />
      </View>
    );
  }

  const typedDoc = existingDoc ?? undefined;

  // Stable key: a changing key remounts the controller on every render and wipes the form input.
  const componentKey = typedDoc?.id ?? "new";

  return (
    <Providers>
      <EditViewController
        existingDoc={typedDoc}
        onSaved={onSaved}
        key={componentKey}
      >
        <NeonScreen
          title={typedDoc ? "Edit expense" : "Add expense"}
          hasTabBar={false}
          actions={onClose && <IconButton icon={X} size={24} label="Close" onPress={onClose} className="-mr-2.5" />}
          footer={
            <View className="flex-row gap-2.5">
              <DeleteButton />
              <SubmitButton className="flex-1" />
            </View>
          }
        >
          <AmountPanel />
          <Collapsible className="gap-2.5">
            <CategoriesPanel />
            <TagsPanel />
            <DatePanel />
            <CommentPanel />
          </Collapsible>
        </NeonScreen>
      </EditViewController>
    </Providers>
  );
};

export default EditView;

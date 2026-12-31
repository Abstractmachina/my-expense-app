import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import ChoiceGrid from "@/components/neon/ChoiceGrid";
import CutButton from "@/components/neon/CutButton";
import NeonText from "@/components/neon/NeonText";
import Segmented from "@/components/neon/Segmented";
import { useExpenseTagsQuery } from "@/lib/queries/expenseTagsQueries";
import { updateExpenses } from "@/lib/serverActions/expenseActions";
import { getCategoryLabel } from "../ExpensesListTable/CATEGORY_COLORS";

const CATEGORIES = [
  "taxes",
  "personalRecurring",
  "personalOneOff",
  "investments",
  "business",
  "food",
  "shelter",
  "transport",
  "health",
  "fitness",
  "education",
  "wife",
  "non-essential",
] as const;

const LABELS = CATEGORIES.map(getCategoryLabel);

type Source = "category" | "tag";

/**
 * Moves all expenses of a category or tag to another category.
 *
 * @returns The form.
 */
const ChangeCategoryForm = () => {
  const tags = useExpenseTagsQuery().data ?? [];
  const [sourceType, setSourceType] = useState<Source>("category");
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [targetLabel, setTargetLabel] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ source, target }: { source: string; target: string }) =>
      updateExpenses(
        sourceType === "tag"
          ? { "tag.name": { equals: source } }
          : { category: { equals: CATEGORIES[LABELS.indexOf(source)] } },
        { category: CATEGORIES[LABELS.indexOf(target)] },
      ),
    onSuccess: () => {
      setSourceLabel(null);
      setTargetLabel(null);
      return queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  function handleSourceType(type: Source) {
    setSourceType(type);
    setSourceLabel(null);
  }

  function handleSubmit() {
    if (sourceLabel && targetLabel) mutation.mutate({ source: sourceLabel, target: targetLabel });
  }

  return (
    <View className="gap-3">
      <Segmented<Source>
        options={[
          { value: "category", label: "From category" },
          { value: "tag", label: "From tag" },
        ]}
        value={sourceType}
        onChange={handleSourceType}
      />
      <ChoiceGrid
        columns={2}
        options={sourceType === "tag" ? tags.map(({ name }) => name) : LABELS}
        value={sourceLabel}
        onChange={setSourceLabel}
      />
      <NeonText className="text-[17px]">To category</NeonText>
      <ChoiceGrid columns={2} options={LABELS} value={targetLabel} onChange={setTargetLabel} />
      {mutation.isError && (
        <NeonText accessibilityLiveRegion="polite" className="text-[16px] text-neon-danger">
          Nothing was changed: the backend cannot do this yet.
        </NeonText>
      )}
      <CutButton
        label={mutation.isPending ? "Changing…" : "Change category"}
        onPress={handleSubmit}
        disabled={!sourceLabel || !targetLabel || mutation.isPending}
      />
    </View>
  );
};

export default ChangeCategoryForm;

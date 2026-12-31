import { useContext, useId, useMemo } from "react";

import Collapsible from "@/components/layout/Collapsible";
import { CollapsibleContext } from "@/components/layout/Collapsible/CollapsibleContext";
import PillList from "@/components/tables/pill-list";
import { chunkArray } from "@/util/arrays/chunkArray";
import { EditViewContext } from "./EditViewContext";
import { FIELD_ROW, FieldContent } from "./FieldRow";

type Props = {};

const TagsPanel = ({}: Props) => {
  const ctx = useContext(EditViewContext);
  const collapsible = useContext(CollapsibleContext);
  const id = useId();

  // PillList takes value/label items, so each tag is mapped to that shape when the tag list changes.
  const paginatedTags = useMemo(
    () =>
      chunkArray(
        (ctx?.allTags ?? []).map((tag) => ({ value: tag.id, label: tag.name })),
        9,
      ),
    [ctx?.allTags],
  );

  function handleSelectTag(tagId: string) {
    const selectedTag = ctx?.allTags?.find((tag) => tag.id === tagId);
    ctx?.setSelectedTag(selectedTag || null);
    collapsible?.setState(id, false);
  }

  return (
    <Collapsible.Item id={id}>
      <Collapsible.Header className={FIELD_ROW}>
        <FieldContent label="Tags" value={ctx?.selectedTag?.name} />
      </Collapsible.Header>

      <Collapsible.Content>
        <PillList
          onSelect={handleSelectTag}
          activeValue={ctx?.selectedTag?.id}
          paginatedItems={paginatedTags}
        />
      </Collapsible.Content>
    </Collapsible.Item>
  );
};

export default TagsPanel;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const segmentedFilterButtonMeta = {
  component: "SegmentedFilterButton",
  source: "components/ui/segmented-filter-button.tsx",
  exports: ["SegmentedFilterButton", "SegmentedFilterGroup"],
  aliases: ["SegmentedFilterButton", "SegmentedFilterGroup", "filter chip"],
  nonComponentExports: ["segmentedFilterSelectedClassName", "getSegmentedFilterSurfaceClassName"],
  variants: { "SegmentedFilterButton.size": ["default", "sm", "lg", "icon", "icon-sm", "icon-lg"], "SegmentedFilterButton.selected": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing separated selected/unselected filter buttons; use Group for its existing radiogroup semantics and supply matching radio state on children."],
  whenNotToUse: [],
  example: '<SegmentedFilterButton\n                  selected={visibility === "public"}\n                  role="radio"\n                  aria-checked={visibility === "public"}\n                  onClick={() => setVisibility("public")}\n                >\n                  Shared catalog (all users)\n                </SegmentedFilterButton>',
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

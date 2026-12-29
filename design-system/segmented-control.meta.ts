import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const segmentedControlMeta = {
  component: "SegmentedControl",
  source: "components/ui/segmented-control.tsx",
  exports: ["SegmentedControl"],
  aliases: ["SegmentedControl", "joined exclusive choice"],
  nonComponentExports: ["SegmentedControlOption"],
  status: "documented",
  whenToUse: ["Existing joined exclusive options with a radiogroup accessible name, controlled value and option labels; preserve current preference/person-selection compositions."],
  whenNotToUse: [],
  example: 'aria-label="Log person"\n        value={optimisticMemberId}\n        onChange={handleValueChange}',
  exampleSource: "components/log/log-person-select.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["No numeric option-count cap is approved. Existing descendant styling in recipe preference controls does not define a new universal icon variant."],
} satisfies ComponentMeta;

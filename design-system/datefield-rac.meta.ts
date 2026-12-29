import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const datefieldRacMeta = {
  component: "DateField",
  source: "components/ui/datefield-rac.tsx",
  exports: ["DateField", "DateInput", "DateSegment", "TimeField"],
  aliases: ["DateField", "DateInput", "DateSegment", "TimeField", "segmented date input"],
  nonComponentExports: ["dateInputStyle", "DateInputProps"],
  variants: { "DateInput.unstyled": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing React Aria date/time composition; WeekPicker uses unstyled DateInput segments inside a shared dateInputStyle shell."],
  whenNotToUse: [],
  example: '<DateInput\n            slot="start"\n            unstyled\n            className={cn("shrink-0", !hasSelectedRange && "opacity-0")}\n          />',
  exampleSource: "components/planner/date-range-picker.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  exceptions: [{ source: "components/planner/date-range-picker.tsx", exports: ["DateInput"], reason: "Existing empty range overlays placeholder text and hides empty segments.", allowedClasses: ["^opacity-0$", "^text-ellipsis$", "^whitespace-nowrap$"], allowedStyles: [] }],
} satisfies ComponentMeta;

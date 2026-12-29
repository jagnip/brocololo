import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const datePickerRacMeta = {
  component: "DatePicker",
  source: "components/ui/date-picker-rac.tsx",
  exports: ["DatePicker"],
  aliases: ["DatePicker", "single date picker"],
  status: "documented",
  whenToUse: ["Existing single ISO-date selection with optional availableDateKeys; preserve disabled and placeholder behavior."],
  whenNotToUse: [],
  example: '<DatePicker\n              value={targetDay}\n              onChange={setTargetDay}\n              disabled={isSubmitting}\n              placeholder="Pick an existing log date"\n              availableDateKeys={availableDateKeys}\n            />',
  exampleSource: "components/log/log-duplicate-entry-dialog.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

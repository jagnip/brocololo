import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const fieldTriggerMeta = {
  component: "FieldTrigger",
  source: "components/ui/field-trigger.tsx",
  exports: ["FieldTrigger"],
  aliases: ["FieldTrigger", "choice field trigger", "popover field trigger", "date trigger"],
  nonComponentExports: ["fieldTriggerClassName"],
  status: "documented",
  whenToUse: ["The trigger of a popover-based Choice field that shows a chosen value: DatePicker, SearchableSelect, Log person/date. Set width only; use leading for an avatar or icon and icon for the trailing affordance."],
  whenNotToUse: [
    { when: "A list of options with no search or custom panel", why: "Radix Select already provides the trigger, keyboard model and the same field styles.", instead: "Select with SelectTrigger" },
    { when: "An action such as Save, Add or Open", why: "Field text and surface signal a value, not an action.", instead: "Button" },
  ],
  example: "        <FieldTrigger\n          disabled={disabled}\n          placeholder={!calendarValue}",
  exampleSource: "components/ui/date-picker-rac.tsx",
  exampleKind: "implementation",
  ...layoutOnly,
} satisfies ComponentMeta;

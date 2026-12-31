import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const buttonGroupMeta = {
  component: "ButtonGroup",
  source: "components/ui/button-group.tsx",
  exports: ["ButtonGroup", "ButtonGroupText"],
  aliases: ["ButtonGroup", "ButtonGroupText", "joined buttons", "segmented shell", "chip with stepper"],
  nonComponentExports: ["buttonGroupVariants"],
  status: "documented",
  whenToUse: ["Join outline Buttons, and non-interactive ButtonGroupText segments, into one bordered control: SegmentedControl segments and Log Usuals chips."],
  whenNotToUse: [
    { when: "A field with a trailing action, such as a select plus an edit button", why: "Fields keep the card surface, input border and one focus ring around the whole control; ButtonGroup gives each child the outline Button look and its own ring.", instead: "SearchableSelectWithAction" },
    { when: "Separate actions that only sit next to each other", why: "Joining them reads as one control with shared state.", instead: "Buttons in a flex row with gap-item" },
  ],
  example: '<ButtonGroup key={chip.presetId} aria-label={chip.name} className="min-w-0 max-w-full">',
  exampleSource: "components/log/log-extras.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

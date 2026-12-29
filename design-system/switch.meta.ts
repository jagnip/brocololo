import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const switchMeta = {
  component: "Switch",
  source: "components/ui/switch.tsx",
  exports: ["Switch"],
  aliases: ["Switch", "setting toggle"],
  variants: { "Switch.size": ["sm", "default", "lg"] },
  status: "documented",
  whenToUse: ["Existing boolean setting toggles; SettingGridSwitch supplies the established settings alignment and size default."],
  whenNotToUse: [],
  example: '<Switch\n        size={size}\n        checked={checked}\n        disabled={disabled}\n        onCheckedChange={(next) => onCheckedChange(next === true)}\n        {...props}\n      />',
  exampleSource: "components/ui/setting-grid-field.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const settingGridFieldMeta = {
  component: "SettingGridField",
  source: "components/ui/setting-grid-field.tsx",
  exports: ["SettingGridField", "SettingGridRow", "SettingGridNumber", "SettingGridCheckbox", "SettingGridSwitch"],
  aliases: ["SettingGridField", "SettingGridRow", "SettingGridNumber", "SettingGridCheckbox", "SettingGridSwitch", "compact settings"],
  variants: { "SettingGridSwitch.size": ["sm", "default", "lg"] },
  status: "documented",
  whenToUse: ["Existing compact label/control cells, wrapping rows, number suffixes and toggles; typed values/units remain foreground body text.", "SettingGridCheckbox owns a valid native wrapping label and constant-weight selection text."],
  whenNotToUse: [],
  example: "<SettingGridRow>",
  exampleSource: "components/recipes/form/ingredient-portions-header.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const labelMeta = {
  component: "Label",
  source: "components/ui/label.tsx",
  exports: ["Label"],
  aliases: ["Label", "field eyebrow", "Radix field label"],
  nonComponentExports: ["LabelProps"],
  variants: { "Label.tooltipIcon": ["info", "help"], "Label.optional": ["true", "false"] },
  status: "documented",
  whenToUse: ["Field labels with optional marker and existing guidance tooltip API; keep eyebrow size, case and color."],
  whenNotToUse: [
    { when: "Ordinary checkbox row text", why: "Checkbox rows use body text and native wrapping labels, not eyebrows.", instead: "Native label wrapping Checkbox or SettingGridCheckbox." },
    { when: 'A literal "(optional)" label suffix', why: "The optional prop owns the shared marker styling.", instead: "Label optional or FormLabel optional." },
  ],
  example: "<Label>Who can see this shopping item</Label>",
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const separatorMeta = {
  component: "Separator",
  source: "components/ui/separator.tsx",
  exports: ["Separator"],
  aliases: ["Separator", "divider"],
  variants: { "Separator.orientation": ["horizontal", "vertical"], "Separator.decorative": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing separators between content/action groups; orientation and decorative are public semantic APIs."],
  whenNotToUse: [],
  example: '<Separator className="my-tight" />',
  exampleSource: "components/topbar-overflow-menu.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

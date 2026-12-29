import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const sonnerMeta = {
  component: "Toaster",
  source: "components/ui/sonner.tsx",
  exports: ["Toaster"],
  aliases: ["Toaster", "toast host"],
  status: "documented",
  whenToUse: ["Existing theme-aware toast host; toast calls imported directly from sonner are external-library calls, not additional exports of this module."],
  whenNotToUse: [],
  example: "<Toaster />",
  exampleSource: "app/layout.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["No new timing, position or toast-count limit is approved; preserve the incumbent external API."],
} satisfies ComponentMeta;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const skeletonMeta = {
  component: "Skeleton",
  source: "components/ui/skeleton.tsx",
  exports: ["Skeleton"],
  aliases: ["Skeleton", "loading placeholder"],
  status: "documented",
  whenToUse: ["Initial loading placeholders shaped to the existing feature skeleton; keep list update pulses in place instead of replacing loaded content."],
  whenNotToUse: [],
  example: '<Skeleton className="size-8 shrink-0 rounded-full" />',
  exampleSource: "components/sidebar-user-menu.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  allowedClasses: [...layoutOnly.allowedClasses, "^rounded-(?:none|sm|md|lg|xl|2xl|3xl|4xl|full)$"],
} satisfies ComponentMeta;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const tabsMeta = {
  component: "Tabs",
  source: "components/ui/tabs.tsx",
  exports: ["Tabs", "TabsList", "TabsTrigger", "TabsContent"],
  aliases: ["Tabs", "TabsList", "TabsTrigger", "TabsContent", "peer view switching"],
  nonComponentExports: ["tabsListVariants"],
  variants: { "Tabs.orientation": ["horizontal", "vertical"], "TabsList.variant": ["default", "line"] },
  status: "documented",
  whenToUse: ["Existing peer views within a destination; ViewTabs composes header URL-driven views, while TabsContent supports existing in-page panels."],
  whenNotToUse: [{ when: "Manage/Track tabs duplicating Meal Plan and Log", why: "Meal Plan and Log are peer destinations with distinct responsibilities.", instead: "Use the existing shared navigation to switch destinations." }],
  example: '<TabsList variant="line" aria-label={ariaLabel} className="h-11 w-full gap-gutter p-0 md:w-fit">',
  exampleSource: "components/view-tabs.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["ViewTabs owns the established header underline composition. Its descendant/state restyling is not blanket caller permission; reuse the wrapper and keep a future validator exception source-scoped."],
} satisfies ComponentMeta;

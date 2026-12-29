import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const breadcrumbsMeta = {
  component: "Breadcrumbs",
  source: "components/ui/breadcrumbs.tsx",
  exports: ["Breadcrumbs"],
  aliases: ["Breadcrumbs", "breadcrumb trail"],
  nonComponentExports: ["BreadcrumbsItem"],
  status: "documented",
  whenToUse: ["Item-array breadcrumb trails with explicit preserveQuery and optional plan-switcher configuration; the last item identifies the current destination."],
  whenNotToUse: [{ when: "Duplicating the destination as another in-page title", why: "The shared header already names the page.", instead: "Configure the existing topbar breadcrumbs." }],
  example: "<Breadcrumbs items={[{ label: dateRangeLabel }]} />",
  exampleSource: "components/groceries/share/share-groceries-header.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

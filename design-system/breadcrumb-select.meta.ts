import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const breadcrumbSelectMeta = {
  component: "BreadcrumbSelect",
  source: "components/ui/breadcrumb-select.tsx",
  exports: ["BreadcrumbSelect"],
  aliases: ["BreadcrumbSelect", "breadcrumb plan switcher"],
  nonComponentExports: ["BreadcrumbSelectOption", "BreadcrumbSelectConfig"],
  status: "documented",
  whenToUse: ["Existing breadcrumb plan switching through PlanSwitcherSelect; preserve its kind, options, currentId and label."],
  whenNotToUse: [],
  example: "<BreadcrumbSelect label={item.label} select={item.select} />",
  exampleSource: "components/ui/breadcrumbs.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

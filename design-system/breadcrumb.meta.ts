import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const breadcrumbMeta = {
  component: "Breadcrumb",
  source: "components/ui/breadcrumb.tsx",
  exports: ["Breadcrumb", "BreadcrumbList", "BreadcrumbItem", "BreadcrumbLink", "BreadcrumbPage", "BreadcrumbSeparator", "BreadcrumbEllipsis"],
  aliases: ["Breadcrumb", "BreadcrumbList", "BreadcrumbItem", "BreadcrumbLink", "BreadcrumbPage", "BreadcrumbSeparator", "BreadcrumbEllipsis"],
  status: "documented",
  whenToUse: ["Semantic breadcrumb composition; use Breadcrumbs for the existing item-array and query-preservation behavior."],
  whenNotToUse: [],
  example: '<Breadcrumb className="min-w-0 max-w-full">',
  exampleSource: "components/ui/breadcrumbs.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

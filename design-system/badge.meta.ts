import { badgeDetails, layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const badgeMeta = {
  component: "Badge",
  source: "components/ui/badge.tsx",
  exports: ["Badge"],
  aliases: ["Badge", "status chip", "nutrition readout"],
  nonComponentExports: ["badgeVariants"],
  variants: { "Badge.variant": ["default", "secondary", "destructive", "outline", "produce", "dairy", "dinner", "lunch", "poultry", "fish", "red-meat", "vegetarian"], "Badge.asChild": ["true", "false"] },
  status: "documented",
  whenToUse: ["Semantic status/category labels; outline nutrition values; secondary read-only preference labels with visible text.", "Keep shared text-xs semibold typography, tabular numeric details, and muted detail text; semantic icons and dots may be children."],
  whenNotToUse: [
    { when: "Nutrition numbers in a rose default badge", why: "Nutrition readouts use neutral outline badges.", instead: 'Badge variant="outline"' },
    { when: "Overriding badge size, weight or line height, including nested text", why: "All badge text inherits the shared typography.", instead: "Keep primitive typography; only the planner batch storage suffix has the documented regular-weight exception." },
    { when: "An icon-only badge", why: "No icon-only badge variant is approved.", instead: "Keep visible badge text; use Button for an icon action." },
  ],
  example: '<Badge variant="outline">{fat}g fat</Badge>',
  exampleSource: "components/recipes/nutrition-person-summary.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  allowedClasses: [...layoutOnly.allowedClasses, ...badgeDetails],
  unresolved: ["Semantic icon/dot color is a child contract, not permission to recolor the Badge shell. Resolve the child import and token role before enforcing.", "The planner batch suffix weight exception applies to that nested suffix only, not the Badge root."],
} satisfies ComponentMeta;

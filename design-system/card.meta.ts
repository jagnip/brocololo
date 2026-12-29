import { compositionSpacing, layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const cardMeta = {
  component: "Card",
  source: "components/ui/card.tsx",
  exports: ["Card", "CardHeader", "CardFooter", "CardTitle", "CardAction", "CardDescription", "CardContent"],
  aliases: ["Card", "CardHeader", "CardFooter", "CardTitle", "CardAction", "CardDescription", "CardContent", "card body"],
  status: "documented",
  whenToUse: ["Existing bordered surfaces composed with headers, bodies, actions and footers; reuse RecipeCardBody and planner-slot-card for image cards.", "Card body/header/footer spacing is an approved composition exception, not a general control-restyling allowance."],
  whenNotToUse: [{ when: "Adding decorative elevation to a page header", why: "Headers preserve the existing flat page structure.", instead: "Use the existing topbar and page layout." }],
  example: '<CardHeader className="flex-1 px-card-x py-card-y">',
  exampleSource: "components/recipes/recipe-card-body.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  allowedClasses: [...layoutOnly.allowedClasses, compositionSpacing],
  contracts: {
    CardTitle: layoutOnly,
    CardDescription: layoutOnly,
    CardAction: layoutOnly,
  },
  exceptions: [
    { source: "components/recipes/recipe-page/people-section.tsx", exports: ["Card"], reason: "Existing approved flat People card composition.", allowedClasses: ["^rounded-md$", "^shadow-none$", "^transition-colors$", "^(?:hover|focus-within):bg-muted/40$"], allowedStyles: [] },
    { source: "components/recipes/recipe-card-body.tsx", exports: ["Card"], reason: "Existing shared interactive image-card body.", allowedClasses: ["^card-interactive$", "^cursor-pointer$"], allowedStyles: [] },
  ],
  unresolved: ["Do not infer blanket surface, radius or shadow permissions from other legacy card classes. Unlisted product-specific surface exceptions need source-scoped review."],
} satisfies ComponentMeta;

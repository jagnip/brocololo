import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const tooltipMeta = {
  component: "Tooltip",
  source: "components/ui/tooltip.tsx",
  exports: ["Tooltip", "TooltipTrigger", "TooltipContent", "TooltipProvider"],
  aliases: ["Tooltip", "TooltipTrigger", "TooltipContent", "TooltipProvider", "toggletip", "field guidance"],
  status: "documented",
  whenToUse: ["Existing contextual help; primitive switches hover tooltip to touch toggletip and keeps focus on the trigger. Label's tooltip props own field guidance."],
  whenNotToUse: [],
  example: '<TooltipProvider delayDuration={0}>',
  exampleSource: "components/ui/sidebar.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

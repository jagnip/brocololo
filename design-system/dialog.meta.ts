import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const dialogMeta = {
  component: "Dialog",
  source: "components/ui/dialog.tsx",
  exports: ["Dialog", "DialogClose", "DialogContent", "DialogDescription", "DialogFooter", "DialogHeader", "DialogOverlay", "DialogPortal", "DialogTitle", "DialogTrigger"],
  aliases: ["Dialog", "DialogClose", "DialogContent", "DialogDescription", "DialogFooter", "DialogHeader", "DialogOverlay", "DialogPortal", "DialogTitle", "DialogTrigger", "modal form"],
  variants: { "DialogContent.showCloseButton": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing modal forms/editors with title, description and existing focus/close behavior. Use TaskPanel for responsive task panels."],
  whenNotToUse: [],
  example: '<DialogDescription>{description}</DialogDescription>',
  exampleSource: "components/ui/command.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["Existing dialog title primitives have not yet been updated to type-h2."],
} satisfies ComponentMeta;

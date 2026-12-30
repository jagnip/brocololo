import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const alertDialogMeta = {
  component: "AlertDialog",
  source: "components/ui/alert-dialog.tsx",
  exports: ["AlertDialog", "AlertDialogAction", "AlertDialogCancel", "AlertDialogContent", "AlertDialogDescription", "AlertDialogFooter", "AlertDialogHeader", "AlertDialogOverlay", "AlertDialogPortal", "AlertDialogTitle", "AlertDialogTrigger"],
  aliases: ["AlertDialog", "AlertDialogAction", "AlertDialogCancel", "AlertDialogContent", "AlertDialogDescription", "AlertDialogFooter", "AlertDialogHeader", "AlertDialogOverlay", "AlertDialogPortal", "AlertDialogTitle", "AlertDialogTrigger", "confirmation"],
  status: "documented",
  whenToUse: ["Existing confirmation flows, retaining their explicit consequence description and cancel/action controls."],
  whenNotToUse: [{ when: "Editing quantities inside a confirmation-only task", why: "Quantity editing is a form task, not confirmation.", instead: "Reuse the existing Dialog form composition for editing." }],
  example: '<AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>',
  exampleSource: "components/groceries/groceries-delete-list-dialog.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["The release 2 type-h2 title target is not yet implemented in the immutable primitive.", "AlertDialogAction exposes no destructive variant. Existing destructive caller styling is observed, not a new global restyle permission; resolve the confirmation action contract before enforcing that case."],
} satisfies ComponentMeta;

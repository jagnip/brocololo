import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const alertMeta = {
  component: "Alert",
  source: "components/ui/alert.tsx",
  exports: ["Alert", "AlertTitle", "AlertDescription"],
  aliases: ["Alert", "AlertTitle", "AlertDescription", "inline error"],
  variants: { "Alert.variant": ["default", "destructive"] },
  status: "documented",
  whenToUse: ["Existing inline messages with a title and description, destructive for errors."],
  whenNotToUse: [],
  example: '<Alert variant="destructive">\n            <AlertTitle>Couldn&apos;t save shopping item</AlertTitle>\n            <AlertDescription>{submitError}</AlertDescription>\n          </Alert>',
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const textareaMeta = {
  component: "Textarea",
  source: "components/ui/textarea.tsx",
  exports: ["Textarea"],
  aliases: ["Textarea", "multiline native input"],
  status: "documented",
  whenToUse: ["Existing multiline recipe/form input under Label or FormLabel with primitive-owned placeholder, focus, invalid and disabled states."],
  whenNotToUse: [],
  example: "<Textarea {...field} />",
  exampleSource: "components/recipes/form/recipe-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

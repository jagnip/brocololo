import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const formMeta = {
  component: "Form",
  source: "components/ui/form.tsx",
  exports: ["Form", "FormItem", "FormLabel", "FormControl", "FormDescription", "FormMessage", "FormField"],
  aliases: ["Form", "FormItem", "FormLabel", "FormControl", "FormDescription", "FormMessage", "FormField", "RHF form"],
  nonComponentExports: ["useFormField"],
  status: "documented",
  whenToUse: ["Existing react-hook-form provider/field/item composition with associated control, description and error message.", "FormLabel inherits Label's optional marker and eyebrow; errors use its destructive validation state."],
  whenNotToUse: [{ when: 'Typing "(optional)" in the field label', why: "The optional marker owns its sentence-case caption styling and accessible text.", instead: "Use FormLabel optional." }],
  example: '<FormItem>\n                  <FormLabel>Name</FormLabel>\n                  <FormControl>\n                    <Input {...field} />\n                  </FormControl>\n                  <FormMessage />\n                </FormItem>',
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;

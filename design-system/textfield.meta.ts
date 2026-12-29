import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const textfieldMeta = {
  component: "TextField",
  source: "components/ui/textfield.tsx",
  exports: ["Input", "TextField", "JollyTextField", "TextArea"],
  aliases: ["Input", "TextField", "JollyTextField", "TextArea", "React Aria Input", "AriaInput", "AriaTextArea"],
  nonComponentExports: ["JollyTextFieldProps"],
  variants: { "JollyTextField.textArea": ["true", "false"] },
  status: "unresolved",
  unresolved: ["No product caller found. Keep the available React Aria API distinct from native ui/input and ui/textarea; do not enforce a guessed preference between them. Example is the existing internal composition."],
  whenToUse: ["Existing React Aria TextField/Input/TextArea composition with field Label and FieldError; JollyTextField combines these pieces."],
  whenNotToUse: [],
  example: "{textArea ? <TextArea /> : <Input />}",
  exampleSource: "components/ui/textfield.tsx",
  exampleKind: "implementation",
  ...layoutOnly,
} satisfies ComponentMeta;

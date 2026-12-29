import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const searchfieldMeta = {
  component: "SearchField",
  source: "components/ui/searchfield.tsx",
  exports: ["SearchField", "SearchFieldGroup", "SearchFieldInput", "SearchFieldClear", "JollySearchField"],
  aliases: ["SearchField", "SearchFieldGroup", "SearchFieldInput", "SearchFieldClear", "JollySearchField", "search input"],
  nonComponentExports: ["JollySearchFieldProps"],
  status: "documented",
  whenToUse: ["Existing React Aria search composition with clear affordance; SearchInput owns URL/debounce and pending-result behavior."],
  whenNotToUse: [],
  example: "<SearchFieldInput placeholder={placeholder} />",
  exampleSource: "components/search.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["JollySearchField is available but has no observed product caller; do not enforce its selection over the existing SearchInput."],
} satisfies ComponentMeta;

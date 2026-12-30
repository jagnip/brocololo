"use client";

// PROTOTYPE — every field-shaped control in the app, empty and filled, rendered from the real
// components. Delete with /proto.
import { useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown, Pencil, SearchIcon, Store, XIcon } from "lucide-react";
import { SearchInput } from "@/components/search";
import { FamilyMemberMultiSelect } from "@/components/planner/family-member-multi-select";
import { SlotAudienceSelect } from "@/components/planner/slot-audience-select";
import { WeekPicker, type DateRangeValue } from "@/components/planner/date-range-picker";
import { EditableCaloriesField } from "@/components/recipes/editable-calories-field";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker-rac";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import MultipleSelector, { type Option } from "@/components/ui/multiselect";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SearchableSelectWithAction } from "@/components/ui/searchable-select-with-action";
import { SearchField, SearchFieldClear, SearchFieldInput } from "@/components/ui/searchfield";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input as AriaInput, TextField } from "@/components/ui/textfield";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import {
  ingredientsToSearchableSelectOptions,
  renderIngredientSearchIcon,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import { CATEGORIES, ITEMS } from "../_shared/mock-data";

export type Specimen = {
  id: string;
  name: string;
  /**
   * entry: you type the value. choice: you pick it from a list or calendar. inline: a compact field
   * inside a dense row. button: looks like a control but is an action, so it keeps Button styling.
   */
  role: "entry" | "choice" | "inline" | "button";
  /** CSS selector for the bordered shell when the first bordered element isn't it (e.g. steppers). */
  shell?: string;
  /** Grows with content, so only a minimum height applies. */
  multiline?: boolean;
  source: string;
  empty: ReactNode;
  filled: ReactNode;
};

const MEMBERS: FamilyMemberRow[] = [
  { id: "m1", name: "Jagoda", isSelf: true, sortOrder: 0, portionMultiplier: 1 },
  { id: "m2", name: "Nelson", isSelf: false, sortOrder: 1, portionMultiplier: 1 },
  { id: "m3", name: "Aleksandra Wiśniewska-Kowalczyk", isSelf: false, sortOrder: 2, portionMultiplier: 0.5 },
];
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c.id, label: c.name }));
const INGREDIENT_OPTIONS = ingredientsToSearchableSelectOptions(
  ITEMS.slice(0, 12).map((i) => ({ id: i.id, name: i.name, brand: null, icon: i.icon })),
);
const MULTI_OPTIONS: Option[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
];

function Controlled<T>({ initial, children }: { initial: T; children: (value: T, set: (v: T) => void) => ReactNode }) {
  const [value, setValue] = useState<T>(initial);
  return <>{children(value, setValue)}</>;
}

/** Same composition as components/search.tsx, without URL wiring, so a filled state can render. */
function SearchFieldFilled() {
  return (
    <SearchField defaultValue="Feta" aria-label="Search">
      <FieldGroup>
        <SearchIcon aria-hidden className="size-4 text-muted-foreground" />
        <SearchFieldInput placeholder="Search items" />
        <SearchFieldClear>
          <XIcon aria-hidden className="size-4" />
        </SearchFieldClear>
      </FieldGroup>
    </SearchField>
  );
}

/** The Groceries layout trigger from the Split by object prototype: Button outline styled as a field. */
function LayoutTrigger({ label }: { label: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="w-full justify-start">
          <Store className="text-muted-foreground" aria-hidden />
          <span className="min-w-0 truncate">{label}</span>
          <ChevronDown className="ml-auto text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem>Default</DropdownMenuItem>
        <DropdownMenuItem>Continente Colombo</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const WEEK: DateRangeValue = { start: "2026-12-29", end: "2027-01-04" };

export const SPECIMENS: Specimen[] = [
  {
    id: "input",
    name: "Input",
    role: "entry",
    source: "components/ui/input.tsx",
    empty: <Input placeholder="e.g. Lidl, Tesco" aria-label="Input empty" />,
    filled: <Input defaultValue="Continente Colombo" aria-label="Input filled" />,
  },
  {
    id: "input-sm",
    name: "Input · sm",
    role: "inline",
    source: "components/ui/input.tsx",
    empty: <Input size="sm" placeholder="e.g. 250" aria-label="Input sm empty" />,
    filled: <Input size="sm" defaultValue="250" aria-label="Input sm filled" />,
  },
  {
    id: "textarea",
    name: "Textarea",
    role: "entry",
    multiline: true,
    source: "components/ui/textarea.tsx",
    empty: <Textarea placeholder="e.g. Ask for the ripe ones" aria-label="Textarea empty" />,
    filled: <Textarea defaultValue="Ask for the ripe ones" aria-label="Textarea filled" />,
  },
  {
    id: "textfield",
    name: "TextField (React Aria)",
    role: "entry",
    source: "components/ui/textfield.tsx",
    empty: (
      <TextField aria-label="TextField empty">
        <AriaInput placeholder="e.g. Weekend shop" />
      </TextField>
    ),
    filled: (
      <TextField aria-label="TextField filled" defaultValue="Weekend shop">
        <AriaInput />
      </TextField>
    ),
  },
  {
    id: "search",
    name: "SearchInput",
    role: "entry",
    source: "components/search.tsx · ui/searchfield.tsx",
    empty: <SearchInput placeholder="Search items" queryParam="proto-search" />,
    filled: <SearchFieldFilled />,
  },
  {
    id: "calories",
    name: "EditableCaloriesField",
    role: "inline",
    source: "components/recipes/editable-calories-field.tsx",
    empty: <EditableCaloriesField value={null} placeholder="540" ariaLabel="Calories empty" onChange={() => undefined} />,
    filled: <EditableCaloriesField value={620} placeholder="540" ariaLabel="Calories filled" onChange={() => undefined} />,
  },
  {
    id: "stepper",
    name: "QuantityStepper",
    role: "entry",
    shell: "[data-slot=input]",
    source: "components/ui/quantity-stepper.tsx",
    empty: <Controlled initial={null as number | null}>{(v, set) => <QuantityStepper value={v} onValueChange={set} editable ariaLabel="Meals empty" />}</Controlled>,
    filled: <Controlled initial={4 as number | null}>{(v, set) => <QuantityStepper value={v} onValueChange={set} editable ariaLabel="Meals filled" />}</Controlled>,
  },
  {
    id: "select",
    name: "Select",
    role: "choice",
    source: "components/ui/select.tsx",
    empty: (
      <Select allowInlineClear={false}>
        <SelectTrigger className="w-full" aria-label="Select empty">
          <SelectValue placeholder="Select unit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="g">grams</SelectItem>
          <SelectItem value="ml">millilitres</SelectItem>
        </SelectContent>
      </Select>
    ),
    filled: (
      <Select defaultValue="g" allowInlineClear={false}>
        <SelectTrigger className="w-full" aria-label="Select filled">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="g">grams</SelectItem>
          <SelectItem value="ml">millilitres</SelectItem>
        </SelectContent>
      </Select>
    ),
  },
  {
    id: "select-sm",
    name: "Select · sm",
    role: "inline",
    source: "components/ui/select.tsx",
    empty: (
      <Select allowInlineClear={false}>
        <SelectTrigger size="sm" className="w-full" aria-label="Select sm empty">
          <SelectValue placeholder="Unit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="g">g</SelectItem>
        </SelectContent>
      </Select>
    ),
    filled: (
      <Select defaultValue="g" allowInlineClear={false}>
        <SelectTrigger size="sm" className="w-full" aria-label="Select sm filled">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="g">g</SelectItem>
        </SelectContent>
      </Select>
    ),
  },
  {
    id: "searchable",
    name: "SearchableSelect",
    role: "choice",
    source: "components/ui/searchable-select.tsx",
    empty: (
      <Controlled initial={null as string | null}>
        {(v, set) => (
          <SearchableSelect options={CATEGORY_OPTIONS} value={v} onValueChange={set} placeholder="Category" searchPlaceholder="Search categories…" emptyLabel="No category found." allowClear clearLabel="Clear category" className="w-full" />
        )}
      </Controlled>
    ),
    filled: (
      <Controlled initial={"pantry" as string | null}>
        {(v, set) => (
          <SearchableSelect options={CATEGORY_OPTIONS} value={v} onValueChange={set} placeholder="Category" searchPlaceholder="Search categories…" emptyLabel="No category found." allowClear clearLabel="Clear category" className="w-full" />
        )}
      </Controlled>
    ),
  },
  {
    id: "searchable-icon",
    name: "SearchableSelect · ingredient",
    role: "choice",
    source: "searchable-select.tsx + ingredient-searchable-select-labels.tsx",
    empty: (
      <Controlled initial={null as string | null}>
        {(v, set) => (
          <SearchableSelect options={INGREDIENT_OPTIONS} value={v} onValueChange={set} placeholder="Add items…" searchPlaceholder="Search" emptyLabel="No item found." allowClear={false} renderIcon={renderIngredientSearchIcon} className="w-full" />
        )}
      </Controlled>
    ),
    filled: (
      <Controlled initial={"i1" as string | null}>
        {(v, set) => (
          <SearchableSelect options={INGREDIENT_OPTIONS} value={v} onValueChange={set} placeholder="Add items…" searchPlaceholder="Search" emptyLabel="No item found." allowClear={false} renderIcon={renderIngredientSearchIcon} className="w-full" />
        )}
      </Controlled>
    ),
  },
  {
    id: "searchable-linked",
    name: "SearchableSelect · linked",
    role: "choice",
    source: "searchable-select.tsx (getSelectedOptionHref)",
    empty: (
      <Controlled initial={null as string | null}>
        {(v, set) => (
          <SearchableSelect options={INGREDIENT_OPTIONS} value={v} onValueChange={set} placeholder="Ingredient" searchPlaceholder="Search" emptyLabel="No item found." getSelectedOptionHref={() => "#"} renderIcon={renderIngredientSearchIcon} className="w-full" />
        )}
      </Controlled>
    ),
    filled: (
      <Controlled initial={"i4" as string | null}>
        {(v, set) => (
          <SearchableSelect options={INGREDIENT_OPTIONS} value={v} onValueChange={set} placeholder="Ingredient" searchPlaceholder="Search" emptyLabel="No item found." getSelectedOptionHref={() => "#"} renderIcon={renderIngredientSearchIcon} className="w-full" />
        )}
      </Controlled>
    ),
  },
  {
    id: "searchable-action",
    name: "SearchableSelectWithAction",
    role: "choice",
    source: "components/ui/searchable-select-with-action.tsx",
    empty: (
      <Controlled initial={null as string | null}>
        {(v, set) => (
          <SearchableSelectWithAction options={INGREDIENT_OPTIONS} value={v} onValueChange={set} placeholder="Ingredient" searchPlaceholder="Search" emptyLabel="No item found." actionAriaLabel="Edit ingredient" actionIcon={<Pencil />} actionDisabled onActionClick={() => undefined} renderIcon={renderIngredientSearchIcon} />
        )}
      </Controlled>
    ),
    filled: (
      <Controlled initial={"i6" as string | null}>
        {(v, set) => (
          <SearchableSelectWithAction options={INGREDIENT_OPTIONS} value={v} onValueChange={set} placeholder="Ingredient" searchPlaceholder="Search" emptyLabel="No item found." actionAriaLabel="Edit ingredient" actionIcon={<Pencil />} onActionClick={() => undefined} renderIcon={renderIngredientSearchIcon} />
        )}
      </Controlled>
    ),
  },
  {
    id: "layout-trigger",
    name: "Field-styled menu button",
    role: "choice",
    source: "Button outline + DropdownMenu (Groceries layout)",
    empty: <LayoutTrigger label="Default" />,
    filled: <LayoutTrigger label="Continente Colombo" />,
  },
  {
    id: "multiselect",
    name: "MultipleSelector",
    role: "choice",
    multiline: true,
    source: "components/ui/multiselect.tsx",
    empty: <MultipleSelector options={MULTI_OPTIONS} placeholder="Meal occasion" hidePlaceholderWhenSelected />,
    filled: <MultipleSelector options={MULTI_OPTIONS} defaultOptions={MULTI_OPTIONS} value={MULTI_OPTIONS.slice(0, 2)} placeholder="Meal occasion" hidePlaceholderWhenSelected />,
  },
  {
    id: "family",
    name: "FamilyMemberMultiSelect",
    role: "choice",
    multiline: true,
    source: "components/planner/family-member-multi-select.tsx",
    empty: <Controlled initial={[] as string[]}>{(v, set) => <FamilyMemberMultiSelect familyMembers={MEMBERS} value={v} onChange={set} />}</Controlled>,
    filled: <Controlled initial={["m1", "m2"]}>{(v, set) => <FamilyMemberMultiSelect familyMembers={MEMBERS} value={v} onChange={set} />}</Controlled>,
  },
  {
    id: "audience",
    name: "SlotAudienceSelect",
    role: "button",
    source: "components/planner/slot-audience-select.tsx",
    empty: <Controlled initial={[] as string[]}>{(v, set) => <SlotAudienceSelect familyMembers={MEMBERS} value={v} onChange={set} />}</Controlled>,
    filled: <Controlled initial={["m1", "m2", "m3"]}>{(v, set) => <SlotAudienceSelect familyMembers={MEMBERS} value={v} onChange={set} />}</Controlled>,
  },
  {
    id: "date",
    name: "DatePicker",
    role: "choice",
    source: "components/ui/date-picker-rac.tsx",
    empty: <Controlled initial="">{(v, set) => <DatePicker value={v} onChange={set} />}</Controlled>,
    filled: <Controlled initial="2026-12-30">{(v, set) => <DatePicker value={v} onChange={set} />}</Controlled>,
  },
  {
    id: "week",
    name: "WeekPicker",
    role: "choice",
    source: "components/planner/date-range-picker.tsx",
    empty: <Controlled initial={WEEK}>{(v, set) => <WeekPicker value={v} onChange={set} compact />}</Controlled>,
    filled: <Controlled initial={WEEK}>{(v, set) => <WeekPicker value={v} onChange={set} />}</Controlled>,
  },
];

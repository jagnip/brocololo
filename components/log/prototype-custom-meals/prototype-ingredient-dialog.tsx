"use client";

// PROTOTYPE: "New ingredient" dialog for the Log custom-meals prototype.
// Save to Catalog (unchecked by default) shows name and nutrition per 100 g only. Checking it shows
// the real Catalog IngredientForm with every field, including the icon, units and shopping info.
// The real form's values go to `onSubmitCatalog` instead of the server actions: nothing is saved.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { XIcon } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import IngredientForm from "@/components/ingredients/form/ingredient-form";
import type { IngredientFormValues } from "@/lib/validations/ingredient";
import { preventAutoFocusOnTouch } from "./use-visual-viewport";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  logOnlyIngredientSchema,
  type LogOnlyIngredientFormValues,
} from "@/lib/validations/ingredient";
import {
  type IngredientDraft,
  type IngredientFormDeps,
  type ProtoIngredient,
} from "./use-prototype-log-state";

// The footer lives outside both forms, so its submit button targets whichever form is showing.
const CATALOG_FORM_ID = "proto-ingredient-catalog-form";
const LOG_ONLY_FORM_ID = "proto-ingredient-log-only-form";
// Keeps the dialog off the viewport edges, matching its `w-[calc(100vw-1rem)]` side margin.
const VIEWPORT_MARGIN_PX = 16;

export type IngredientDialogTarget =
  | { mode: "create"; initialName: string }
  | { mode: "edit"; ingredient: ProtoIngredient };

type Props = {
  target: IngredientDialogTarget | null;
  deps: IngredientFormDeps;
  maxHeight?: number;
  onClose: () => void;
  onSubmitCatalog: (values: IngredientFormValues) => void;
  onSubmitLogOnly: (draft: IngredientDraft) => void;
};

export function PrototypeIngredientDialog({
  target,
  deps,
  maxHeight,
  onClose,
  onSubmitCatalog,
  onSubmitLogOnly,
}: Props) {
  return (
    <Dialog
      open={target != null}
      onOpenChange={(open) => (!open ? onClose() : null)}
    >
      {/* Width matches CreateIngredientDialog. Header and footer are fixed; only the body between them
          scrolls, so the scrollbar stays inside the fields. Height is capped to the space above the
          keyboard, minus a margin so the dialog never touches the viewport edges. */}
      <DialogContent
        className="flex max-h-[90dvh] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] flex-col gap-0 overflow-hidden p-0 sm:w-[min(48rem,calc(100vw-3rem))] sm:max-w-3xl"
        style={
          maxHeight ? { maxHeight: maxHeight - VIEWPORT_MARGIN_PX } : undefined
        }
        onOpenAutoFocus={preventAutoFocusOnTouch}
        // The header renders its own close button so the ✕ centres on the title row.
        showCloseButton={false}
      >
        {target ? (
          <DialogBody
            // Remount per target so each open starts from its own defaults.
            key={target.mode === "edit" ? target.ingredient.id : "create"}
            target={target}
            deps={deps}
            onClose={onClose}
            onSubmitCatalog={onSubmitCatalog}
            onSubmitLogOnly={onSubmitLogOnly}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function DialogBody({
  target,
  deps,
  onClose,
  onSubmitCatalog,
  onSubmitLogOnly,
}: Omit<Props, "target" | "maxHeight"> & { target: IngredientDialogTarget }) {
  const isEdit = target.mode === "edit";
  const existing = isEdit ? target.ingredient : null;
  // A Catalog ingredient is edited in the Catalog form only: there is no going back to log-only.
  const isCatalogEdit = existing?.source === "catalog";
  // Otherwise log-only by default (new or existing); ticking Save to Catalog opts into the full form.
  const [saveToCatalog, setSaveToCatalog] = useState(isCatalogEdit);
  return (
    <>
      {/* Default DialogTitle size like every other app dialog; ✕ sits in the same row, centred.
          Bordered fixed header, as in LogPresetsDialog. */}
      <DialogHeader className="shrink-0 flex-row items-center justify-between gap-item border-b p-4 text-left sm:p-6">
        <DialogTitle>
          {isEdit ? "Edit ingredient" : "Create ingredient"}
        </DialogTitle>
        <DialogClose asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="-my-2 -mr-2 shrink-0"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </Button>
        </DialogClose>
      </DialogHeader>

      {/* The only scroller. One column at the Catalog form's rhythm (`space-y-5`). */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {/* A Catalog ingredient has no checkbox: it can't go back to log-only. */}
        {isCatalogEdit ? null : (
          // Checkbox row pattern from GroceryMealSelectionDialog: Label wraps control and text.
          <Label
            htmlFor="proto-save-to-catalog"
            className="flex cursor-pointer items-start gap-3 font-normal normal-case tracking-normal text-foreground"
          >
            <Checkbox
              id="proto-save-to-catalog"
              className="mt-0.5 size-5 shrink-0"
              checked={saveToCatalog}
              onCheckedChange={(checked) => setSaveToCatalog(checked === true)}
            />
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block type-body font-medium">
                Save to Catalog
              </span>
              <span className="block type-caption text-muted-foreground">
                {saveToCatalog
                  ? "Available in search, recipes and Usuals."
                  : "Only in this meal. It won't appear in search."}
              </span>
            </span>
          </Label>
        )}

        {/* Both forms stay mounted so switching the checkbox never loses what was typed. */}
        {/* Its own Create/Cancel row is dropped; the dialog footer submits it through `formId`. */}
        <div hidden={!saveToCatalog} className="[&_h1]:sr-only">
          <IngredientForm
            mode="dialog"
            formId={CATALOG_FORM_ID}
            hideActions
            categories={deps.categories}
            units={deps.units}
            gramsUnitId={deps.gramsUnitId}
            iconOptions={deps.iconOptions}
            initialName={isEdit ? undefined : target.initialName}
            ingredient={
              existing
                ? {
                    id: existing.id,
                    userId: "prototype-user",
                    name: existing.name,
                    brand: existing.brand,
                    descriptor: existing.descriptor,
                    icon: existing.icon ?? null,
                    supermarketUrl: null,
                    calories: existing.calories,
                    proteins: existing.proteins,
                    fats: existing.fats,
                    carbs: existing.carbs,
                    // The Log options carry the category name, not its id.
                    categoryId:
                      deps.categories.find(
                        (category) => category.name === existing.categoryName,
                      )?.id ?? "",
                    groceryIngredient: null,
                    // Catalog ingredients keep their own units; log-only ones start from grams.
                    ...(isCatalogEdit
                      ? {
                          defaultUnitId: existing.defaultUnitId,
                          unitConversions: existing.units.map((unit) => ({
                            unitId: unit.unitId,
                            gramsPerUnit: unit.gramsPerUnit,
                            unit: { id: unit.unitId, name: unit.name },
                          })),
                        }
                      : {
                          defaultUnitId: deps.gramsUnitId,
                          unitConversions: [
                            {
                              unitId: deps.gramsUnitId,
                              gramsPerUnit: 1,
                              unit: { id: deps.gramsUnitId, name: "g" },
                            },
                          ],
                        }),
                  }
                : undefined
            }
            onSubmitValues={onSubmitCatalog}
            onCancel={onClose}
          />
        </div>

        {isCatalogEdit ? null : (
          <div hidden={saveToCatalog}>
            <LogOnlyIngredientForm
              defaultValues={
                existing
                  ? {
                      name: existing.name,
                      calories: existing.calories,
                      fats: existing.fats,
                      carbs: existing.carbs,
                      proteins: existing.proteins,
                    }
                  : {
                      name: isEdit ? "" : target.initialName,
                      calories: null,
                      fats: null,
                      carbs: null,
                      proteins: null,
                    }
              }
              onSubmit={onSubmitLogOnly}
            />
          </div>
        )}
      </div>

      {/* Fixed footer, outside the scroller: [Cancel][Primary] right-aligned, stacked on mobile. */}
      <DialogFooter className="shrink-0 border-t p-4 sm:px-6">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          form={saveToCatalog ? CATALOG_FORM_ID : LOG_ONLY_FORM_ID}
        >
          {isEdit ? "Update ingredient" : "Create ingredient"}
        </Button>
      </DialogFooter>
    </>
  );
}

const NUTRITION_FIELDS = [
  { name: "calories", label: "Calories", placeholder: "Enter calories" },
  { name: "fats", label: "Fats", placeholder: "Enter fats" },
  { name: "carbs", label: "Carbs", placeholder: "Enter carbs" },
  { name: "proteins", label: "Proteins", placeholder: "Enter proteins" },
] as const;

/**
 * Log-only ingredient: name and nutrition per 100 g. Same schema subset, react-hook-form setup,
 * FormItem/FormMessage markup and number-input handling as the Catalog IngredientForm, so each
 * field shows its own message below it, on submit, then re-validates as the user types.
 */
function LogOnlyIngredientForm({
  defaultValues,
  onSubmit,
}: {
  defaultValues: LogOnlyIngredientFormValues;
  onSubmit: (draft: IngredientDraft) => void;
}) {
  const form = useForm<LogOnlyIngredientFormValues>({
    resolver: zodResolver(logOnlyIngredientSchema),
    defaultValues,
  });

  return (
    <Form {...form}>
      <form
        id={LOG_ONLY_FORM_ID}
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          // Enter submits too. Stop the event reaching the sheet's React tree through the portal.
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit((values) => {
            const parsed = logOnlyIngredientSchema.parse(values);
            onSubmit({
              name: parsed.name,
              calories: String(parsed.calories),
              fats: String(parsed.fats),
              carbs: String(parsed.carbs),
              proteins: String(parsed.proteins),
            });
          })(event);
        }}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* Same grid as the Catalog form's nutrition row. */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-5 md:grid-cols-4 md:gap-2">
          {NUTRITION_FIELDS.map((nutrition) => (
            <FormField
              key={nutrition.name}
              control={form.control}
              name={nutrition.name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{nutrition.label}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder={nutrition.placeholder}
                      value={(field.value as number | null | undefined) ?? ""}
                      // Cleared input stays null, as in the Catalog form, so the required check fires.
                      onChange={(event) =>
                        field.onChange(
                          event.target.value === ""
                            ? null
                            : Number(event.target.value),
                        )
                      }
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
        </div>
      </form>
    </Form>
  );
}

"use client";

import { useRef, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { createIngredientAction } from "@/actions/ingredient-actions";
import { createShoppingItemAction } from "@/actions/shopping-item-actions";
import { IconPicker } from "@/components/ingredients/form/icon-picker";
import { CreateUnitDialog } from "@/components/ingredients/form/create-unit-dialog";
import { RenameUnitDialog } from "@/components/ingredients/form/rename-unit-dialog";
import { TopbarConfigController } from "@/components/topbar-config";
import { Subheader } from "@/components/recipes/recipe-page/subheader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  SegmentedFilterButton,
  SegmentedFilterGroup,
} from "@/components/ui/segmented-filter-button";
import { makeIngredientSchema } from "@/lib/validations/ingredient";
import { createShoppingItemSchema } from "@/lib/validations/shopping-item";
import type { UnitType } from "@/types/unit";

type Draft = {
  name: string;
  categoryId: string;
  icon: string | null;
  descriptor: string;
  brand: string;
  supermarketUrl: string;
  additionalInfo: string;
  substitutionNote: string;
  calories: string;
  fats: string;
  carbs: string;
  proteins: string;
  ingredientDefaultUnitId: string;
  shoppingDefaultUnitId: string;
  defaultAmount: string;
  unitConversions: { unitId: string; gramsPerUnit: number }[];
};
type Kind = "INGREDIENT" | "SHOPPING_ITEM";

export function CatalogCreateForm({
  categories,
  units,
  gramsUnitId,
  iconOptions,
  isAdmin,
}: {
  categories: { id: string; name: string; applicability: Kind[] }[];
  units: UnitType[];
  gramsUnitId: string;
  iconOptions: string[];
  isAdmin: boolean;
}) {
  const form = useForm<Draft>({
    defaultValues: {
      name: "",
      categoryId: "",
      icon: null,
      descriptor: "",
      brand: "",
      supermarketUrl: "",
      additionalInfo: "",
      substitutionNote: "",
      calories: "",
      fats: "",
      carbs: "",
      proteins: "",
      ingredientDefaultUnitId: gramsUnitId,
      shoppingDefaultUnitId: "",
      defaultAmount: "",
      unitConversions: [{ unitId: gramsUnitId, gramsPerUnit: 1 }],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "unitConversions",
  });
  const categoryId = useWatch({ control: form.control, name: "categoryId" });
  const conversions = useWatch({
    control: form.control,
    name: "unitConversions",
  });
  const [otherKind, setOtherKind] = useState<Kind | null>(null);
  const [visibility, setVisibility] = useState<"public" | "private">(
    isAdmin ? "public" : "private",
  );
  const [availableUnits, setAvailableUnits] = useState(units);
  const [createUnit, setCreateUnit] = useState<{
    index: number;
    name: string;
  } | null>(null);
  const [renameUnit, setRenameUnit] = useState<UnitType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const category = categories.find((entry) => entry.id === categoryId);
  const applicable =
    category?.applicability.filter(
      (kind) => kind === "INGREDIENT" || kind === "SHOPPING_ITEM",
    ) ?? [];
  const kind =
    applicable.length === 1
      ? applicable[0]
      : applicable.length > 1
        ? otherKind
        : null;
  const typeName =
    kind === "INGREDIENT"
      ? "ingredient"
      : kind === "SHOPPING_ITEM"
        ? "shopping item"
        : "item";
  const submitting = form.formState.isSubmitting;

  async function submit(values: Draft) {
    setError(null);
    if (!kind) {
      setError(category ? "Choose an item type." : "Choose a category.");
      return;
    }
    const shared = {
      name: values.name,
      categoryId: values.categoryId,
      icon: values.icon,
      descriptor: values.descriptor,
      brand: values.brand,
      supermarketUrl: values.supermarketUrl || null,
    };
    const input =
      kind === "INGREDIENT"
        ? {
            ...shared,
            calories: values.calories,
            fats: values.fats,
            carbs: values.carbs,
            proteins: values.proteins,
            defaultUnitId: values.ingredientDefaultUnitId,
            unitConversions: values.unitConversions,
            groceryAdditionalInfo: values.additionalInfo,
            grocerySubstitutionNote: values.substitutionNote,
            visibility:
              visibility === "public"
                ? ("global" as const)
                : ("private" as const),
          }
        : {
            ...shared,
            defaultAmount: values.defaultAmount,
            defaultUnitId: values.shoppingDefaultUnitId || null,
            additionalInfo: values.additionalInfo,
            substitutionNote: values.substitutionNote,
            visibility,
          };
    const parsed =
      kind === "INGREDIENT"
        ? makeIngredientSchema(gramsUnitId).safeParse(input)
        : createShoppingItemSchema.safeParse(input);
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Check the form and try again.",
      );
      return;
    }
    try {
      const result =
        kind === "INGREDIENT"
          ? await createIngredientAction(
              input as Parameters<typeof createIngredientAction>[0],
            )
          : await createShoppingItemAction(input);
      if (result?.type === "error") setError(result.message);
    } catch (caught) {
      unstable_rethrow(caught);
      setError("Could not save item. Try again.");
    }
  }

  async function runSubmit() {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      await form.handleSubmit(submit)();
    } finally {
      inFlight.current = false;
    }
  }

  const textField = (
    name:
      | "name"
      | "descriptor"
      | "brand"
      | "supermarketUrl"
      | "additionalInfo"
      | "substitutionNote"
      | "calories"
      | "fats"
      | "carbs"
      | "proteins"
      | "defaultAmount",
    label: string,
    optional = false,
    wide = false,
    numeric = false,
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={wide ? "md:col-span-2" : undefined}>
          <FormLabel optional={optional}>{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              type={
                numeric ? "number" : name === "supermarketUrl" ? "url" : "text"
              }
              min={numeric ? 0 : undefined}
              step={numeric ? "0.01" : undefined}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
  const grid = "grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-2 lg:grid-cols-4";

  return (
    <Form {...form}>
      <TopbarConfigController
        config={{
          breadcrumbs: [
            { label: "Catalog", href: "/catalog" },
            { label: "Create item" },
          ],
          actions: [
            {
              id: "cancel",
              label: "Cancel",
              href: "/catalog",
              variant: "outline",
              size: "default",
            },
            {
              id: "create",
              size: "default",
              label: submitting ? "Saving…" : `Create ${typeName}`,
              onClick: () => {
                void runSubmit();
              },
              disabled: submitting,
              ariaBusy: submitting,
            },
          ],
        }}
      />
      <form
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void runSubmit();
        }}
      >
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Could not save item</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <section className="space-y-2">
          <Subheader>Details</Subheader>
          <div className={grid}>
            {textField("name", "Name", false, true)}
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <SearchableSelect
                      options={categories
                        .filter((c) => c.applicability.length > 0)
                        .map((c) => ({ value: c.id, label: c.name }))}
                      value={field.value || null}
                      onValueChange={(value) => field.onChange(value ?? "")}
                      placeholder="Select category"
                      searchPlaceholder="Search categories"
                      emptyLabel="No category found"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel optional>Icon</FormLabel>
                  <FormControl>
                    <IconPicker
                      value={field.value}
                      onChange={field.onChange}
                      options={iconOptions}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {textField("descriptor", "Description", true)}
            {textField("brand", "Brand", true)}
            {isAdmin ? (
              <div className="grid gap-2 md:col-span-2">
                <Label>Who can see this {typeName}</Label>
                <SegmentedControl
                  aria-label="Visibility"
                  className="w-fit [&>button]:whitespace-nowrap"
                  value={visibility}
                  onChange={setVisibility}
                  options={[
                    { value: "public", label: "Public" },
                    { value: "private", label: "Only me" },
                  ]}
                />
              </div>
            ) : null}
          </div>
        </section>
        <section className="space-y-2">
          <Subheader>Groceries</Subheader>
          <div className={grid}>
            {textField("supermarketUrl", "Supermarket URL", true, true)}
            {textField("additionalInfo", "Notes", true)}
            {textField("substitutionNote", "Substitutions", true)}
          </div>
        </section>
        {applicable.length > 1 ? (
          <section className="space-y-2">
            <Subheader>Type</Subheader>
            <SegmentedFilterGroup aria-label="Type">
              <SegmentedFilterButton
                role="radio"
                aria-checked={otherKind === "INGREDIENT"}
                selected={otherKind === "INGREDIENT"}
                onClick={() => setOtherKind("INGREDIENT")}
              >
                Ingredient
              </SegmentedFilterButton>
              <SegmentedFilterButton
                role="radio"
                aria-checked={otherKind === "SHOPPING_ITEM"}
                selected={otherKind === "SHOPPING_ITEM"}
                onClick={() => setOtherKind("SHOPPING_ITEM")}
              >
                Shopping item
              </SegmentedFilterButton>
            </SegmentedFilterGroup>
          </section>
        ) : null}
        {kind ? (
          <p className="type-caption text-muted-foreground">
            Hidden values won&apos;t be saved with this type.
          </p>
        ) : null}
        {kind === "INGREDIENT" ? (
          <>
            <section className="space-y-2">
              <Subheader>Nutrition per 100g</Subheader>
              <div className={grid}>
                {textField("calories", "Calories", false, false, true)}
                {textField("fats", "Fats", false, false, true)}
                {textField("carbs", "Carbs", false, false, true)}
                {textField("proteins", "Proteins", false, false, true)}
              </div>
            </section>
            <section className="space-y-2">
              <Subheader>Units</Subheader>
              <div className={grid}>
                <FormField
                  control={form.control}
                  name="ingredientDefaultUnitId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default unit</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableUnits
                            .filter((unit) =>
                              conversions.some((row) => row.unitId === unit.id),
                            )
                            .map((unit) => (
                              <SelectItem key={unit.id} value={unit.id}>
                                {unit.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              {fields.map((row, index) =>
                index === 0 ? null : (
                  <div className={grid} key={row.id}>
                    <FormField
                      control={form.control}
                      name={`unitConversions.${index}.unitId`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit</FormLabel>
                          <FormControl>
                            <SearchableSelect
                              options={availableUnits
                                .filter((unit) => unit.id !== gramsUnitId)
                                .map((unit) => ({
                                  value: unit.id,
                                  label: unit.name,
                                }))}
                              value={field.value || null}
                              onValueChange={(value) =>
                                field.onChange(value ?? "")
                              }
                              onCreateOption={
                                isAdmin
                                  ? (name) => setCreateUnit({ index, name })
                                  : undefined
                              }
                              placeholder="Select unit"
                              searchPlaceholder="Search units"
                              emptyLabel="No unit found"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`unitConversions.${index}.gramsPerUnit`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Grams / 1 unit</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="0.0001"
                              step="0.0001"
                              onChange={(event) =>
                                field.onChange(Number(event.target.value))
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex items-end gap-2">
                      {isAdmin ? (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!conversions[index]?.unitId}
                          onClick={() =>
                            setRenameUnit(
                              availableUnits.find(
                                (unit) =>
                                  unit.id === conversions[index]?.unitId,
                              ) ?? null,
                            )
                          }
                        >
                          Rename unit
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (
                            form.getValues("ingredientDefaultUnitId") ===
                            conversions[index]?.unitId
                          )
                            form.setValue(
                              "ingredientDefaultUnitId",
                              gramsUnitId,
                            );
                          remove(index);
                        }}
                      >
                        Remove conversion
                      </Button>
                    </div>
                  </div>
                ),
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => append({ unitId: "", gramsPerUnit: 1 })}
              >
                Add conversion
              </Button>
            </section>
          </>
        ) : null}
        {kind === "SHOPPING_ITEM" ? (
          <section className="space-y-2">
            <Subheader>Amount</Subheader>
            <div className={grid}>
              {textField("defaultAmount", "Default amount", true, false, true)}
              <FormField
                control={form.control}
                name="shoppingDefaultUnitId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel optional>Default unit</FormLabel>
                    <Select
                      value={field.value || "none"}
                      onValueChange={(value) =>
                        field.onChange(value === "none" ? "" : value)
                      }
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No unit</SelectItem>
                        {availableUnits.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>
        ) : null}
      </form>
      <CreateUnitDialog
        open={Boolean(createUnit)}
        unitName={createUnit?.name ?? ""}
        onOpenChange={(open) => {
          if (!open) setCreateUnit(null);
        }}
        onCreated={(unit) => {
          setAvailableUnits((previous) => [
            ...previous.filter((entry) => entry.id !== unit.id),
            unit,
          ]);
          if (createUnit)
            form.setValue(
              `unitConversions.${createUnit.index}.unitId`,
              unit.id,
            );
        }}
      />
      <RenameUnitDialog
        open={Boolean(renameUnit)}
        unit={renameUnit}
        onOpenChange={(open) => {
          if (!open) setRenameUnit(null);
        }}
        onRenamed={(unit) =>
          setAvailableUnits((previous) =>
            previous.map((entry) => (entry.id === unit.id ? unit : entry)),
          )
        }
      />
    </Form>
  );
}

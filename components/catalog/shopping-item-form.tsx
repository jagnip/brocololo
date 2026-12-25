"use client";

import { useMemo, useState } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  createShoppingItemAction,
  updateShoppingItemAction,
} from "@/actions/shopping-item-actions";
import { IconPicker } from "@/components/ingredients/form/icon-picker";
import { TopbarConfigController } from "@/components/topbar-config";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  SegmentedFilterButton,
  SegmentedFilterGroup,
} from "@/components/ui/segmented-filter-button";
import { ROUTES } from "@/lib/constants";
import { createShoppingItemSchema } from "@/lib/validations/shopping-item";

type Category = { id: string; name: string };
type Unit = { id: string; name: string };
type Item = {
  id: string;
  userId?: string | null;
  name: string;
  brand: string | null;
  descriptor: string | null;
  icon: string | null;
  supermarketUrl: string | null;
  categoryId: string;
  defaultAmount: number | null;
  defaultUnitId: string | null;
  additionalInfo: string | null;
  substitutionNote: string | null;
};

export function ShoppingItemForm({
  categories,
  units,
  iconOptions,
  isAdmin = false,
  item,
}: {
  categories: Category[];
  units: Unit[];
  iconOptions: string[];
  isAdmin?: boolean;
  item?: Item;
}) {
  const router = useRouter();
  const form = useForm<z.input<typeof createShoppingItemSchema>>({
    // Shared FormField expects the resolver to retain the form's input type.
    resolver: zodResolver(createShoppingItemSchema, undefined, { raw: true }),
    defaultValues: {
      name: item?.name ?? "",
      brand: item?.brand ?? "",
      descriptor: item?.descriptor ?? "",
      icon: item?.icon ?? null,
      supermarketUrl: item?.supermarketUrl || null,
      categoryId: item?.categoryId ?? "",
      defaultAmount: item?.defaultAmount ?? "",
      defaultUnitId: item?.defaultUnitId ?? null,
      additionalInfo: item?.additionalInfo ?? "",
      substitutionNote: item?.substitutionNote ?? "",
    },
  });
  const isSubmitting = form.formState.isSubmitting;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [visibility, setVisibility] = useState(isAdmin ? "public" : "private");
  const readOnly = Boolean(item && item.userId === null && !isAdmin);
  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: category.name,
  }));
  const topbarConfig = useMemo(
    () => ({
      breadcrumbs: [
        { label: "Catalog", href: ROUTES.catalogShoppingItems },
        { label: item ? `Edit ${item.name}` : "Create shopping item" },
      ],
      actions: [],
    }),
    [item],
  );

  async function submit(values: z.input<typeof createShoppingItemSchema>) {
    if (readOnly || isSubmitting) {
      return;
    }
    setSubmitError(null);
    try {
      const input = {
        ...createShoppingItemSchema.parse(values),
        ...(item ? { shoppingItemId: item.id } : {}),
        ...(!item ? { visibility: isAdmin ? visibility : "private" } : {}),
      };
      const result = item
        ? await updateShoppingItemAction(input)
        : await createShoppingItemAction(input);
      // Successful actions redirect server-side; only errors return here.
      if (result?.type === "error") {
        setSubmitError(result.message);
      }
    } catch (error) {
      // Next rejects redirecting actions with a redirect error; let it navigate.
      unstable_rethrow(error);
      setSubmitError("Could not save shopping item. Try again.");
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(submit)}
        noValidate
        className="space-y-5"
      >
        <TopbarConfigController config={topbarConfig} />
        {readOnly ? (
          <Alert>
            <AlertTitle>Shared shopping item</AlertTitle>
            <AlertDescription>
              Shared with all users. Only admins can edit this shopping item.
            </AlertDescription>
          </Alert>
        ) : null}
        {submitError ? (
          <Alert variant="destructive">
            <AlertTitle>Could not save shopping item</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        ) : null}
        <fieldset
          disabled={readOnly || isSubmitting}
          className="m-0 min-w-0 space-y-5 border-0 p-0"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-2 lg:grid-cols-4">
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
            <FormField
              control={form.control}
              name="descriptor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="brand"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Brand (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem role="group" aria-label="Category">
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <SearchableSelect
                      className="w-full"
                      options={categoryOptions}
                      value={field.value || null}
                      onValueChange={(next) => field.onChange(next ?? "")}
                      placeholder="Select category"
                      searchPlaceholder="Search categories"
                      emptyLabel="No category found"
                      disabled={readOnly || isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem role="group" aria-label="Icon (optional)">
                  <FormLabel>Icon (optional)</FormLabel>
                  <FormControl>
                    <IconPicker
                      value={field.value ?? null}
                      onChange={field.onChange}
                      options={iconOptions}
                      disabled={readOnly || isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="defaultAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Default amount (optional)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      min="0"
                      step="0.01"
                      value={
                        typeof field.value === "string" ||
                        typeof field.value === "number"
                          ? field.value
                          : ""
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="defaultUnitId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Default unit (optional)</FormLabel>
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(next) =>
                      field.onChange(next === "none" ? null : next)
                    }
                    disabled={readOnly || isSubmitting}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">No unit</SelectItem>
                      {units.map((unit) => (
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
          <FormField
            control={form.control}
            name="supermarketUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Supermarket URL (optional)</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="url"
                    value={field.value ?? ""}
                    onChange={(event) =>
                      field.onChange(event.target.value || null)
                    }
                    placeholder="https://"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-2">
            <FormField
              control={form.control}
              name="additionalInfo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="substitutionNote"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Substitutions (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {isAdmin && !item ? (
            <div className="grid gap-2">
              <Label>Who can see this shopping item</Label>
              <SegmentedFilterGroup
                aria-label="Shopping item visibility"
                className="gap-2"
              >
                <SegmentedFilterButton
                  selected={visibility === "public"}
                  role="radio"
                  aria-checked={visibility === "public"}
                  onClick={() => setVisibility("public")}
                >
                  Shared catalog (all users)
                </SegmentedFilterButton>
                <SegmentedFilterButton
                  selected={visibility === "private"}
                  role="radio"
                  aria-checked={visibility === "private"}
                  onClick={() => setVisibility("private")}
                >
                  Private (only me)
                </SegmentedFilterButton>
              </SegmentedFilterGroup>
            </div>
          ) : null}
        </fieldset>
        <div className="flex flex-wrap items-center gap-2 pt-5">
          {!readOnly ? (
            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting
                ? "Saving..."
                : item
                  ? "Update shopping item"
                  : "Create shopping item"}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(ROUTES.catalogShoppingItems)}
          >
            {readOnly ? "Back to catalog" : "Cancel"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

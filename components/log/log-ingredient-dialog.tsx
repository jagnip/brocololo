"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { XIcon } from "lucide-react";
import IngredientForm from "@/components/ingredients/form/ingredient-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { logOnlyIngredientSchema, type IngredientFormValues, type LogOnlyIngredientFormValues } from "@/lib/validations/ingredient";
import { preventAutoFocusOnTouch } from "./use-log-visual-viewport";
import type { IngredientType } from "@/types/ingredient";

export type IngredientFormDeps = {
  categories: Array<{ id: string; name: string }>;
  units: Array<{ id: string; name: string; namePlural: string | null }>;
  gramsUnitId: string;
  iconOptions: string[];
};
export type IngredientDraft = { name: string; calories: string; fats: string; carbs: string; proteins: string };
export type LogDialogIngredient = {
  id: string; name: string; calories: number; fats: number; carbs: number; proteins: number;
};
export type IngredientDialogTarget = { mode: "create"; initialName: string } | { mode: "edit"; ingredient: LogDialogIngredient } | { mode: "catalog-edit"; ingredient: IngredientType };

type Props = {
  target: IngredientDialogTarget | null;
  deps: IngredientFormDeps;
  maxHeight?: number;
  pending?: boolean;
  onClose: () => void;
  onSubmitCatalog: (values: IngredientFormValues) => void | Promise<void>;
  onSubmitLogOnly: (values: IngredientDraft) => void | Promise<void>;
  onCatalogUpdated: (ingredient: IngredientType) => void;
};

export function LogIngredientDialog({ target, deps, maxHeight, pending, onClose, onSubmitCatalog, onSubmitLogOnly, onCatalogUpdated }: Props) {
  return <Dialog open={target != null} onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] flex-col gap-0 overflow-hidden p-0 sm:w-[min(48rem,calc(100vw-3rem))] sm:max-w-3xl" style={maxHeight ? { maxHeight: maxHeight - 16 } : undefined} onOpenAutoFocus={preventAutoFocusOnTouch} showCloseButton={false}>
      {target ? <DialogBody key={target.mode === "create" ? "create" : `${target.mode}-${target.ingredient.id}`} target={target} deps={deps} pending={pending} onClose={onClose} onSubmitCatalog={onSubmitCatalog} onSubmitLogOnly={onSubmitLogOnly} onCatalogUpdated={onCatalogUpdated} /> : null}
    </DialogContent>
  </Dialog>;
}

const fields = [
  { name: "calories", label: "Calories", placeholder: "Enter calories" },
  { name: "fats", label: "Fats", placeholder: "Enter fats" },
  { name: "carbs", label: "Carbs", placeholder: "Enter carbs" },
  { name: "proteins", label: "Proteins", placeholder: "Enter proteins" },
] as const;

function DialogBody({ target, deps, pending, onClose, onSubmitCatalog, onSubmitLogOnly, onCatalogUpdated }: Omit<Props, "target" | "maxHeight"> & { target: IngredientDialogTarget }) {
  const existing = target.mode !== "create" ? target.ingredient : null;
  const form = useForm<LogOnlyIngredientFormValues>({
    resolver: zodResolver(logOnlyIngredientSchema),
    defaultValues: existing ? { name: existing.name, calories: existing.calories, fats: existing.fats, carbs: existing.carbs, proteins: existing.proteins } : { name: target.mode === "create" ? target.initialName : "", calories: null, fats: null, carbs: null, proteins: null },
  });
  const [saveToCatalog, setSaveToCatalog] = useState(target.mode === "catalog-edit");
  const [catalogSeed, setCatalogSeed] = useState<LogOnlyIngredientFormValues | null>(null);
  const [catalogSubmitting, setCatalogSubmitting] = useState(false);

  return <>
    <DialogHeader className="shrink-0 flex-row items-center justify-between gap-item border-b p-4 text-left sm:p-6">
      <DialogTitle>{existing ? "Edit ingredient" : "Create ingredient"}</DialogTitle>
      <DialogClose asChild><Button type="button" variant="ghost" size="icon-sm" className="-my-2 -mr-2 shrink-0"><XIcon /><span className="sr-only">Close</span></Button></DialogClose>
    </DialogHeader>
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
      {target.mode !== "catalog-edit" ? <Label htmlFor="log-save-to-catalog" className="flex cursor-pointer items-start gap-3 font-normal normal-case tracking-normal text-foreground">
        <Checkbox id="log-save-to-catalog" className="mt-0.5 size-5 shrink-0" checked={saveToCatalog} onCheckedChange={(checked) => { if (checked === true && !catalogSeed) setCatalogSeed(form.getValues()); setSaveToCatalog(checked === true); }} />
        <span className="min-w-0 flex-1 space-y-1"><span className="block type-body font-medium">Save to Catalog</span><span className="block type-caption text-muted-foreground">{saveToCatalog ? "Available in search, recipes and Usuals." : "Only in this meal. It won't appear in search."}</span></span>
      </Label> : null}
      {target.mode === "catalog-edit" ? <div className="[&_h1]:sr-only"><IngredientForm mode="dialog" formId="log-catalog-ingredient-form" hideActions {...deps} ingredient={{ ...target.ingredient, categoryId: target.ingredient.categoryId ?? "" }} onSubmittingChange={setCatalogSubmitting} onSubmitted={(ingredient) => { onCatalogUpdated(ingredient); onClose(); }} onCancel={onClose} /></div> : null}
      {catalogSeed ? <div hidden={!saveToCatalog} className="[&_h1]:sr-only"><IngredientForm mode="dialog" formId="log-catalog-ingredient-form" hideActions {...deps} initialName={catalogSeed.name} initialNutrition={{ calories: catalogSeed.calories, fats: catalogSeed.fats, carbs: catalogSeed.carbs, proteins: catalogSeed.proteins }} onSubmittingChange={setCatalogSubmitting} onSubmitValues={onSubmitCatalog} onCancel={onClose} /></div> : null}
      <div hidden={saveToCatalog}><Form {...form}><form id="log-only-ingredient-form" noValidate className="space-y-5" onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); if (pending) return; void form.handleSubmit((values) => { const parsed = logOnlyIngredientSchema.parse(values); return onSubmitLogOnly({ name: parsed.name, calories: String(parsed.calories), fats: String(parsed.fats), carbs: String(parsed.carbs), proteins: String(parsed.proteins) }); })(event); }}>
        <FormField control={form.control} name="name" render={({ field }) => <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>} />
        <div className="grid grid-cols-2 gap-x-2 gap-y-5 md:grid-cols-4 md:gap-2">{fields.map((item) => <FormField key={item.name} control={form.control} name={item.name} render={({ field }) => <FormItem><FormLabel>{item.label}</FormLabel><FormControl><Input type="number" min={0} step="0.01" placeholder={item.placeholder} value={(field.value as number | null | undefined) ?? ""} onChange={(event) => field.onChange(event.target.value === "" ? null : Number(event.target.value))} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl><FormMessage /></FormItem>} />)}</div>
      </form></Form></div>
    </div>
    <DialogFooter className="shrink-0 border-t p-4 sm:px-6"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={pending || catalogSubmitting || form.formState.isSubmitting} form={saveToCatalog ? "log-catalog-ingredient-form" : "log-only-ingredient-form"}>{existing ? "Update ingredient" : "Create ingredient"}</Button></DialogFooter>
  </>;
}

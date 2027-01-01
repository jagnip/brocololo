"use client";

import { EmptyState } from "@/components/empty-state";
import { useEffect, useState } from "react";
import { Coffee, Plus, Pencil, Trash2, XIcon } from "lucide-react";
import {
  createLogPresetAction,
  deleteLogPresetAction,
  updateLogPresetAction,
} from "@/actions/log-preset-actions";
import {
  LogIngredientRows,
  type LogIngredientEditorRow,
  type LogIngredientOption,
} from "@/components/log/log-ingredient-rows";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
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
import { summarizeLogPreset, type LogPresetDefinition } from "@/lib/log/presets";

type EditorState =
  | { kind: "list" }
  | { kind: "create" }
  | { kind: "edit"; preset: LogPresetDefinition };

type LogPresetsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  presets: LogPresetDefinition[];
  ingredientOptions: LogIngredientOption[];
  onPresetsChange?: (presets: LogPresetDefinition[]) => void;
  onPresetCreated?: (preset: LogPresetDefinition) => void;
  onPresetDeleted?: (presetId: string) => void;
};

function rowKey() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `preset-row-${Math.random().toString(36).slice(2)}`;
}

function editorRows(preset?: LogPresetDefinition): LogIngredientEditorRow[] {
  return (preset?.ingredients ?? []).map((row) => ({ ...row, key: rowKey() }));
}

export function LogPresetsDialog({
  open,
  onOpenChange,
  presets,
  ingredientOptions,
  onPresetsChange,
  onPresetCreated,
  onPresetDeleted,
}: LogPresetsDialogProps) {
  const [editor, setEditor] = useState<EditorState>({ kind: "list" });
  const [name, setName] = useState("");
  const [rows, setRows] = useState<LogIngredientEditorRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [presetToDelete, setPresetToDelete] = useState<LogPresetDefinition | null>(null);

  useEffect(() => {
    if (!open) {
      setEditor({ kind: "list" });
      setError(null);
      setPresetToDelete(null);
    }
  }, [open]);

  const openCreate = () => {
    setEditor({ kind: "create" });
    setName("");
    setRows([{ key: rowKey(), ingredientId: null, unitId: null, amount: null }]);
    setError(null);
  };

  const openEdit = (preset: LogPresetDefinition) => {
    setEditor({ kind: "edit", preset });
    setName(preset.name);
    setRows(editorRows(preset));
    setError(null);
  };

  const returnToList = () => {
    setEditor({ kind: "list" });
    setError(null);
  };

  const save = async () => {
    const ingredients = rows.map(({ key: _key, ...row }) => row);
    if (!name.trim()) {
      setError("Enter a usual name.");
      return;
    }
    if (
      ingredients.length === 0 ||
      ingredients.some(
        (row) => !row.ingredientId || !row.unitId || !row.amount || row.amount <= 0,
      )
    ) {
      setError(ingredients.length === 0 ? "Add an ingredient." : "Enter a positive quantity.");
      return;
    }

    setIsPending(true);
    setError(null);
    const result =
      editor.kind === "edit"
        ? await updateLogPresetAction({
            presetId: editor.preset.id,
            expectedRevision: editor.preset.revision,
            name: name.trim(),
            ingredients: ingredients as Array<{
              ingredientId: string;
              unitId: string;
              amount: number;
            }>,
          })
        : await createLogPresetAction({
            name: name.trim(),
            ingredients: ingredients as Array<{
              ingredientId: string;
              unitId: string;
              amount: number;
            }>,
          });
    setIsPending(false);
    if (result.type === "error") {
      setError(result.message);
      return;
    }
    const nextPresets =
      editor.kind === "edit"
        ? presets.map((preset) => (preset.id === result.data.id ? result.data : preset))
        : [...presets, result.data].toSorted((a, b) => a.name.localeCompare(b.name));
    onPresetsChange?.(nextPresets);
    if (editor.kind === "create") onPresetCreated?.(result.data);
    returnToList();
  };

  const deletePreset = async () => {
    if (!presetToDelete) return;
    setIsPending(true);
    const result = await deleteLogPresetAction({
      presetId: presetToDelete.id,
      expectedRevision: presetToDelete.revision,
    });
    setIsPending(false);
    if (result.type === "error") {
      setError(result.message);
      setPresetToDelete(null);
      return;
    }
    onPresetsChange?.(presets.filter((preset) => preset.id !== result.data));
    onPresetDeleted?.(result.data);
    setPresetToDelete(null);
  };

  const isList = editor.kind === "list";
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[min(92vh,720px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl" showCloseButton={false}>
          {/* Close sits in the header row so it centres on the title (same as LogIngredientDialog). */}
          <DialogHeader className="shrink-0 flex-row items-center justify-between gap-item border-b p-4 text-left sm:p-6">
            <DialogTitle>{isList ? "Manage usuals" : editor.kind === "create" ? "New usual" : "Edit usual"}</DialogTitle>
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="-my-2 -mr-2 shrink-0">
                <XIcon />
                <span className="sr-only">Close</span>
              </Button>
            </DialogClose>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-6">
            {isList && presets.length === 0 ? (
              <EmptyState
                size="inline"
                icon={Coffee}
                title="No usuals yet"
                description="Add drinks, snacks or supplements you have most days."
              />
            ) : isList ? (
              <ul className="flex flex-col gap-item">
                {presets.map((preset) => (
                  <li key={preset.id} className="group/row flex min-h-14 items-center justify-between gap-item rounded-md border border-border bg-card p-nest transition-colors pointer-fine:hover:bg-muted/40 has-[:focus-visible]:bg-muted/40">
                    <div className="min-w-0">
                      <p className="type-title">{preset.name}</p>
                      <p className="type-caption text-muted-foreground">{summarizeLogPreset(preset, ingredientOptions)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 opacity-0 pointer-events-none transition-opacity duration-150 max-md:opacity-100 max-md:pointer-events-auto group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-has-[:focus-visible]/row:opacity-100 group-has-[:focus-visible]/row:pointer-events-auto">
                      <Button type="button" variant="outline" size="icon-sm" aria-label={`Edit ${preset.name}`} title="Edit usual" onClick={() => openEdit(preset)} disabled={isPending}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="outline" size="icon-sm" className="text-muted-foreground hover:text-destructive" aria-label={`Delete ${preset.name}`} title="Delete usual" onClick={() => setPresetToDelete(preset)} disabled={isPending}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="log-preset-name">Usual name</Label>
                  <Input id="log-preset-name" value={name} onChange={(event) => setName(event.target.value)} disabled={isPending} />
                </div>
                <div className="space-y-2">
                  <Label>Ingredients per count</Label>
                  <LogIngredientRows rows={rows} ingredientOptions={ingredientOptions} disabled={isPending} onChange={setRows} />
                  <Button type="button" variant="outline" onClick={() => setRows((current) => [...current, { key: rowKey(), ingredientId: null, unitId: null, amount: null }])} disabled={isPending}>
                    <Plus className="h-4 w-4" /> Add ingredient
                  </Button>
                </div>
                {error ? <p className="type-caption text-destructive" role="alert">{error}</p> : null}
              </div>
            )}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t p-4 sm:gap-2 sm:p-6">
            {isList ? (
              <>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Done</Button>
                <Button type="button" onClick={openCreate} disabled={isPending}>New usual</Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={returnToList} disabled={isPending}>Cancel</Button>
                <Button type="button" onClick={save} disabled={isPending}>{isPending ? "Saving…" : "Save usual"}</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={presetToDelete != null} onOpenChange={(next) => !next && setPresetToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{`Delete "${presetToDelete?.name}"?`}</AlertDialogTitle>
            <AlertDialogDescription>Today&apos;s count will be removed; past days stay unchanged.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deletePreset} disabled={isPending}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

"use client";

import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adjustStoredMealLotAction, removeStoredMealQuantityAction } from "@/actions/storage-actions";
import { adjustRollingMealAction, stopRollingMealsAction } from "@/actions/rolling-meals-actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import type { StoredMealLotRow } from "@/lib/db/storage";
import type { PlannedStorageRow } from "@/lib/db/rolling-meals";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import type { Item } from "./rolling-meals-data";

type Open =
  | { type: "adjust-cooked" | "discard-cooked"; lot: StoredMealLotRow }
  | { type: "stop" | "adjust-planned"; row: PlannedStorageRow }
  | { type: "remove-many"; items: Item[]; onRemoved?: (keys: string[]) => void };

type Actions = {
  adjustCooked: (lot: StoredMealLotRow) => void;
  discardCooked: (lot: StoredMealLotRow) => void;
  stopRolling: (row: PlannedStorageRow) => void;
  adjustPlanned: (row: PlannedStorageRow) => void;
  removeMany: (items: Item[], onRemoved?: (keys: string[]) => void) => void;
};

const ActionsContext = createContext<Actions | null>(null);

export function useRollingMealsActions() {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error("useRollingMealsActions must be used within RollingMealsActionsProvider");
  return actions;
}

export function RollingMealsActionsProvider({ familyMembers, children }: { familyMembers: FamilyMemberRow[]; children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const actions: Actions = {
    adjustCooked: (lot) => setOpen({ type: "adjust-cooked", lot }),
    discardCooked: (lot) => setOpen({ type: "discard-cooked", lot }),
    stopRolling: (row) => setOpen({ type: "stop", row }),
    adjustPlanned: (row) => setOpen({ type: "adjust-planned", row }),
    removeMany: (items, onRemoved) => setOpen({ type: "remove-many", items, onRemoved }),
  };
  return <ActionsContext.Provider value={actions}>
    {children}
    {open && "lot" in open ? <CookedDialog key={`${open.type}:${open.lot.id}`} type={open.type} lot={open.lot} familyMembers={familyMembers} onClose={close} /> : null}
    {open && "row" in open ? <PlannedDialog key={`${open.type}:${open.row.id}`} type={open.type} row={open.row} onClose={close} /> : null}
    {open?.type === "remove-many" ? <RemoveManyDialog items={open.items} onRemoved={open.onRemoved} onClose={close} /> : null}
  </ActionsContext.Provider>;
}

function CookedDialog({ type, lot, familyMembers, onClose }: { type: "adjust-cooked" | "discard-cooked"; lot: StoredMealLotRow; familyMembers: FamilyMemberRow[]; onClose: () => void }) {
  const router = useRouter();
  const [value, setValue] = useState(String(lot.count));
  const [audience, setAudience] = useState(() => lot.audience.map((member) => member.id));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const count = Number(value);
  const adjust = type === "adjust-cooked";
  const valid = value.trim() !== "" && Number.isInteger(count) && count >= (adjust ? 0 : 1) && count <= (adjust ? 99 : lot.count) && (!adjust || audience.length > 0);
  function save() {
    if (!valid || pending) return;
    startTransition(async () => {
      try {
        const result = adjust
          ? await adjustStoredMealLotAction({ lotId: lot.id, expectedVersion: lot.version, count, cookingFamilyMemberIds: audience })
          : await removeStoredMealQuantityAction({ lotId: lot.id, expectedVersion: lot.version, quantity: count, reason: "DISCARDED" });
        if (result.type === "success") { toast.success(adjust ? "Storage updated." : "Meals discarded."); onClose(); router.refresh(); }
        else { setError(result.message); router.refresh(); }
      } catch { setError("Could not update storage. Refresh and try again."); router.refresh(); }
    });
  }
  return <Dialog open onOpenChange={(next) => { if (!next && !pending) onClose(); }}><DialogContent>
    <DialogHeader><DialogTitle>{adjust ? `Adjust ${lot.recipe.name}` : `Discard ${lot.recipe.name}`}</DialogTitle><DialogDescription>{adjust ? "Adjust the number of cooked meals and who they are for." : "This records meals that are no longer available."}</DialogDescription></DialogHeader>
    <label className="grid gap-tight type-body">{adjust ? "Meals available" : "Meals"}<Input type="number" min={adjust ? 0 : 1} max={adjust ? 99 : lot.count} value={value} onChange={(event) => setValue(event.target.value)} disabled={pending} /></label>
    {adjust ? <fieldset className="grid gap-item"><legend className="type-body">Cooked for</legend>{familyMembers.map((member) => <label key={member.id} className="flex cursor-pointer items-center gap-item type-body text-foreground select-none pointer-coarse:min-h-11"><Checkbox checked={audience.includes(member.id)} disabled={pending} onCheckedChange={(checked) => setAudience((current) => checked === true ? [...new Set([...current, member.id])] : current.filter((id) => id !== member.id))} />{member.name || "Unnamed person"}</label>)}</fieldset> : null}
    {error ? <p role="alert" className="type-body text-destructive">{error}</p> : null}
    <DialogFooter><Button type="button" variant="outline" onClick={onClose} disabled={pending}>Cancel</Button><Button type="button" variant={adjust ? "default" : "destructive"} onClick={save} disabled={!valid || pending}>{pending ? "Saving..." : adjust ? "Save" : "Discard meals"}</Button></DialogFooter>
  </DialogContent></Dialog>;
}

function PlannedDialog({ type, row, onClose }: { type: "stop" | "adjust-planned"; row: PlannedStorageRow; onClose: () => void }) {
  const router = useRouter();
  const [unitIds, setUnitIds] = useState<string[]>(type === "stop" ? row.unitIds : []);
  const [value, setValue] = useState(String(row.unassignedCount));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const count = Number(value);
  const valid = type === "stop" ? unitIds.length > 0 : value.trim() !== "" && Number.isInteger(count) && count >= 0 && count <= Math.min(99, row.unassignedCount);
  function save() {
    if (!valid || pending) return;
    startTransition(async () => {
      let processed = 0;
      try {
        let version = row.version;
        if (type === "stop") {
          for (let offset = 0; offset < unitIds.length; offset += 99) {
            const result = await stopRollingMealsAction({ entryId: row.id, expectedVersion: version, unitIds: unitIds.slice(offset, offset + 99) });
            if (result.type !== "success") {
              const message = result.type === "error" ? result.message : "These portions changed elsewhere. Review the updated list and try again.";
              if (processed) { toast.error(`${processed} portions stopped rolling. ${message}`); onClose(); }
              else setError(message);
              router.refresh(); return;
            }
            version = result.version;
            processed += Math.min(99, unitIds.length - offset);
          }
        } else {
          const result = await adjustRollingMealAction({ entryId: row.id, expectedVersion: version, count });
          if (result.type !== "success") { setError(result.type === "error" ? result.message : "These portions changed elsewhere. Review the updated list and try again."); router.refresh(); return; }
        }
        onClose(); router.refresh();
      } catch {
        const message = "Could not update planned meals. Refresh and try again.";
        if (processed) { toast.error(`${processed} portions stopped rolling. ${message}`); onClose(); }
        else setError(message);
        router.refresh();
      }
    });
  }
  return <Dialog open onOpenChange={(next) => { if (!next && !pending) onClose(); }}><DialogContent>
    <DialogHeader><DialogTitle>{type === "stop" ? `Stop rolling ${row.name}?` : `Adjust ${row.name}`}</DialogTitle><DialogDescription>{type === "stop" ? "Scheduled slots remain in their plans. Stopping batch remainders also changes their storage allocation." : "Only portions not in a plan can be changed here."}</DialogDescription></DialogHeader>
    {type === "stop" && row.unitIds.length > 1 ? <div className="space-y-tight"><label className="flex cursor-pointer items-center gap-item type-body text-foreground select-none pointer-coarse:min-h-11"><Checkbox checked={unitIds.length === row.unitIds.length} onCheckedChange={(checked) => setUnitIds(checked === true ? row.unitIds : [])} disabled={pending} />All portions</label>{row.unitIds.map((id, index) => <label key={id} className="flex cursor-pointer items-center gap-item type-body text-foreground select-none pointer-coarse:min-h-11"><Checkbox checked={unitIds.includes(id)} onCheckedChange={(checked) => setUnitIds((current) => checked === true ? [...current, id] : current.filter((item) => item !== id))} disabled={pending} />Portion {index + 1}</label>)}</div> : null}
    {type === "adjust-planned" ? <label className="grid gap-tight type-body">Unassigned portions<Input type="number" min={0} max={Math.min(99, row.unassignedCount)} value={value} onChange={(event) => setValue(event.target.value)} disabled={pending} /></label> : null}
    {error ? <p role="alert" className="type-body text-destructive">{error}</p> : null}
    <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={onClose}>Cancel</Button><Button type="button" variant={type === "stop" ? "outline" : "default"} disabled={!valid || pending} onClick={save}>{pending ? "Saving..." : type === "stop" ? "Stop rolling" : "Save"}</Button></DialogFooter>
  </DialogContent></Dialog>;
}

function RemoveManyDialog({ items, onRemoved, onClose }: { items: Item[]; onRemoved?: (keys: string[]) => void; onClose: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const cooked = items.filter((item) => item.kind === "cooked");
  const planned = items.filter((item) => item.kind === "planned");
  const cookedCount = cooked.reduce((sum, item) => sum + item.lot.count, 0);
  const plannedCount = planned.reduce((sum, item) => sum + item.row.count, 0);
  function confirm() {
    if (pending) return;
    startTransition(async () => {
      const removed = new Set<string>();
      const errors: string[] = [];
      for (const item of cooked) {
        try {
          const result = await removeStoredMealQuantityAction({ lotId: item.lot.id, expectedVersion: item.lot.version, quantity: item.lot.count, reason: "DISCARDED" });
          if (result.type === "success") removed.add(item.key); else errors.push(`${item.name}: ${result.message}`);
        } catch { errors.push(`${item.name}: Could not discard meals. Refresh and try again.`); }
      }
      const groups = new Map<string, typeof planned>();
      for (const item of planned) groups.set(item.row.id, [...(groups.get(item.row.id) ?? []), item]);
      for (const group of groups.values()) {
        const first = group[0];
        if (group.some((item) => item.row.version !== first.row.version || item.row.unitIds.length === 0)) {
          errors.push(`${first.name}: Portions changed or cannot be identified. Refresh and try again.`); continue;
        }
        const ids = [...new Set(group.flatMap((item) => item.row.unitIds))];
        const completed = new Set<string>();
        let version = first.row.version;
        try {
          for (let offset = 0; offset < ids.length; offset += 99) {
            const chunk = ids.slice(offset, offset + 99);
            const result = await stopRollingMealsAction({ entryId: first.row.id, expectedVersion: version, unitIds: chunk });
            if (result.type !== "success") {
              errors.push(`${first.name}: ${result.type === "error" ? result.message : "Portions changed elsewhere. Refresh and try again."}`); break;
            }
            version = result.version;
            chunk.forEach((id) => completed.add(id));
          }
        } catch { errors.push(`${first.name}: Could not stop rolling all portions. Refresh and try again.`); }
        for (const item of group) if (item.row.unitIds.every((id) => completed.has(id))) removed.add(item.key);
      }
      if (errors.length) toast.error(`${removed.size} of ${items.length} rows removed. ${errors.join(" ")}`);
      else toast.success(items.length === 1 ? "Removed." : `Removed ${items.length} rows.`);
      onRemoved?.([...removed]);
      onClose();
      router.refresh();
    });
  }
  return <AlertDialog open onOpenChange={(next) => { if (!next && !pending) onClose(); }}><AlertDialogContent>
    <AlertDialogHeader><AlertDialogTitle>Remove {items.length === 1 ? items[0].name : `${items.length} rows`}?</AlertDialogTitle><AlertDialogDescription>{cooked.length ? `${cookedCount} cooked meals will be discarded. ` : ""}{planned.length ? `${plannedCount} planned meals will stop rolling. Scheduled slots remain in their plans; batch storage allocations may change.` : ""}</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel><AlertDialogAction disabled={pending || items.length === 0} onClick={(event) => { event.preventDefault(); confirm(); }}>{pending ? "Removing..." : "Remove"}</AlertDialogAction></AlertDialogFooter>
  </AlertDialogContent></AlertDialog>;
}

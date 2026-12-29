"use client";

import { Fragment, useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { RecipeImagePlaceholder } from "@/components/recipes/recipe-image-placeholder";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import { cn } from "@/lib/utils";
import { RollingMealsActionsProvider, useRollingMealsActions } from "./rolling-meals-actions";
import type { Item, RecipeInfo } from "./rolling-meals-data";

type Person = { id: string; name: string };
type Props = {
  items: Item[];
  recipeInfo: RecipeInfo;
  unitAudience: Record<string, Person[]>;
  household: Person[];
  familyMembers: FamilyMemberRow[];
};

const suffixes = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);
const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (word: string) => segmenter ? Array.from(segmenter.segment(word), (part) => part.segment) : Array.from(word);

function initials(people: Person[]) {
  const unique = new Map(people.map((person) => [person.id, person]));
  const parts = (name: string) => name.trim().split(/\s+/).filter((word) => word && !suffixes.has(word.toLowerCase()));
  const first = (name: string) => (graphemes(parts(name)[0] ?? "?")[0] ?? "?").toUpperCase();
  const counts = new Map<string, number>();
  for (const person of unique.values()) counts.set(first(person.name), (counts.get(first(person.name)) ?? 0) + 1);
  return new Map(Array.from(unique.values(), (person) => {
    const words = parts(person.name);
    const letter = first(person.name);
    const two = words.length > 1
      ? `${graphemes(words[0])[0] ?? ""}${graphemes(words[words.length - 1])[0] ?? ""}`
      : graphemes(words[0] ?? "?").slice(0, 2).join("");
    return [person.id, (counts.get(letter) ?? 0) > 1 ? two.toUpperCase() : letter];
  }));
}

function Audience({ people, initialsById }: { people: Person[]; initialsById: Map<string, string> }) {
  if (!people.length) return <span className="text-muted-foreground"><span aria-hidden>—</span><span className="sr-only">Unknown audience</span></span>;
  const shown = people.slice(0, 3);
  const rest = people.slice(3);
  return <span className="inline-flex min-w-0 items-center gap-tight align-middle">
    <span className="sr-only">{shown.map((person) => person.name).join(", ")}</span>
    <AvatarGroup className="-space-x-1.5" aria-hidden>
      {shown.map((person) => <Avatar key={person.id} className="size-6" title={person.name}><AvatarFallback className="bg-secondary type-caption font-semibold text-secondary-foreground">{initialsById.get(person.id) ?? "?"}</AvatarFallback></Avatar>)}
    </AvatarGroup>
    {rest.length > 0 && <Popover><PopoverTrigger asChild><button type="button" className="relative shrink-0 rounded-sm px-tight text-muted-foreground underline decoration-dotted underline-offset-4 outline-hidden before:absolute before:-inset-x-2 before:-inset-y-2.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${rest.length} more: ${rest.map((person) => person.name).join(", ")}`}>+{rest.length}</button></PopoverTrigger>
      <PopoverContent align="start" onClick={(event) => event.stopPropagation()} className="w-auto max-w-72 p-comfort"><ul className="space-y-item type-body">{rest.map((person) => <li key={person.id} className="flex items-center gap-item"><Avatar className="size-6" aria-hidden><AvatarFallback className="bg-secondary type-caption font-semibold text-secondary-foreground">{initialsById.get(person.id) ?? "?"}</AvatarFallback></Avatar>{person.name}</li>)}</ul></PopoverContent>
    </Popover>}
  </span>;
}

function groupsFor(item: Item, unitAudience: Record<string, Person[]>) {
  if (item.kind === "cooked") return [{ count: item.lot.count, people: item.lot.audience }];
  const groups = new Map<string, { count: number; people: Person[] }>();
  for (const id of item.row.unitIds) {
    const people = unitAudience[id] ?? [];
    const key = JSON.stringify(people.map((person) => person.id).sort());
    const group = groups.get(key) ?? { count: 0, people };
    group.count++;
    groups.set(key, group);
  }
  const missing = item.row.count - item.row.unitIds.length;
  if (missing > 0) {
    const group = groups.get("[]") ?? { count: 0, people: [] };
    group.count += missing;
    groups.set("[]", group);
  }
  return Array.from(groups.values());
}

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const labels = { latest: "Latest plan", earlier: "Earlier plan", unscheduled: "Not in a plan" };

export function RollingMealsLedger(props: Props) {
  return <RollingMealsActionsProvider familyMembers={props.familyMembers}><Ledger {...props} /></RollingMealsActionsProvider>;
}

function Ledger({ items, recipeInfo, unitAudience, household }: Props) {
  const actions = useRollingMealsActions();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [mobile, setMobile] = useState(false);
  const press = useRef<{ timer: number; x: number; y: number; fired: boolean } | null>(null);
  const selectedItems = items.filter((item) => selected.has(item.key));
  const selecting = selectedItems.length > 0;
  const allSelected = items.length > 0 && selectedItems.length === items.length;
  const single = selectedItems.length === 1 ? selectedItems[0] : null;
  const adjust = single?.kind === "cooked" ? () => actions.adjustCooked(single.lot) : single?.kind === "planned" && single.row.unassignedCount > 0 ? () => actions.adjustPlanned(single.row) : null;
  const initialsById = initials([...household, ...Object.values(unitAudience).flat(), ...items.flatMap((item) => item.kind === "cooked" ? item.lot.audience : [])]);

  function toggle(key: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }
  function clear() { setSelected(new Set()); }
  function toggleAll() { setSelected(allSelected ? new Set() : new Set(items.map((item) => item.key))); }
  function cancelPress() {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  }
  function remove() {
    actions.removeMany(selectedItems, (removedKeys: string[]) => setSelected((current) => {
      const next = new Set(current);
      removedKeys.forEach((key) => next.delete(key));
      return next;
    }));
  }

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const sync = () => { cancelPress(); setMobile(query.matches); };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  useEffect(() => () => { if (press.current) window.clearTimeout(press.current.timer); }, []);
  useEffect(() => {
    const onScroll = () => { if (press.current && !press.current.fired) cancelPress(); };
    window.addEventListener("scroll", onScroll, true);
    return () => window.removeEventListener("scroll", onScroll, true);
  }, []);
  useEffect(() => {
    if (!selecting) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") clear(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selecting]);
  useEffect(() => {
    const keys = new Set(items.map((item) => item.key));
    setSelected((current) => [...current].some((key) => !keys.has(key)) ? new Set([...current].filter((key) => keys.has(key))) : current);
  }, [items]);

  function rowHandlers(key: string) {
    return {
      onPointerDown: (event: PointerEvent) => {
        cancelPress();
        if (!mobile || event.pointerType === "mouse" || (event.target as Element).closest("button, a, input, [role=checkbox]")) return;
        const state = { x: event.clientX, y: event.clientY, fired: false, timer: 0 };
        state.timer = window.setTimeout(() => { state.fired = true; toggle(key); }, 450);
        press.current = state;
      },
      onPointerMove: (event: PointerEvent) => {
        const state = press.current;
        if (state && !state.fired && Math.hypot(event.clientX - state.x, event.clientY - state.y) > 10) cancelPress();
      },
      onPointerUp: () => { if (press.current && !press.current.fired) cancelPress(); },
      onPointerCancel: cancelPress,
      onClick: (event: React.MouseEvent) => {
        if (!mobile) return;
        const fired = press.current?.fired;
        cancelPress();
        if (fired) { event.preventDefault(); event.stopPropagation(); return; }
        if (selecting && !(event.target as Element).closest("button, a, input, [role=checkbox]")) toggle(key);
      },
    };
  }

  if (!items.length) return <div role="status" className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center"><p className="type-title text-foreground">No rolling meals</p><p className="max-w-sm type-body-relaxed text-muted-foreground">Cooked meals in storage and planned meals you haven&apos;t cooked yet will appear here.</p></div>;

  return <>
    <div role="toolbar" aria-label="Meal selection" className="mb-item hidden min-h-11 items-center gap-item md:flex">
      <label className="flex min-h-11 cursor-pointer items-center gap-item px-comfort type-body"><Checkbox checked={allSelected} onCheckedChange={toggleAll} />Select all</label>
      <span className="min-w-0 flex-1 type-body tabular-nums" aria-live="polite">{selectedItems.length} selected</span>
      {adjust && <Button type="button" variant="outline" size="icon" onClick={adjust} aria-label={`Adjust ${single?.name}`}><Pencil /></Button>}
      <Button type="button" variant="outline" size="icon" disabled={!selecting} onClick={remove} aria-label={`Remove ${selectedItems.length} selected`}><Trash2 /></Button>
      <Button type="button" variant="ghost" size="icon" disabled={!selecting} onClick={clear} aria-label="Clear selection"><X /></Button>
    </div>
    {selecting && <>
      <div role="toolbar" aria-label="Selected meals" className="fixed inset-x-0 top-0 z-30 border-b border-border bg-background pt-[env(safe-area-inset-top)] md:hidden"><div className="flex h-14 items-center gap-1 px-2">
        <Button type="button" variant="ghost" size="icon" className="size-11" onClick={clear} aria-label="Clear selection"><X /></Button><span className="min-w-0 flex-1 truncate type-body tabular-nums" aria-live="polite">{selectedItems.length} selected</span>
        {adjust && <Button type="button" variant="outline" size="icon" className="size-11" onClick={adjust} aria-label={`Adjust ${single?.name}`}><Pencil /></Button>}
        <Button type="button" variant="outline" size="icon" className="size-11" onClick={remove} aria-label={`Remove ${selectedItems.length} selected`}><Trash2 /></Button>
      </div></div>
      <label className="fixed left-gutter top-[calc(env(safe-area-inset-top)+4rem)] z-30 flex h-11 items-center gap-item rounded-full border border-border bg-card px-comfort type-body shadow-rose-lg md:hidden"><Checkbox checked={allSelected} onCheckedChange={toggleAll} />Select all</label>
    </>}
    <div className="overflow-hidden rounded-md border border-border bg-card"><table className="w-full table-fixed border-collapse type-body" aria-label="Rolling meals">
      <thead className="max-md:sr-only"><tr className="border-b border-border text-left"><th scope="col" className="px-comfort py-item type-overline md:w-1/3">Meal</th><th scope="col" className="px-comfort py-item type-overline">Status</th><th scope="col" className="px-comfort py-item type-overline">Meals for</th><th scope="col" className="px-comfort py-item type-overline">From</th><th scope="col" className="px-comfort py-item"><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{items.map((item) => {
        const recipeId = item.mealKey.startsWith("recipe:") ? item.mealKey.slice(7) : null;
        const info = recipeId ? recipeInfo[recipeId] : undefined;
        const from = item.kind === "cooked" ? date.format(new Date(item.lot.cookedAt)) : item.plan ? `${date.format(new Date(item.plan.startDate))} – ${date.format(new Date(item.plan.endDate))}${item.group === "unscheduled" ? " · not placed" : ""}` : labels[item.group];
        const badge = item.kind === "cooked" ? <Badge>Cooked</Badge> : <Badge variant="outline" className="text-muted-foreground">Planned</Badge>;
        const groups = groupsFor(item, unitAudience).map((group, index) => <Fragment key={index}><span className="inline-flex min-w-0 items-center gap-tight"><span className="shrink-0 tabular-nums">{group.count} ×</span><Audience people={group.people} initialsById={initialsById} /></span></Fragment>);
        const thumb = <span className="relative block size-8 shrink-0 overflow-hidden rounded-sm bg-muted">{info?.imageUrl ? <Image src={info.imageUrl} alt="" fill sizes="32px" className="object-cover" /> : <RecipeImagePlaceholder showLabel={false} variant={item.kind === "planned" && item.row.kind === "custom" ? "custom-meal" : "recipe"} />}</span>;
        return <tr key={item.key} {...rowHandlers(item.key)} aria-selected={selected.has(item.key)} className={cn("border-b border-border last:border-b-0 hover:bg-muted/40", selected.has(item.key) && "bg-accent hover:bg-border")}>
          <td className="px-comfort py-item"><div className="flex min-w-0 items-center gap-comfort"><label className="hidden min-h-11 cursor-pointer items-center md:flex"><Checkbox checked={selected.has(item.key)} onCheckedChange={() => toggle(item.key)} aria-label={`Select ${item.name}`} /></label>
            <button type="button" onClick={() => toggle(item.key)} aria-pressed={selected.has(item.key)} aria-label={`Select ${item.name}`} className="relative shrink-0 rounded-sm outline-hidden before:absolute before:-inset-1.5 focus-visible:ring-2 focus-visible:ring-ring md:hidden">{selected.has(item.key) ? <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="size-4" aria-hidden /></span> : thumb}</button><span className="hidden md:block">{thumb}</span>
            <div className="min-w-0 flex-1"><p className="truncate type-title" title={item.name}>{info?.href ? <Link href={info.href} className="hover:underline focus-visible:underline">{item.name}</Link> : item.name}</p><div className="mt-tight flex min-w-0 flex-wrap items-center gap-x-item gap-y-tight type-caption md:hidden">{badge}{groups}</div></div>
          </div></td>
          <td className="px-comfort py-item max-md:hidden">{badge}</td><td className="px-comfort py-item max-md:hidden"><span className="flex flex-col gap-tight">{groups}</span></td><td className="px-comfort py-item text-muted-foreground max-md:hidden">{from}</td>
          <td className="px-comfort py-item max-md:hidden"><div className="flex justify-end gap-tight">{item.kind === "cooked" ? <><Button type="button" variant="outline" size="icon-sm" onClick={() => actions.adjustCooked(item.lot)} aria-label={`Adjust ${item.name}`}><Pencil /></Button><Button type="button" variant="outline" size="icon-sm" onClick={() => actions.discardCooked(item.lot)} aria-label={`Discard ${item.name}`}><Trash2 /></Button></> : <>{item.row.unassignedCount > 0 && <Button type="button" variant="outline" size="icon-sm" onClick={() => actions.adjustPlanned(item.row)} aria-label={`Adjust ${item.name}`}><Pencil /></Button>}<Button type="button" variant="outline" size="icon-sm" onClick={() => actions.stopRolling(item.row)} aria-label={`Stop rolling ${item.name}`}><Trash2 /></Button></>}</div></td>
        </tr>;
      })}</tbody>
    </table></div>
  </>;
}

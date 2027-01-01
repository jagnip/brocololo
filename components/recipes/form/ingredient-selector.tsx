"use client";

import * as React from "react";
import { useFormContext, useFormState } from "react-hook-form";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { GripVertical, Pencil, Trash2, Users, NotebookPen } from "lucide-react";
import { IngredientType } from "@/types/ingredient";
import {
  RecipeIngredientGroupInputType,
  RecipeIngredientInputType,
} from "@/lib/validations/recipe";
import type { CreateRecipeFormValues } from "@/lib/validations/recipe";
import {
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import { SearchableSelectWithAction } from "@/components/ui/searchable-select-with-action";
import {
  buildIngredientSearchSourceMap,
  ingredientsToSearchableSelectOptions,
  renderIngredientSearchDropdownLabel,
  renderIngredientSearchIcon,
  renderIngredientSearchTriggerLabel,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import { getUnitDisplayName, formatIngredientAmount } from "@/lib/recipes/helpers";
import {
  getDefaultUnitIdForIngredient as resolveDefaultUnitIdForIngredient,
  getFallbackUnitIdFromConversions,
} from "@/lib/ingredients/default-unit";
import { cn } from "@/lib/utils";
import { appScrollBy } from "@/lib/app-scroll";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import { IngredientMemberAdjustmentsEditor } from "@/components/recipes/ingredient-member-adjustments-editor";
import { IngredientNotePanel } from "@/components/recipes/ingredient-note-panel";
import { IngredientRowActionButton } from "@/components/recipes/ingredient-row-action-button";
import {
  getDefaultPerPersonAmount,
  getMemberAdjustmentCount,
} from "@/lib/recipes/ingredient-adjustments";

type IngredientSelectorProps = {
  ingredients: IngredientType[];
  familyMembers: FamilyMemberRow[];
  /** Full household list — used for solo-household hint (defaults to familyMembers). */
  householdFamilyMembers?: FamilyMemberRow[];
  audienceMemberIds: string[];
  servings: number;
  memberPortions?: Array<{ familyMemberId: string; multiplier: number }>;
  groups: RecipeIngredientGroupInputType[];
  value: RecipeIngredientInputType[];
  onGroupsChange: (value: RecipeIngredientGroupInputType[]) => void;
  onChange: (value: RecipeIngredientInputType[]) => void;
  onCreateIngredientRequested?: (params: {
    rowIndex: number;
    initialName: string;
  }) => void;
  onEditIngredientRequested?: (ingredientId: string) => void;
};

// Keep row layout tokens centralized so primary/secondary line UX stays consistent.
//
// LAYOUT MODEL — everything keys off the CARD width via the @container, never the
// viewport. Mixing viewport (sm:/xl:) with container queries is what let the amount
// hint + buttons overflow the card. Three states, driven purely by container width:
//   • narrow  (< @lg): 3 rows — select / amount+unit / buttons (buttons alone -> LEFT)
//   • medium  (@lg..@3xl): 2 rows — select / [amount+unit ... buttons] (shared -> RIGHT)
//   • wide    (>= @3xl): 1 row — select+edit (fixed width) + amount + unit + hint
//     grouped left, gap before buttons (ml-auto inside the flex-1 amount cluster).
export const INGREDIENT_ROW_LAYOUT_CLASSES = {
  // min-w-0: flex/grid parents default to min-width:auto; without it nested inputs can
  // widen past the card (e.g. iPhone SE). Named container drives every row breakpoint below.
  rowContainer:
    "@container/ingredient-form-row min-w-0 max-w-full space-y-2 rounded-md border p-2",
  // Wrapper kept for spacing/structure; it now holds a single fields line.
  primaryLine: "flex w-full min-w-0 max-w-full flex-col gap-2",
  // Narrow/medium: stack the select above the amount cluster.
  // Wide (@3xl): one line — select+edit flows into amount; gap stays before buttons.
  fieldsLine:
    "flex w-full min-w-0 flex-col gap-2 @3xl/ingredient-form-row:flex-row @3xl/ingredient-form-row:flex-wrap @3xl/ingredient-form-row:items-center",
  // Select + drag handle. Wide: shrink-0 so amount can't crush/overlap the fused edit button.
  ingredientRow:
    "flex min-w-0 w-full items-center gap-2 @3xl/ingredient-form-row:w-auto @3xl/ingredient-form-row:flex-none @3xl/ingredient-form-row:shrink-0",
  // Wide: definite width for the fused select+edit (30rem = 1.5× the old max-w-80).
  // w-auto + w-full on SearchableSelectWithAction was circular and collapsed past the edit button.
  ingredientContainer:
    "min-w-0 flex-1 @3xl/ingredient-form-row:w-[30rem] @3xl/ingredient-form-row:max-w-[30rem] @3xl/ingredient-form-row:flex-none",
  // amount+unit(+hint) and the buttons together.
  //   < @lg: column  -> buttons drop UNDER amount as their own (third) row.
  //   @lg+ : row     -> buttons share the amount line (ml-auto -> gap before buttons).
  //   @3xl : flex-1 + min-width:auto -> keeps its content width so flex-wrap drops the
  //          whole cluster to the next line INSTEAD of letting buttons overlap the hint.
  amountAndActionsRow:
    "flex w-full min-w-0 flex-col gap-2 @lg/ingredient-form-row:flex-row @lg/ingredient-form-row:items-center @3xl/ingredient-form-row:flex-1 @3xl/ingredient-form-row:[min-width:auto]",
  // amount + unit + per-portion hint.
  // @3xl: min-width:auto so its real width counts toward the cluster's wrap decision
  // (base min-w-0 would zero it out and let the hint slide under the buttons).
  amountUnitGroup:
    "flex w-full min-w-0 items-center gap-2 @lg/ingredient-form-row:w-auto @3xl/ingredient-form-row:[min-width:auto]",
  // Buttons — single copy. Alone on their own row (< @lg) they stay LEFT.
  // ml-auto only applies @lg+ (row mode) so they hug the RIGHT when sharing the amount line.
  buttonsRow:
    "flex shrink-0 items-center gap-2 @lg/ingredient-form-row:ml-auto",
  // Bigger handle improves drag start reliability on mouse/touch.
  dragHandle: "size-9 pointer-coarse:size-11 shrink-0 touch-none cursor-grab active:cursor-grabbing",
  // < @lg: share the amount/unit row (flex-1). @lg+: fixed compact widths.
  amountInput:
    "min-w-0 flex-1 tabular-nums @lg/ingredient-form-row:w-24 @lg/ingredient-form-row:flex-none",
  unitTrigger:
    "min-w-0 flex-1 @lg/ingredient-form-row:w-28 @lg/ingredient-form-row:flex-none",
  secondaryRemoveButton: "shrink-0",
} as const;

const UNGROUPED_LANE_KEY = "__ungrouped__";

export function buildClearIngredientPatch(): Pick<
  RecipeIngredientInputType,
  "ingredientId" | "unitId" | "amount"
> {
  return {
    ingredientId: "",
    unitId: null,
    amount: null,
  };
}

function normalizePosition(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return Math.floor(parsed);
}

function toLaneKey(groupTempKey: string | null | undefined) {
  return groupTempKey ?? UNGROUPED_LANE_KEY;
}

function normalizeGroupPositions(groups: RecipeIngredientGroupInputType[]) {
  return [...groups]
    .sort(
      (a, b) => normalizePosition(a.position) - normalizePosition(b.position),
    )
    .map((group, index) => ({
      ...group,
      position: index,
    }));
}

export function normalizeGroupedIngredients(input: {
  ingredients: RecipeIngredientInputType[];
  groups: RecipeIngredientGroupInputType[];
}) {
  const groups = normalizeGroupPositions(input.groups);

  const indexedIngredients = input.ingredients.map((ingredient, index) => ({
    ingredient: {
      ...ingredient,
      groupTempKey: ingredient.groupTempKey ?? null,
      position: normalizePosition(ingredient.position ?? index),
    },
    index,
  }));

  const groupedByLane = new Map<
    string,
    Array<(typeof indexedIngredients)[number]>
  >();
  for (const row of indexedIngredients) {
    const laneKey = toLaneKey(row.ingredient.groupTempKey);
    const rows = groupedByLane.get(laneKey) ?? [];
    rows.push(row);
    groupedByLane.set(laneKey, rows);
  }

  const laneOrder = [
    UNGROUPED_LANE_KEY,
    ...groups.map((group) => group.tempGroupKey),
  ];
  const normalizedIngredients: RecipeIngredientInputType[] = [];
  for (const laneKey of laneOrder) {
    const rows = (groupedByLane.get(laneKey) ?? [])
      .sort(
        (a, b) =>
          normalizePosition(a.ingredient.position) -
            normalizePosition(b.ingredient.position) || a.index - b.index,
      )
      .map((row) => row.ingredient);

    rows.forEach((row, position) => {
      normalizedIngredients.push({
        ...row,
        groupTempKey: laneKey === UNGROUPED_LANE_KEY ? null : laneKey,
        position,
      });
    });
  }

  return {
    groups,
    ingredients: normalizedIngredients,
  };
}

export function moveIngredientToPosition(input: {
  ingredients: RecipeIngredientInputType[];
  groups: RecipeIngredientGroupInputType[];
  ingredientTempKey: string;
  targetGroupTempKey: string | null;
  targetPosition: number;
}) {
  const normalized = normalizeGroupedIngredients({
    ingredients: input.ingredients,
    groups: input.groups,
  });
  const rowsByLane = new Map<string, RecipeIngredientInputType[]>();
  const laneOrder = [
    UNGROUPED_LANE_KEY,
    ...normalized.groups.map((group) => group.tempGroupKey),
  ];
  for (const lane of laneOrder) {
    rowsByLane.set(
      lane,
      normalized.ingredients.filter(
        (row) => toLaneKey(row.groupTempKey) === lane,
      ),
    );
  }

  let sourceLane = UNGROUPED_LANE_KEY;
  let sourceIndex = -1;
  for (const lane of laneOrder) {
    const rows = rowsByLane.get(lane) ?? [];
    const index = rows.findIndex(
      (row) => row.tempIngredientKey === input.ingredientTempKey,
    );
    if (index >= 0) {
      sourceLane = lane;
      sourceIndex = index;
      break;
    }
  }
  if (sourceIndex === -1) {
    return normalized;
  }

  const sourceRows = rowsByLane.get(sourceLane) ?? [];
  const [moved] = sourceRows.splice(sourceIndex, 1);
  rowsByLane.set(sourceLane, sourceRows);

  const targetLane = toLaneKey(input.targetGroupTempKey);
  const targetRows = rowsByLane.get(targetLane) ?? [];
  let nextTargetPosition = input.targetPosition;
  if (sourceLane === targetLane && input.targetPosition > sourceIndex) {
    // Adjust for the removed source row when moving down inside the same lane.
    nextTargetPosition -= 1;
  }
  const maxInsertIndex = targetRows.length;
  const insertIndex = Math.min(Math.max(0, nextTargetPosition), maxInsertIndex);
  targetRows.splice(insertIndex, 0, moved);
  rowsByLane.set(targetLane, targetRows);

  const ingredients: RecipeIngredientInputType[] = [];
  for (const lane of laneOrder) {
    const rows = rowsByLane.get(lane) ?? [];
    rows.forEach((row, position) => {
      ingredients.push({
        ...row,
        groupTempKey: lane === UNGROUPED_LANE_KEY ? null : lane,
        position,
      });
    });
  }

  return {
    groups: normalized.groups,
    ingredients,
  };
}

export function moveLaneToPosition(input: {
  groups: RecipeIngredientGroupInputType[];
  laneKey: string;
  targetIndex: number;
}) {
  const normalizedGroups = normalizeGroupPositions(input.groups);
  const currentLaneOrder = [
    UNGROUPED_LANE_KEY,
    ...normalizedGroups.map((group) => group.tempGroupKey),
  ];
  if (!currentLaneOrder.includes(input.laneKey)) {
    return {
      groups: normalizedGroups,
      laneOrder: currentLaneOrder,
    };
  }

  const withoutMoved = currentLaneOrder.filter((key) => key !== input.laneKey);
  const boundedTargetIndex = Math.min(
    Math.max(0, input.targetIndex),
    withoutMoved.length,
  );
  withoutMoved.splice(boundedTargetIndex, 0, input.laneKey);

  const groupByKey = new Map(
    normalizedGroups.map((group) => [group.tempGroupKey, group]),
  );
  const reorderedGroups = withoutMoved
    .filter((key) => key !== UNGROUPED_LANE_KEY)
    .map((key, index) => ({
      ...groupByKey.get(key)!,
      position: index,
    }));

  return {
    groups: reorderedGroups,
    laneOrder: withoutMoved,
  };
}

export function removeIngredientGroup(input: {
  ingredients: RecipeIngredientInputType[];
  groups: RecipeIngredientGroupInputType[];
  groupTempKey: string;
}) {
  const nextGroups = input.groups.filter(
    (group) => group.tempGroupKey !== input.groupTempKey,
  );
  // Group deletion is destructive by design: remove group and its rows.
  const movedIngredients = input.ingredients.filter(
    (ingredient) => ingredient.groupTempKey !== input.groupTempKey,
  );
  return normalizeGroupedIngredients({
    ingredients: movedIngredients,
    groups: nextGroups,
  });
}

export function IngredientSelector({
  ingredients,
  familyMembers,
  householdFamilyMembers,
  audienceMemberIds,
  servings,
  memberPortions = [],
  groups,
  value,
  onGroupsChange,
  onChange,
  onCreateIngredientRequested,
  onEditIngredientRequested,
}: IngredientSelectorProps) {
  const { control } = useFormContext<CreateRecipeFormValues>();
  const { errors } = useFormState({ control });
  const resolvedHouseholdMembers = householdFamilyMembers ?? familyMembers;
  const [expandedPanelsByRowKey, setExpandedPanelsByRowKey] = React.useState<
    Record<string, { people: boolean; note: boolean }>
  >({});
  const AUTO_SCROLL_EDGE_THRESHOLD_PX = 96;
  const AUTO_SCROLL_MAX_STEP_PX = 18;
  const [draggingIngredientKey, setDraggingIngredientKey] = React.useState<
    string | null
  >(null);
  const [draggingLaneKey, setDraggingLaneKey] = React.useState<string | null>(
    null,
  );
  const [activeIngredientDropSlot, setActiveIngredientDropSlot] =
    React.useState<string | null>(null);
  const [activeLaneDropIndex, setActiveLaneDropIndex] = React.useState<
    number | null
  >(null);
  const dragPointerYRef = React.useRef<number | null>(null);
  const autoScrollFrameRef = React.useRef<number | null>(null);
  const isDraggingRef = React.useRef(false);
  const amountInputsRef = React.useRef(new Map<string, HTMLInputElement>());
  const ingredientSelectSources = React.useMemo(
    () =>
      ingredients.map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        brand: ingredient.brand,
        descriptor: ingredient.descriptor,
        icon: ingredient.icon,
        category: ingredient.category,
      })),
    [ingredients],
  );

  const ingredientByIdForSelect = React.useMemo(
    () => buildIngredientSearchSourceMap(ingredientSelectSources),
    [ingredientSelectSources],
  );

  // Keep option list memoized for smoother typing in cmdk.
  const ingredientOptions = React.useMemo(
    () => ingredientsToSearchableSelectOptions(ingredientSelectSources),
    [ingredientSelectSources],
  );

  const renderRecipeFormIngredientLabel = React.useCallback(
    (option: SearchableSelectOption) =>
      renderIngredientSearchDropdownLabel(option, ingredientByIdForSelect),
    [ingredientByIdForSelect],
  );

  const renderRecipeFormIngredientTriggerLabel = React.useCallback(
    (option: SearchableSelectOption) =>
      renderIngredientSearchTriggerLabel(option, ingredientByIdForSelect),
    [ingredientByIdForSelect],
  );

  const normalizedGroups = React.useMemo(
    () => normalizeGroupPositions(groups),
    [groups],
  );
  const canonicalLaneOrder = React.useMemo(
    () => [
      UNGROUPED_LANE_KEY,
      ...normalizedGroups.map((group) => group.tempGroupKey),
    ],
    [normalizedGroups],
  );
  const [laneOrder, setLaneOrder] =
    React.useState<string[]>(canonicalLaneOrder);

  const normalizedValue = React.useMemo(
    () =>
      normalizeGroupedIngredients({
        ingredients: value,
        groups: normalizedGroups,
      }).ingredients,
    [normalizedGroups, value],
  );

  React.useEffect(() => {
    setLaneOrder((previous) => {
      const allowed = new Set(canonicalLaneOrder);
      const kept = previous.filter((key) => allowed.has(key));
      for (const key of canonicalLaneOrder) {
        if (!kept.includes(key)) {
          kept.push(key);
        }
      }
      if (
        kept.length === previous.length &&
        kept.every((key, index) => key === previous[index])
      ) {
        return previous;
      }
      return kept;
    });
  }, [canonicalLaneOrder]);

  const getLaneRows = React.useCallback(
    (groupTempKey: string | null) =>
      normalizedValue
        .filter((row) => (row.groupTempKey ?? null) === groupTempKey)
        .sort(
          (a, b) =>
            normalizePosition(a.position) - normalizePosition(b.position),
        ),
    [normalizedValue],
  );

  const stopAutoScroll = React.useCallback(() => {
    if (autoScrollFrameRef.current != null) {
      window.cancelAnimationFrame(autoScrollFrameRef.current);
      autoScrollFrameRef.current = null;
    }
    dragPointerYRef.current = null;
  }, []);

  const runAutoScrollFrame = React.useCallback(
    function runAutoScrollFrame() {
      if (!isDraggingRef.current) {
        stopAutoScroll();
        return;
      }
      const pointerY = dragPointerYRef.current;
      if (pointerY == null) {
        autoScrollFrameRef.current =
          window.requestAnimationFrame(runAutoScrollFrame);
        return;
      }
      let deltaY = 0;
      // Auto-scroll viewport near top/bottom edges so long drags are possible.
      if (pointerY <= AUTO_SCROLL_EDGE_THRESHOLD_PX) {
        const intensity =
          (AUTO_SCROLL_EDGE_THRESHOLD_PX - pointerY) /
          AUTO_SCROLL_EDGE_THRESHOLD_PX;
        deltaY = -Math.ceil(Math.max(1, intensity * AUTO_SCROLL_MAX_STEP_PX));
      } else if (
        pointerY >=
        window.innerHeight - AUTO_SCROLL_EDGE_THRESHOLD_PX
      ) {
        const intensity =
          (pointerY - (window.innerHeight - AUTO_SCROLL_EDGE_THRESHOLD_PX)) /
          AUTO_SCROLL_EDGE_THRESHOLD_PX;
        deltaY = Math.ceil(Math.max(1, intensity * AUTO_SCROLL_MAX_STEP_PX));
      }
      if (deltaY !== 0) {
        appScrollBy({ top: deltaY });
      }
      autoScrollFrameRef.current =
        window.requestAnimationFrame(runAutoScrollFrame);
    },
    [stopAutoScroll],
  );

  const trackDragPointer = React.useCallback(
    (clientY: number) => {
      dragPointerYRef.current = clientY;
      if (autoScrollFrameRef.current == null) {
        autoScrollFrameRef.current =
          window.requestAnimationFrame(runAutoScrollFrame);
      }
    },
    [runAutoScrollFrame],
  );

  React.useEffect(() => {
    isDraggingRef.current = Boolean(draggingIngredientKey || draggingLaneKey);
    if (!isDraggingRef.current) {
      stopAutoScroll();
      return;
    }
    const handleWindowDragOver = (event: DragEvent) => {
      trackDragPointer(event.clientY);
    };
    // Track pointer globally during native DnD so viewport scroll works beyond local slots.
    window.addEventListener("dragover", handleWindowDragOver);
    return () => {
      window.removeEventListener("dragover", handleWindowDragOver);
      stopAutoScroll();
    };
  }, [
    draggingIngredientKey,
    draggingLaneKey,
    stopAutoScroll,
    trackDragPointer,
  ]);

  const syncIngredients = React.useCallback(
    (nextIngredients: RecipeIngredientInputType[]) => {
      const normalized = normalizeGroupedIngredients({
        ingredients: nextIngredients,
        groups: normalizedGroups,
      });
      onChange(normalized.ingredients);
    },
    [normalizedGroups, onChange],
  );

  const syncGroupsAndIngredients = React.useCallback(
    (
      nextGroups: RecipeIngredientGroupInputType[],
      nextIngredients: RecipeIngredientInputType[],
    ) => {
      const normalized = normalizeGroupedIngredients({
        ingredients: nextIngredients,
        groups: nextGroups,
      });
      onGroupsChange(normalized.groups);
      onChange(normalized.ingredients);
    },
    [onChange, onGroupsChange],
  );

  const addIngredient = (groupTempKey: string | null) => {
    const lanePosition = normalizedValue.filter(
      (row) => (row.groupTempKey ?? null) === groupTempKey,
    ).length;
    syncIngredients([
      ...normalizedValue,
      {
        id: undefined,
        tempIngredientKey: crypto.randomUUID(),
        ingredientId: "",
        amount: null,
        unitId: null,
        memberAdjustments: [],
        additionalInfo: null,
        groupTempKey,
        position: lanePosition,
      },
    ]);
  };

  const addGroup = () => {
    const nextGroups = [
      ...normalizedGroups,
      {
        id: undefined,
        tempGroupKey: crypto.randomUUID(),
        name: "",
        position: normalizedGroups.length,
      },
    ];
    syncGroupsAndIngredients(nextGroups, [...normalizedValue]);
    const newGroupKey = nextGroups[nextGroups.length - 1]!.tempGroupKey;
    setLaneOrder((previous) => {
      const next = [...previous];
      if (!next.includes(UNGROUPED_LANE_KEY)) {
        next.push(UNGROUPED_LANE_KEY);
      }
      if (!next.includes(newGroupKey)) {
        next.push(newGroupKey);
      }
      return next;
    });
  };

  const renameGroup = (groupTempKey: string, name: string) => {
    const nextGroups = normalizedGroups.map((group) =>
      group.tempGroupKey === groupTempKey ? { ...group, name } : group,
    );
    onGroupsChange(nextGroups);
  };

  const deleteGroup = (groupTempKey: string) => {
    const normalized = removeIngredientGroup({
      groups: normalizedGroups,
      ingredients: normalizedValue,
      groupTempKey,
    });
    onGroupsChange(normalized.groups);
    onChange(normalized.ingredients);
  };

  const removeIngredient = (tempIngredientKey: string) => {
    syncIngredients(
      normalizedValue.filter(
        (ingredient) => ingredient.tempIngredientKey !== tempIngredientKey,
      ),
    );
  };

  const updateIngredient = (
    tempIngredientKey: string,
    patch: Partial<RecipeIngredientInputType>,
  ) => {
    const updated = normalizedValue.map((ingredient) =>
      ingredient.tempIngredientKey === tempIngredientKey
        ? { ...ingredient, ...patch }
        : ingredient,
    );
    syncIngredients(updated);
  };

  const getUnitsForIngredient = (ingredientId: string) => {
    const ing = ingredients.find((i) => i.id === ingredientId);
    return ing?.unitConversions ?? [];
  };

  // Export helper for unit tests so default-unit behavior remains locked down.
  const getDefaultUnitIdForIngredient = (ingredientId: string) => {
    const ingredient = ingredients.find(
      (candidate) => candidate.id === ingredientId,
    );
    if (!ingredient) {
      return null;
    }
    return resolveDefaultUnitIdForIngredient({
      defaultUnitId: ingredient.defaultUnitId,
      unitConversions: ingredient.unitConversions,
    });
  };

  const onDropToSlot = (
    targetGroupTempKey: string | null,
    targetPosition: number,
  ) => {
    if (!draggingIngredientKey) {
      return;
    }
    const moved = moveIngredientToPosition({
      ingredients: normalizedValue,
      groups: normalizedGroups,
      ingredientTempKey: draggingIngredientKey,
      targetGroupTempKey,
      targetPosition,
    });
    onChange(moved.ingredients);
    setActiveIngredientDropSlot(null);
    setDraggingIngredientKey(null);
    stopAutoScroll();
  };

  const renderDropSlot = (
    targetGroupTempKey: string | null,
    targetPosition: number,
  ) => {
    const slotKey = `${targetGroupTempKey ?? UNGROUPED_LANE_KEY}-${targetPosition}`;
    const isIngredientDragging =
      Boolean(draggingIngredientKey) && !draggingLaneKey;
    const isActiveSlot = activeIngredientDropSlot === slotKey;
    // Zero layout height: the real target is an absolutely positioned band (h-10) centered on the seam,
    // overlapping adjacent rows so drops are easy while idle spacing stays flush (pointer-events off).
    return (
      <div
        key={slotKey}
        className="relative h-0 w-full shrink-0 overflow-visible"
      >
        <div
          className={cn(
            "absolute left-0 right-0 top-0 z-10 -translate-y-1/2 rounded border border-dashed transition-colors",
            isIngredientDragging
              ? "pointer-events-auto h-10 border-muted-foreground/30 bg-muted/30"
              : "pointer-events-none h-px border-transparent bg-transparent",
            isActiveSlot &&
              isIngredientDragging &&
              "border-primary/70 bg-primary/10",
          )}
          onDragOver={(event) => {
            event.preventDefault();
            if (isIngredientDragging) {
              trackDragPointer(event.clientY);
              setActiveIngredientDropSlot(slotKey);
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault();
            if (isIngredientDragging) {
              trackDragPointer(event.clientY);
              setActiveIngredientDropSlot(slotKey);
            }
          }}
          onDragLeave={() => {
            if (activeIngredientDropSlot === slotKey) {
              setActiveIngredientDropSlot(null);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (draggingLaneKey) {
              return;
            }
            onDropToSlot(targetGroupTempKey, targetPosition);
          }}
          aria-hidden
        />
      </div>
    );
  };

  const renderIngredientRow = (item: RecipeIngredientInputType) => {
    const units = getUnitsForIngredient(item.ingredientId);
    const rowIndex = normalizedValue.findIndex(
      (row) => row.tempIngredientKey === item.tempIngredientKey,
    );
    const isAmountDisabled = !item.unitId;
    const rowKey = item.tempIngredientKey;
    const panelState = expandedPanelsByRowKey[rowKey] ?? {
      people: false,
      note: false,
    };
    const baseUnit = units.find((uc) => uc.unitId === item.unitId)?.unit;
    const adjustmentCount = getMemberAdjustmentCount(item.memberAdjustments);
    // Batch ÷ servings — same math as adjustment auto defaults.
    const perPortionAmount = getDefaultPerPersonAmount(item.amount, servings);
    const perPortionUnitLabel =
      perPortionAmount != null && baseUnit
        ? getUnitDisplayName({
            amount: perPortionAmount,
            unitName: baseUnit.name,
            unitNamePlural: baseUnit.namePlural ?? null,
          })
        : "";
    const showPerPortionHelper =
      perPortionAmount != null && Boolean(perPortionUnitLabel);

    const togglePanel = (panel: "people" | "note") => {
      setExpandedPanelsByRowKey((previous) => ({
        ...previous,
        [rowKey]: {
          ...panelState,
          [panel]: !panelState[panel],
        },
      }));
    };

    // Row action buttons (people / note / remove) — single render, positioned by CSS.
    const renderActionButtons = () => (
      <>
        <IngredientRowActionButton
          active={panelState.people}
          badgeCount={adjustmentCount}
          aria-label="Adjustments per portion"
          aria-expanded={panelState.people}
          onClick={() => togglePanel("people")}
        >
          <Users className="h-4 w-4" />
        </IngredientRowActionButton>
        <IngredientRowActionButton
          active={panelState.note}
          aria-label="Ingredient note"
          aria-expanded={panelState.note}
          onClick={() => togglePanel("note")}
        >
          <NotebookPen className="h-4 w-4" />
        </IngredientRowActionButton>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={INGREDIENT_ROW_LAYOUT_CLASSES.secondaryRemoveButton}
          aria-label="Remove ingredient"
          onClick={() => removeIngredient(item.tempIngredientKey)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </>
    );

    return (
      <div
        key={item.tempIngredientKey || rowIndex}
        className={`${INGREDIENT_ROW_LAYOUT_CLASSES.rowContainer} ${
          draggingIngredientKey === item.tempIngredientKey ? "opacity-60" : ""
        }`}
      >
        {/* Medium: buttons with amount (right). Large: fields row, then buttons row (left). */}
        <div className={INGREDIENT_ROW_LAYOUT_CLASSES.primaryLine}>
          <div className={INGREDIENT_ROW_LAYOUT_CLASSES.fieldsLine}>
            <div className={INGREDIENT_ROW_LAYOUT_CLASSES.ingredientRow}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={INGREDIENT_ROW_LAYOUT_CLASSES.dragHandle}
                aria-label="Drag ingredient"
                draggable
                onDragStart={(event) => {
                  event.stopPropagation();
                  setDraggingIngredientKey(item.tempIngredientKey);
                }}
                onDragEnd={() => {
                  setActiveIngredientDropSlot(null);
                  setDraggingIngredientKey(null);
                  stopAutoScroll();
                }}
              >
                <GripVertical className="h-4 w-4" />
              </Button>

              <div className={INGREDIENT_ROW_LAYOUT_CLASSES.ingredientContainer}>
                {/* Select + edit fused into one control; trash stays with the other row actions. */}
                <SearchableSelectWithAction
                  className="min-w-0 max-w-full"
                  options={ingredientOptions}
                  renderLabel={renderRecipeFormIngredientLabel}
                  renderTriggerLabel={renderRecipeFormIngredientTriggerLabel}
                  value={item.ingredientId || null}
                  onValueChange={(next) => {
                    if (!next) {
                      // Clearing ingredient should fully reset ingredient/unit/amount state.
                      updateIngredient(
                        item.tempIngredientKey,
                        buildClearIngredientPatch(),
                      );
                      return;
                    }
                    const unitId = getDefaultUnitIdForIngredient(next);
                    updateIngredient(item.tempIngredientKey, {
                      ingredientId: next,
                      unitId,
                    });
                    if (unitId) {
                      // Wait for the picker to close and the amount input to become enabled.
                      requestAnimationFrame(() => {
                        amountInputsRef.current.get(item.tempIngredientKey)?.focus();
                      });
                    }
                  }}
                  onCreateOption={(typedName) => {
                    if (rowIndex < 0) {
                      return;
                    }
                    onCreateIngredientRequested?.({
                      rowIndex,
                      initialName: typedName,
                    });
                  }}
                  placeholder="Select ingredient…"
                  searchPlaceholder="Search ingredients…"
                  emptyLabel="No ingredient found"
                  allowClear
                  clearLabel="Clear ingredient"
                  renderIcon={renderIngredientSearchIcon}
                  actionAriaLabel="Edit ingredient"
                  actionIcon={<Pencil className="h-4 w-4" />}
                  actionDisabled={!item.ingredientId}
                  onActionClick={() => {
                    if (!item.ingredientId) return;
                    onEditIngredientRequested?.(item.ingredientId);
                  }}
                />
              </div>
            </div>

            <div className={INGREDIENT_ROW_LAYOUT_CLASSES.amountAndActionsRow}>
              <div className={INGREDIENT_ROW_LAYOUT_CLASSES.amountUnitGroup}>
                <Input
                  ref={(input) => {
                    if (input) amountInputsRef.current.set(item.tempIngredientKey, input);
                    else amountInputsRef.current.delete(item.tempIngredientKey);
                  }}
                  type="number"
                  placeholder="Amount"
                  value={item.amount == null ? "" : item.amount.toString()}
                  onChange={(e) => {
                    const numValue =
                      e.target.value === "" ? null : parseFloat(e.target.value);
                    updateIngredient(item.tempIngredientKey, {
                      amount: numValue,
                    });
                  }}
                  className={INGREDIENT_ROW_LAYOUT_CLASSES.amountInput}
                  min={0}
                  // Allow arbitrary decimal precision (e.g. 0.75) in ingredient amounts.
                  step="any"
                  disabled={isAmountDisabled}
                />

                <Select
                  key={`${item.ingredientId}-${rowIndex}`}
                  // Keep Select controlled with empty-string sentinel to avoid stale Radix trigger text.
                  value={item.unitId ?? ""}
                  onValueChange={(unitId) => {
                    if (!unitId) {
                      // Clearing unit must also clear amount for nullable-unit flow.
                      updateIngredient(item.tempIngredientKey, {
                        unitId: null,
                        amount: null,
                      });
                      return;
                    }
                    updateIngredient(item.tempIngredientKey, { unitId });
                  }}
                  disabled={!item.ingredientId}
                >
                  <SelectTrigger
                    className={INGREDIENT_ROW_LAYOUT_CLASSES.unitTrigger}
                  >
                    <SelectValue placeholder="Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((uc) => (
                      <SelectItem key={uc.unitId} value={uc.unitId}>
                        {getUnitDisplayName({
                          amount: item.amount,
                          unitName: uc.unit.name,
                          unitNamePlural: uc.unit.namePlural ?? null,
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Always reserve width so filling amount/unit doesn’t shift the row. */}
                <span
                  className="flex h-9 pointer-coarse:h-11 shrink-0 items-center gap-1 whitespace-nowrap type-body tabular-nums text-muted-foreground"
                  aria-hidden={!showPerPortionHelper}
                  aria-label={
                    showPerPortionHelper
                      ? // Space between amount and unit (e.g. "1 piece", not "1piece").
                        `${formatIngredientAmount(perPortionAmount!)} ${perPortionUnitLabel} per portion`
                      : undefined
                  }
                >
                  {showPerPortionHelper ? (
                    <>
                      <span aria-hidden>=</span>
                      <span className="font-medium text-foreground">
                        {formatIngredientAmount(perPortionAmount!)}{" "}
                        {perPortionUnitLabel}
                      </span>
                      <span>/ portion</span>
                    </>
                  ) : (
                    <span className="invisible select-none">
                      = 00 g / portion
                    </span>
                  )}
                </span>
              </div>

              {/* Buttons: own row under amount when narrow (LEFT); same line as
                  amount and pushed RIGHT (ml-auto) once there's room (@lg+). */}
              <div className={INGREDIENT_ROW_LAYOUT_CLASSES.buttonsRow}>
                {renderActionButtons()}
              </div>
            </div>
          </div>
        </div>

        {panelState.people ? (
          <IngredientMemberAdjustmentsEditor
            memberAdjustments={item.memberAdjustments ?? []}
            onChange={(nextAdjustments) =>
              updateIngredient(item.tempIngredientKey, {
                memberAdjustments: nextAdjustments,
              })
            }
            familyMembers={resolvedHouseholdMembers}
            audienceMemberIds={audienceMemberIds}
            servings={servings}
            memberPortions={memberPortions}
            baseIngredientId={item.ingredientId}
            baseAmount={item.amount ?? null}
            baseUnitId={item.unitId ?? null}
            ingredients={ingredients}
            getAmountError={(familyMemberId) => {
              if (rowIndex < 0) return undefined;
              const adjustmentIndex = (item.memberAdjustments ?? []).findIndex(
                (row) => row.familyMemberId === familyMemberId,
              );
              if (adjustmentIndex < 0) return undefined;
              const fieldError =
                errors.ingredients?.[rowIndex]?.memberAdjustments?.[
                  adjustmentIndex
                ]?.amount;
              return fieldError?.message;
            }}
            onEditIngredientRequested={onEditIngredientRequested}
          />
        ) : null}

        {panelState.note ? (
          <IngredientNotePanel
            mode="edit"
            value={item.additionalInfo}
            onChange={(next) =>
              updateIngredient(item.tempIngredientKey, {
                additionalInfo: next,
              })
            }
          />
        ) : null}
      </div>
    );
  };

  const renderLane = (lane: {
    laneKey: string;
    title: string;
    groupTempKey: string | null;
    allowRename?: boolean;
  }) => {
    const laneRows = getLaneRows(lane.groupTempKey);
    const laneContainerClassName =
      "min-w-0 max-w-full space-y-1 rounded-md border border-border bg-card p-2";
    return (
      <section
        key={lane.groupTempKey ?? UNGROUPED_LANE_KEY}
        className={laneContainerClassName}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={INGREDIENT_ROW_LAYOUT_CLASSES.dragHandle}
            aria-label={`Drag lane ${lane.title}`}
            draggable
            onDragStart={(event) => {
              event.stopPropagation();
              setDraggingLaneKey(lane.laneKey);
            }}
            onDragEnd={() => {
              setActiveLaneDropIndex(null);
              setDraggingLaneKey(null);
              stopAutoScroll();
            }}
          >
            <GripVertical className="h-4 w-4" />
          </Button>
          {lane.allowRename ? (
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-sm">
              <Input
                value={lane.title}
                onChange={(event) => {
                  if (!lane.groupTempKey) {
                    return;
                  }
                  renameGroup(lane.groupTempKey, event.target.value);
                }}
                aria-label="Group name"
                placeholder="e.g. Sauce"
                className="min-w-0 max-w-full flex-1"
              />
              {lane.groupTempKey ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label="Remove group"
                  onClick={() => {
                    // Re-check at click time so deleteGroup always receives a string.
                    if (!lane.groupTempKey) {
                      return;
                    }
                    deleteGroup(lane.groupTempKey);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          ) : (
            <h4 className="type-label text-muted-foreground">{lane.title}</h4>
          )}
        </div>

        <div className="flex flex-col gap-1">
          {renderDropSlot(lane.groupTempKey, 0)}
          {laneRows.map((row, index) => (
            <React.Fragment key={row.tempIngredientKey}>
              {renderIngredientRow(row)}
              {renderDropSlot(lane.groupTempKey, index + 1)}
            </React.Fragment>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => addIngredient(lane.groupTempKey)}
        >
          Add ingredient
        </Button>
      </section>
    );
  };

  const ungroupedRows = getLaneRows(null);
  const shouldRenderUngroupedLane =
    ungroupedRows.length > 0 ||
    (normalizedGroups.length === 0 && normalizedValue.length > 0);
  // When the ungrouped lane is hidden, expose a footer action to add back an ungrouped row.
  const shouldShowFooterUngroupedAdd = !shouldRenderUngroupedLane;
  const visibleLanes = laneOrder
    .map((laneKey) => {
      if (laneKey === UNGROUPED_LANE_KEY) {
        if (!shouldRenderUngroupedLane) {
          return null;
        }
        return {
          laneKey,
          title: "Ungrouped",
          groupTempKey: null,
          allowRename: false,
        };
      }
      const group = normalizedGroups.find(
        (entry) => entry.tempGroupKey === laneKey,
      );
      if (!group) {
        return null;
      }
      return {
        laneKey,
        title: group.name,
        groupTempKey: group.tempGroupKey,
        allowRename: true,
      };
    })
    .filter(
      (
        lane,
      ): lane is {
        laneKey: string;
        title: string;
        groupTempKey: string | null;
        allowRename: boolean;
      } => Boolean(lane),
    );

  const onDropLane = (targetIndex: number) => {
    if (!draggingLaneKey) {
      return;
    }
    const moved = moveLaneToPosition({
      groups: normalizedGroups,
      laneKey: draggingLaneKey,
      targetIndex,
    });
    onGroupsChange(moved.groups);
    setLaneOrder(moved.laneOrder);
    setActiveLaneDropIndex(null);
    setDraggingLaneKey(null);
    stopAutoScroll();
  };

  const renderLaneDropSlot = (index: number) => {
    const isLaneDragging = Boolean(draggingLaneKey);
    const isActiveLaneSlot = activeLaneDropIndex === index;
    return (
      <div
        key={`lane-drop-slot-${index}`}
        className="relative h-0 w-full shrink-0 overflow-visible"
      >
        <div
          className={cn(
            "absolute left-0 right-0 top-0 z-10 -translate-y-1/2 rounded border border-dashed transition-colors",
            isLaneDragging
              ? "pointer-events-auto h-10 border-muted-foreground/30 bg-muted/30"
              : "pointer-events-none h-px border-transparent bg-transparent",
            isActiveLaneSlot &&
              isLaneDragging &&
              "border-primary/70 bg-primary/10",
          )}
          onDragOver={(event) => {
            event.preventDefault();
            if (isLaneDragging) {
              trackDragPointer(event.clientY);
              setActiveLaneDropIndex(index);
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault();
            if (isLaneDragging) {
              trackDragPointer(event.clientY);
              setActiveLaneDropIndex(index);
            }
          }}
          onDragLeave={() => {
            if (activeLaneDropIndex === index) {
              setActiveLaneDropIndex(null);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            onDropLane(index);
          }}
          aria-hidden
        />
      </div>
    );
  };

  return (
    <div className="min-w-0 w-full max-w-full">
      {/* Subheader lives in the parent form section so portions header can sit between title and lanes. */}
      <div className="flex min-w-0 flex-col gap-2">
        {visibleLanes.map((lane, index) => (
          <div
            key={`lane-${lane.laneKey}`}
            className="flex min-w-0 flex-col gap-0"
          >
            {index === 0 ? renderLaneDropSlot(0) : null}
            {renderLane(lane)}
            {renderLaneDropSlot(index + 1)}
          </div>
        ))}
      </div>

      <div
        className={`${visibleLanes.length === 0 ? "mt-0" : "mt-3"} flex justify-start gap-2`}
      >
        {shouldShowFooterUngroupedAdd ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => addIngredient(null)}
          >
            Add ingredient
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={addGroup}>
          Add group
        </Button>
      </div>
    </div>
  );
}

export function getDefaultUnitIdFromConversions(
  units: IngredientType["unitConversions"],
) {
  // Backward-compatible export for older call sites and tests.
  return getFallbackUnitIdFromConversions(units);
}

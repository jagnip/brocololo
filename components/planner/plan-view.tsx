"use client";

import { useEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
  formatDayLabel,
  getOrderedPlanSlots,
  getPlanSlotKey,
  getMealsForDate,
  groupSlotsByDate,
  getBatchGroupLabels,
} from "@/lib/planner/helpers";
import {
  buildCookingCombinationsFromSlots,
  getBatchGroupSlotsForRecipe,
  getRecipeCookingHref,
} from "@/lib/planner/plan-recipe-link";
import {
  PlanBatchInput,
  PlanInputType,
  PlanSlotMealPayload,
  SetPlanMealOptions,
  SlotInputType,
} from "@/types/planner";
import { RecipeType } from "@/types/recipe";
import { PlannerSlotCard } from "./planner-slot-card";
import {
  PLANNER_SLOT_DND_TYPE,
  PlannerSlotDndWrapper,
  PlannerSlotDragOverlayPreview,
  getPlannerSlotDragPreview,
  type PlannerSlotDragData,
} from "./planner-slot-dnd";
import { Subheader } from "@/components/recipes/recipe-page/subheader";
import { getIngredientDisplayName } from "@/lib/ingredients/format";
import type { LogIngredientOption } from "@/components/log/log-ingredients-form";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import { PlannerBulkActionsFooter } from "./planner-bulk-actions-footer";
import { PlanSlotMealDialog } from "./plan-slot-meal-dialog";
import { PlannerBulkEditEatersDialog } from "./planner-bulk-edit-eaters-dialog";
import { useSlotBulkSelection } from "./use-slot-bulk-selection";
import { getBulkEditMealsDialogCopy } from "@/lib/planner/plan-slot-meal-dialog-copy";
import { PLANNER_MEAL_TYPE_TO_OCCASION_SLUG } from "@/lib/planner/recipe-picker-filters";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { PlanBatchDialog } from "./plan-batch-dialog";

function getFridgeMatchIngredients(
  recipe: RecipeType,
  fridgeIngredientIds: string[],
): string[] {
  if (fridgeIngredientIds.length === 0) return [];
  return recipe.ingredients
    .filter((ri) => fridgeIngredientIds.includes(ri.ingredientId))
    .map((ri) =>
      getIngredientDisplayName(
        ri.ingredient.name,
        ri.ingredient.brand,
        ri.ingredient.descriptor,
      ),
    );
}

type PlanViewProps = {
  plan: PlanInputType;
  batches?: PlanBatchInput[];
  fridgeIngredientIds?: string[];
  recipes: RecipeType[];
  ingredientOptions: LogIngredientOption[];
  onShuffle?: (slotKey: string) => void;
  onSetMeal?: (
    slotKey: string,
    payload: PlanSlotMealPayload,
    options?: SetPlanMealOptions,
  ) => void;
  onRemove?: (slotKey: string) => void;
  /** Slot↔slot rearrange (move / swap). Enables DnD when provided. */
  onRearrangeSlots?: (sourceKey: string, targetKey: string) => void;
  onToggleUsed?: (slotKey: string) => void;
  familyMembers?: FamilyMemberRow[];
  onAudienceChange?: (slotKey: string, memberIds: string[]) => void;
  onBatchesChange?: (batches: PlanBatchInput[]) => void;
  /**
   * Create-plan column titles own type-h2; days step down to subtext.
   * Plan detail keeps day labels as section titles (default).
   */
  dayLabelVariant?: "title" | "subtext";
};

export function PlanView({
  plan,
  batches = [],
  fridgeIngredientIds = [],
  recipes,
  ingredientOptions,
  onShuffle,
  onSetMeal,
  onRemove,
  onRearrangeSlots,
  onToggleUsed,
  familyMembers = [],
  onAudienceChange,
  onBatchesChange,
  dayLabelVariant = "title",
}: PlanViewProps) {
  const selectionRootRef = useRef<HTMLElement>(null);
  const [isBulkReplaceDialogOpen, setIsBulkReplaceDialogOpen] = useState(false);
  const [isBulkEditEatersDialogOpen, setIsBulkEditEatersDialogOpen] =
    useState(false);
  const [activeDrag, setActiveDrag] = useState<PlannerSlotDragData | null>(
    null,
  );
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);

  // Mouse distance vs touch long-press so clicks/taps still open the meal dialog.
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const orderedSlotKeys = getOrderedPlanSlots(plan).map((slot) =>
    getPlanSlotKey(slot),
  );
  const {
    selectedKeys,
    selectedCount,
    isSelected,
    setSelectionForKey,
    selectOnlyKey,
    shiftSelectToKey,
    clearSelection,
  } = useSlotBulkSelection({
    orderedKeys: orderedSlotKeys,
    onSelectionClearedByRebuild: () => {
      toast.info("Selection cleared after date range change.");
    },
  });

  useEffect(() => {
    if (selectedCount === 0) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (isBulkReplaceDialogOpen || isBulkEditEatersDialogOpen || activeDrag) return;
      if (event.target.closest('[data-planner-bulk-actions], [role="dialog"], [role="alertdialog"]')) return;
      const card = event.target.closest("[data-planner-selection-card]");
      if (card && selectionRootRef.current?.contains(card)) return;
      clearSelection();
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || activeDrag) return;
      if (isBulkReplaceDialogOpen || isBulkEditEatersDialogOpen) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      clearSelection();
    };

    document.addEventListener("click", handleOutsideClick, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("click", handleOutsideClick, true);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [selectedCount, clearSelection, isBulkReplaceDialogOpen, isBulkEditEatersDialogOpen, activeDrag]);

  if (plan.length === 0) {
    return null;
  }

  const slotsByDate = groupSlotsByDate(plan);
  const sortedDates = Array.from(slotsByDate.keys()).sort();
  // Compute once per render so every card can look up its live "N of M" label.
  const batchLabels = getBatchGroupLabels(plan, batches);
  const bulkReplaceDialogCopy = getBulkEditMealsDialogCopy(selectedCount);
  const canBulkEditEaters = onAudienceChange && familyMembers.length > 0;
  const selectedSlots = plan.filter((slot) => selectedKeys.has(getPlanSlotKey(slot)));
  const selectedRecipeSlots = selectedSlots.filter((slot) => slot.recipe != null);
  const selectedExtraValues = selectedRecipeSlots.map((slot) => slot.extraPortions ?? 0);
  const bulkInitialExtraPortions = selectedExtraValues.length === 0
    ? undefined
    : selectedExtraValues.every((value) => value === selectedExtraValues[0])
      ? selectedExtraValues[0]!
      : null;
  const canRearrange = Boolean(onRearrangeSlots);
  const selectedMealTypes = new Set(
    plan
      .filter((slot) => selectedKeys.has(getPlanSlotKey(slot)))
      .map((slot) => slot.mealType),
  );
  const [selectedMealType] = selectedMealTypes;
  const bulkInitialOccasionSlug =
    selectedMealTypes.size === 1
      ? PLANNER_MEAL_TYPE_TO_OCCASION_SLUG[selectedMealType]
      : null;

  // Seed bulk audience from the common defaulted audience across selected slots;
  // fall back to all members when the selection disagrees.
  const bulkInitialAudienceIds = (() => {
    const allMemberIds = familyMembers.map((member) => member.id);
    const keys = Array.from(selectedKeys);
    if (keys.length === 0) return allMemberIds;

    const audiences = keys.map((slotKey) => {
      const slot = plan.find((item) => getPlanSlotKey(item) === slotKey);
      if (
        slot?.cookingFamilyMemberIds &&
        slot.cookingFamilyMemberIds.length > 0
      ) {
        return [...slot.cookingFamilyMemberIds].sort();
      }
      return [...allMemberIds].sort();
    });

    const first = audiences[0]?.join(",") ?? "";
    const allMatch = audiences.every((ids) => ids.join(",") === first);
    return allMatch && audiences[0] ? audiences[0] : allMemberIds;
  })();

  const handleBulkReplaceSave = async (payload: PlanSlotMealPayload) => {
    if (!onSetMeal) return;

    // Explicitly selected batch slots are one cook; unselected meals go to Storage.
    const sharedBatchGroupId =
      payload.kind === "recipe" &&
      payload.recipe.isBatchRecipe &&
      (selectedKeys.size > 1 || payload.recipe.plannedMealCount > 1)
        ? crypto.randomUUID()
        : null;

    selectedKeys.forEach((slotKey) => {
      onSetMeal(slotKey, payload, {
        expandMultiMeal: false,
        batchGroupId: sharedBatchGroupId,
      });
    });
    setIsBulkReplaceDialogOpen(false);
    clearSelection();
  };

  const handleBulkRemoveMeals = () => {
    if (!onRemove) return;

    selectedKeys.forEach((slotKey) => {
      onRemove(slotKey);
    });
    clearSelection();
  };

  const handleBulkEditEatersSave = (update: string[] | { memberIds: string[]; extraPortions?: number }) => {
    if (!onAudienceChange) return;
    const memberIds = Array.isArray(update) ? update : update.memberIds;
    const extraPortions = Array.isArray(update) ? undefined : update.extraPortions;

    // Apply the same audience to every selected slot for a simple bulk replace flow.
    selectedKeys.forEach((slotKey) => {
      onAudienceChange(slotKey, memberIds);
    });
    if (extraPortions !== undefined && onSetMeal) {
      selectedRecipeSlots.forEach((slot) => {
        onSetMeal(getPlanSlotKey(slot), {
          kind: "recipe",
          recipe: slot.recipe!,
          cookingFamilyMemberIds: memberIds,
          extraPortions,
        }, { expandMultiMeal: false });
      });
    }
    setIsBulkEditEatersDialogOpen(false);
    clearSelection();
  };

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as PlannerSlotDragData | undefined;
    if (data?.type === PLANNER_SLOT_DND_TYPE) {
      setActiveDrag(data);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDrag(null);
    if (!onRearrangeSlots) return;

    const activeData = event.active.data.current as
      | PlannerSlotDragData
      | undefined;
    const overData = event.over?.data.current as
      | PlannerSlotDragData
      | undefined;
    if (!activeData || !overData) return;
    if (
      activeData.type !== PLANNER_SLOT_DND_TYPE ||
      overData.type !== PLANNER_SLOT_DND_TYPE
    ) {
      return;
    }
    if (activeData.slotKey === overData.slotKey) return;

    // Silent rearrange — no toast / confirm.
    onRearrangeSlots(activeData.slotKey, overData.slotKey);
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
  };

  function renderSlot(slot: SlotInputType) {
    const slotKey = getPlanSlotKey(slot);
    const householdIds = familyMembers.map((member) => member.id);
    // Batch recipes hand off the whole group's eaters; non-batch only this slot.
    const recipeCookingHref = slot.recipe
      ? getRecipeCookingHref(
          slot.recipe.slug,
          slot.recipe.isBatchRecipe && slot.batchGroupId
            ? getBatchGroupSlotsForRecipe(
                plan,
                slot.batchGroupId,
                slot.recipe.id,
              )
            : [slot],
          householdIds,
          batches.find((batch) => batch.id === slot.batchGroupId && batch.recipeId === slot.recipe?.id),
        )
      : undefined;

    const isFilled = Boolean(slot.recipe || slot.customMeal);
    const preview = getPlannerSlotDragPreview(slot);

    const card = (
      <PlannerSlotCard
        slot={slot}
        isSelected={isSelected(slotKey)}
        onSelectionChange={(checked) => setSelectionForKey(slotKey, checked)}
        onCardSelect={({ shiftKey, metaKey, ctrlKey }) => {
          if (shiftKey) {
            shiftSelectToKey(slotKey);
          } else if (metaKey || ctrlKey) {
            setSelectionForKey(slotKey, !isSelected(slotKey));
          } else {
            selectOnlyKey(slotKey);
          }
        }}
        fridgeMatchIngredients={
          slot.recipe
            ? getFridgeMatchIngredients(slot.recipe, fridgeIngredientIds)
            : []
        }
        onShuffle={onShuffle ? () => onShuffle(slotKey) : undefined}
        onSetMeal={
          onSetMeal ? (payload) => onSetMeal(slotKey, payload) : undefined
        }
        onRemove={onRemove ? () => onRemove(slotKey) : undefined}
        onToggleUsed={onToggleUsed ? () => onToggleUsed(slotKey) : undefined}
        familyMembers={familyMembers}
        onAudienceChange={
          onAudienceChange
            ? (memberIds) => onAudienceChange(slotKey, memberIds)
            : undefined
        }
        batchLabel={batchLabels.get(slotKey)}
        onEditBatch={
          slot.recipe?.isBatchRecipe && slot.batchGroupId && onBatchesChange
            ? () => setEditingBatchId(slot.batchGroupId!)
            : undefined
        }
        recipeCookingHref={recipeCookingHref}
        recipes={recipes}
        ingredientOptions={ingredientOptions}
      />
    );

    if (!canRearrange) {
      return card;
    }

    return (
      <PlannerSlotDndWrapper
        slotKey={slotKey}
        canDrag={isFilled}
        title={preview.title}
        imageUrl={preview.imageUrl}
        isCustom={preview.isCustom}
      >
        {card}
      </PlannerSlotDndWrapper>
    );
  }

  const grid = (
    <section
      ref={selectionRootRef}
      className={cn(
        "min-w-0",
        // Create plan: tighter day rhythm under the column title. Plan detail keeps roomier sections.
        dayLabelVariant === "subtext" ? "space-y-5" : "space-y-8",
      )}
    >
      {sortedDates.map((dateKey) => {
        const { date, breakfast, lunch, dinner } = getMealsForDate(
          slotsByDate,
          dateKey,
        );

        return (
          <article
            key={dateKey}
            className={cn(
              "min-w-0",
              dayLabelVariant === "subtext" ? "space-y-2" : "space-y-4",
            )}
          >
            {/* title = column-level Subheader; subtext = under "Meal plan for …". */}
            {dayLabelVariant === "subtext" ? (
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                {formatDayLabel(date)}
              </h3>
            ) : (
              <Subheader>{formatDayLabel(date)}</Subheader>
            )}
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {breakfast && <div>{renderSlot(breakfast)}</div>}
              {lunch && <div>{renderSlot(lunch)}</div>}
              {dinner && <div>{renderSlot(dinner)}</div>}
            </div>
          </article>
        );
      })}
      <PlannerBulkActionsFooter
        selectedCount={selectedCount}
        onReplaceMeals={
          onSetMeal ? () => setIsBulkReplaceDialogOpen(true) : undefined
        }
        onEditEaters={
          canBulkEditEaters
            ? () => setIsBulkEditEatersDialogOpen(true)
            : undefined
        }
        onRemoveMeals={onRemove ? handleBulkRemoveMeals : undefined}
        onDone={clearSelection}
      />

      {onSetMeal ? (
        <PlanSlotMealDialog
          open={isBulkReplaceDialogOpen}
          onOpenChange={setIsBulkReplaceDialogOpen}
          title={bulkReplaceDialogCopy.title}
          subtitle={bulkReplaceDialogCopy.subtitle}
          saveLabel={bulkReplaceDialogCopy.saveLabel}
          recipes={recipes}
          ingredientOptions={ingredientOptions}
          initialRecipeId={null}
          initialCustomName=""
          initialRows={[]}
          defaultTab="repository"
          initialOccasionSlug={bulkInitialOccasionSlug}
          familyMembers={familyMembers}
          cookingFamilyMemberIds={bulkInitialAudienceIds}
          initialExtraPortions={0}
          isSaving={false}
          onCancel={() => setIsBulkReplaceDialogOpen(false)}
          onSave={handleBulkReplaceSave}
        />
      ) : null}
      {canBulkEditEaters ? (
        <PlannerBulkEditEatersDialog
          open={isBulkEditEatersDialogOpen}
          familyMembers={familyMembers}
          initialMemberIds={bulkInitialAudienceIds}
          initialExtraPortions={bulkInitialExtraPortions}
          onCancel={() => setIsBulkEditEatersDialogOpen(false)}
          onSave={handleBulkEditEatersSave}
        />
      ) : null}
      {editingBatchId ? (() => {
        const firstSlot = plan.find(
          (slot) => slot.batchGroupId === editingBatchId && slot.recipe?.isBatchRecipe,
        );
        if (!firstSlot?.recipe) return null;
        const scheduledSlots = getBatchGroupSlotsForRecipe(
          plan,
          editingBatchId,
          firstSlot.recipe.id,
        );
        return (
          <PlanBatchDialog
            key={editingBatchId}
            open
            recipeName={firstSlot.recipe.name}
            alreadyCooked={scheduledSlots.every((slot) => slot.alreadyCooked)}
            batch={batches.find((batch) => batch.id === editingBatchId) ?? {
              id: editingBatchId,
              recipeId: firstSlot.recipe.id,
              storageRows: [],
            }}
            onSave={onBatchesChange ? (nextBatch) => onBatchesChange([
              ...batches.filter((batch) => batch.id !== nextBatch.id),
              nextBatch,
            ]) : undefined}
            scheduledCombinations={buildCookingCombinationsFromSlots(
              scheduledSlots,
              familyMembers.map((member) => member.id),
            )}
            familyMembers={familyMembers}
            onRemove={onRemove ? () => {
              for (const slot of scheduledSlots) {
                onRemove(getPlanSlotKey(slot));
              }
            } : undefined}
            onOpenChange={(open) => {
              if (!open) setEditingBatchId(null);
            }}
          />
        );
      })() : null}
    </section>
  );

  if (!canRearrange) {
    return grid;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      {grid}
      <DragOverlay dropAnimation={null}>
        {activeDrag ? (
          <PlannerSlotDragOverlayPreview
            title={activeDrag.title}
            imageUrl={activeDrag.imageUrl}
            isCustom={activeDrag.isCustom}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

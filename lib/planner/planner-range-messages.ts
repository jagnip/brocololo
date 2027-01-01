export function formatMealCountLabel(count: number): string {
  return count === 1 ? "1 meal" : `${count} meals`;
}

export function formatMovedMealsToast(movedCount: number): string | null {
  if (movedCount <= 0) {
    return null;
  }
  return movedCount === 1
    ? "Moved 1 meal to a new day."
    : `Moved ${movedCount} meals to new days.`;
}

export function formatRangeChangeDialogTitle(unallocatableCount: number): string {
  return unallocatableCount === 1
    ? "A meal can't be kept in this range"
    : "Some meals can't be kept in this range";
}

export function formatRangeChangeDialogDescription(params: {
  relocatedCount: number;
  unallocatableCount: number;
}): string {
  const { relocatedCount, unallocatableCount } = params;
  const remainingLabel = formatMealCountLabel(unallocatableCount);

  if (relocatedCount > 0) {
    const movedLabel = formatMealCountLabel(relocatedCount);
    if (unallocatableCount === 1) {
      return `Moved ${movedLabel} to free days. ${remainingLabel} doesn't fit and will be removed if you continue.`;
    }
    return `Moved ${movedLabel} to free days. ${remainingLabel} don't fit and will be removed if you continue.`;
  }

  if (unallocatableCount === 1) {
    return `${remainingLabel} doesn't fit the new dates and will be removed if you continue.`;
  }

  return `${remainingLabel} don't fit the new dates and will be removed if you continue.`;
}

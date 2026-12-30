export function matchesGroceryName(name: string, query: string): boolean {
  const fold = (value: string) =>
    value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  return fold(name).includes(fold(query.trim()));
}

export function matchesGroceryFilters(
  item: { displayLabel: string; category: { id: string }; purchased: boolean },
  filters: { categoryId: string; query: string; showBought: boolean },
): boolean {
  return (
    (!filters.categoryId || item.category.id === filters.categoryId) &&
    matchesGroceryName(item.displayLabel, filters.query) &&
    (filters.showBought || Boolean(filters.query.trim()) || !item.purchased)
  );
}

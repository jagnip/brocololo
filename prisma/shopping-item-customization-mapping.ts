type PublicItem = { id: string; supermarketUrl: string | null; additionalInfo: string | null; substitutionNote: string | null };

export function mapShoppingItemCustomizations(items: PublicItem[], userIds: string[]) {
  return items.flatMap(({ id, supermarketUrl, additionalInfo, substitutionNote }) =>
    supermarketUrl || additionalInfo || substitutionNote
      ? [...new Set(userIds)].map((userId) => ({ userId, shoppingItemId: id, supermarketUrl, additionalInfo, substitutionNote }))
      : [],
  );
}

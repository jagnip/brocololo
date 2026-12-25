import { ShoppingItemFormContainer } from "@/components/catalog/shopping-item-form-container";

export default async function EditShoppingItemPage({ params }: { params: Promise<{ shoppingItemId: string }> }) {
  const { shoppingItemId } = await params;
  return <div className="page-container"><ShoppingItemFormContainer shoppingItemId={shoppingItemId} /></div>;
}

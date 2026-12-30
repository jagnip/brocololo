import { SavedListsManager } from "@/components/groceries/library/saved-lists-manager";
import { requireUser } from "@/lib/auth/session";
import { getIngredientLists } from "@/lib/db/ingredient-lists";

export default async function SavedListsPage() {
  const { id: userId } = await requireUser();
  const lists = await getIngredientLists(userId);
  return <SavedListsManager lists={lists} />;
}

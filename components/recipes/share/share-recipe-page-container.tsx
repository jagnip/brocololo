import { notFound } from "next/navigation";
import { ShareRecipePage } from "@/components/recipes/share/share-recipe-page";
import { getIngredients } from "@/lib/db/ingredients";
import { resolveRecipeShare } from "@/lib/db/recipe-share";
import { getRecipeById } from "@/lib/db/recipes";
import { toStandardPortionRecipe } from "@/lib/recipes/standard-portion";

type ShareRecipePageContainerProps = {
  token: string;
};

/**
 * Public entry for a shared recipe. Loads the recipe as its owner, then reduces it to the
 * standard portion and only the catalog entries it uses, so nothing about the household or the
 * rest of the catalog reaches the browser.
 */
export async function ShareRecipePageContainer({ token }: ShareRecipePageContainerProps) {
  const share = await resolveRecipeShare(token);
  if (!share) {
    notFound();
  }

  const recipe = await getRecipeById(share.userId, share.recipeId);
  if (!recipe) {
    notFound();
  }

  const usedIngredientIds = new Set(recipe.ingredients.map((row) => row.ingredientId));
  const catalog = (await getIngredients(share.userId)).filter((ingredient) =>
    usedIngredientIds.has(ingredient.id),
  );

  return <ShareRecipePage recipe={toStandardPortionRecipe(recipe)} ingredients={catalog} />;
}

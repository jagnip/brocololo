import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShareRecipePage } from "@/components/recipes/share/share-recipe-page";
import { getIngredients } from "@/lib/db/ingredients";
import { resolveRecipeShare } from "@/lib/db/recipe-share";
import { getRecipeById } from "@/lib/db/recipes";
import { APP_NAME } from "@/lib/constants";
import { getRecipeDisplayImageUrl } from "@/lib/recipes/helpers";
import { toStandardPortionRecipe } from "@/lib/recipes/standard-portion";

/** Loads the shared recipe as its owner, once per request (the page and its metadata both need it). */
const loadSharedRecipe = cache(async (token: string) => {
  const share = await resolveRecipeShare(token);
  if (!share) {
    return null;
  }
  const recipe = await getRecipeById(share.userId, share.recipeId);
  if (!recipe) {
    return null;
  }
  return { ownerId: share.userId, recipe };
});

// The link is the only protection, so keep it out of search results and Referer headers.
const PRIVATE_LINK_METADATA = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
} satisfies Metadata;

/**
 * What a chat app or social network shows when the link is pasted: the recipe's name, its times and
 * its cover photo. Only things the public page already shows.
 */
export async function getShareRecipeMetadata(token: string): Promise<Metadata> {
  const shared = await loadSharedRecipe(token);
  if (!shared) {
    return PRIVATE_LINK_METADATA;
  }
  const { recipe } = shared;
  const description = `Hands-on ${recipe.handsOnTime} min · Total ${recipe.totalTime} min`;
  const imageUrl = getRecipeDisplayImageUrl(recipe.images);

  return {
    ...PRIVATE_LINK_METADATA,
    title: recipe.name,
    description,
    openGraph: {
      type: "article",
      title: recipe.name,
      description,
      siteName: APP_NAME,
      ...(imageUrl ? { images: [{ url: imageUrl }] } : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: recipe.name,
      description,
    },
  };
}

type ShareRecipePageContainerProps = {
  token: string;
};

/**
 * Public entry for a shared recipe. Loads the recipe as its owner, then reduces it to the
 * standard portion and only the catalog entries it uses, so nothing about the household or the
 * rest of the catalog reaches the browser.
 */
export async function ShareRecipePageContainer({ token }: ShareRecipePageContainerProps) {
  const shared = await loadSharedRecipe(token);
  if (!shared) {
    notFound();
  }
  const { ownerId, recipe } = shared;

  const usedIngredientIds = new Set(recipe.ingredients.map((row) => row.ingredientId));
  const catalog = (await getIngredients(ownerId)).filter((ingredient) =>
    usedIngredientIds.has(ingredient.id),
  );

  return <ShareRecipePage recipe={toStandardPortionRecipe(recipe)} ingredients={catalog} />;
}

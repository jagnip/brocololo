"use client";

import { Badge } from "@/components/ui/badge";
import { ImageGallery } from "@/components/recipes/image-gallery";
import { InstructionsSection } from "@/components/recipes/recipe-page/instructions-section";
import { NotesSection } from "@/components/recipes/recipe-page/notes-section";
import {
  RecipePageProvider,
  useRecipePageBaseData,
} from "@/components/context/recipe-page-context";
import {
  PhoneSummaryBar,
  PortionsCard,
  StandardNutritionCard,
} from "@/components/recipes/share/share-recipe-controls";
import { ShareRecipeHeader } from "@/components/recipes/share/share-recipe-header";
import { ShareRecipeIngredients } from "@/components/recipes/share/share-recipe-ingredients";
import {
  STANDARD_PORTION_MEMBERS,
  standardPortionCookParam,
} from "@/lib/recipes/standard-portion";
import type { IngredientType } from "@/types/ingredient";
import type { RecipeType } from "@/types/recipe";

type ShareRecipePageProps = {
  /** Already reduced to the standard portion by `toStandardPortionRecipe`. */
  recipe: RecipeType;
  /** Catalog entries for the recipe's ingredients only. */
  ingredients: IngredientType[];
};

const BADGE_CATEGORY_TYPES = ["MEAL_OCCASION", "PROTEIN", "RECIPE_TYPE"];

function ShareRecipeLayout() {
  const { recipe } = useRecipePageBaseData();
  const categories = BADGE_CATEGORY_TYPES.flatMap((type) =>
    recipe.categories.filter((category) => category.type === type),
  );

  return (
    <>
      <ShareRecipeHeader recipeName={recipe.name} />
      <h1 className="sr-only">{recipe.name}</h1>

      {/* Room for the phone summary bar. */}
      <div className="page-container pt-6 pb-28 md:pb-10">
        <div className="grid grid-cols-1 gap-block md:grid-cols-5">
          <div className="flex flex-wrap gap-item md:col-span-5">
            <Badge variant="outline">Hands-on: {recipe.handsOnTime} min</Badge>
            <Badge variant="outline">Total: {recipe.totalTime} min</Badge>
            {categories.map((category) => (
              <Badge key={category.id} variant="secondary">
                {category.name}
              </Badge>
            ))}
          </div>

          {/* Phone order: photo → ingredients → instructions → notes. */}
          <div className="contents md:col-span-3 md:block md:min-w-0 md:space-y-block">
            <div className="order-1 md:order-none">
              <ImageGallery images={recipe.images || []} />
            </div>
            <div className="order-3 md:order-none">
              <InstructionsSection />
            </div>
            <div className="order-4 empty:hidden md:order-none">
              <NotesSection />
            </div>
          </div>

          {/* Desktop: portions, nutrition and ingredients stay in view while cooking. */}
          <aside className="order-2 min-w-0 md:order-none md:col-span-2 md:sticky md:top-14 md:max-h-dvh md:self-start md:overflow-y-auto md:pb-14">
            <div className="space-y-block">
              <div className="hidden space-y-block md:block">
                <PortionsCard />
                <StandardNutritionCard />
              </div>
              <ShareRecipeIngredients />
            </div>
          </aside>
        </div>
      </div>

      <PhoneSummaryBar />
    </>
  );
}

/**
 * Public recipe page. Household context is replaced by one stand-in eater (see
 * `STANDARD_PORTION_MEMBERS`) so the recipe page's own scaling and nutrition give the amounts.
 */
export function ShareRecipePage({ recipe, ingredients }: ShareRecipePageProps) {
  return (
    <RecipePageProvider
      recipe={recipe}
      ingredients={ingredients}
      familyMembers={STANDARD_PORTION_MEMBERS}
      availableLogDateKeys={[]}
      initialCookParam={standardPortionCookParam(recipe.servings)}
    >
      <ShareRecipeLayout />
    </RecipePageProvider>
  );
}

import type { FamilyMemberRow } from "@/lib/db/family-members";
import { encodePlanCookParam } from "@/lib/recipes/plan-cook-session-link";
import type { RecipeType } from "@/types/recipe";

export const STANDARD_PORTION_MEMBER_ID = "standard-portion";

/**
 * The share page has no household, but the recipe page's scaling and nutrition logic works from
 * household members. So the page gives it one stand-in eater with a 1× portion size and no
 * adjustments. Their portion is exactly the recipe's standard portion: the recipe as written
 * divided by its servings. The number of portions the reader picks is that eater's meal count.
 */
export const STANDARD_PORTION_MEMBERS: FamilyMemberRow[] = [
  {
    id: STANDARD_PORTION_MEMBER_ID,
    name: "",
    isSelf: true,
    sortOrder: 0,
    portionMultiplier: 1,
  },
];

/** Starting cook session for the share page: the stand-in eater cooks `portions` meals. */
export function standardPortionCookParam(portions: number): string {
  return encodePlanCookParam([
    { memberIds: [STANDARD_PORTION_MEMBER_ID], count: portions },
  ]);
}

/**
 * Removes everything household-specific from a recipe before it reaches a public page:
 * per-person ingredient adjustments (also under each step's linked ingredients), portion sizes,
 * preferences, the cooking audience and planner usage. What's left is the recipe as written.
 */
export function toStandardPortionRecipe(recipe: RecipeType): RecipeType {
  const withoutAdjustments = <
    Row extends { memberAdjustments: unknown[]; appliesToEveryone: boolean },
  >(
    row: Row,
  ): Row => ({
    ...row,
    memberAdjustments: [],
    appliesToEveryone: true,
  });

  return {
    ...recipe,
    userId: "",
    lastUsedInPlanner: null,
    audienceMembers: [],
    memberPortions: [],
    memberPreferences: [],
    ingredients: recipe.ingredients.map(withoutAdjustments),
    instructions: recipe.instructions.map((step) => ({
      ...step,
      ingredients: step.ingredients.map((link) => ({
        ...link,
        recipeIngredient: withoutAdjustments(link.recipeIngredient),
      })),
    })),
  };
}

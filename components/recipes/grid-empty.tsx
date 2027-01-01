import Link from "next/link";
import { Archive, ChefHat, SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";

type RecipeGridEmptyProps = {
  archived?: boolean;
  hasFilters?: boolean;
  /** Clears filters in place; without it, Clear filters links to the unfiltered list. */
  onClearFilters?: () => void;
};

export function RecipeGridEmpty({
  archived = false,
  hasFilters = false,
  onClearFilters,
}: RecipeGridEmptyProps) {
  if (hasFilters) {
    const unfilteredHref = archived ? `${ROUTES.recipes}?view=archived` : ROUTES.recipes;
    return (
      <EmptyState
        grid
        size="page"
        icon={SearchX}
        title={archived ? "No archived recipes match these filters" : "No recipes match these filters"}
        description="Try changing or clearing your filters."
        action={
          onClearFilters ? (
            <Button variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href={unfilteredHref}>Clear filters</Link>
            </Button>
          )
        }
      />
    );
  }

  if (archived) {
    return (
      <EmptyState
        grid
        size="page"
        icon={Archive}
        title="No archived recipes"
        description="Recipes you archive will appear here."
      />
    );
  }

  return (
    <EmptyState
      grid
      size="page"
      icon={ChefHat}
      title="No recipes yet"
      description="Create a recipe to start your collection."
      action={
        <Button asChild>
          <Link href={ROUTES.recipeCreate}>Create recipe</Link>
        </Button>
      }
    />
  );
}

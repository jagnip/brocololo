import { Plus } from "lucide-react";
import { Suspense } from "react";
import RecipeGridContainer from "@/components/recipes/grid-container";
import { RecipesListFiltersPersistence } from "@/components/recipes/recipes-list-filters-persistence";
import { RecipeTabsContainer } from "@/components/recipes/tabs-container";
import { RecipesPageSkeleton } from "@/components/recipes/recipes-page-skeleton";
import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";
import { RecipeViewSwitcher } from "@/components/recipes/tabs";

type RecipesPageSearchParams = {
  occasion?: string;
  q?: string;
  protein?: string;
  type?: string;
  time?: string;
  view?: string;
};

type RecipesPageProps = {
  searchParams: Promise<RecipesPageSearchParams>;
};

export default async function Page({ searchParams }: RecipesPageProps) {
  const { occasion, q: search, protein, type, time, view } = await searchParams;
  const archived = view === "archived";

  return (
    <>
      <Suspense fallback={null}>
        <RecipesListFiltersPersistence />
      </Suspense>
      <TopbarConfigController
        config={{
          breadcrumbs: [{ label: "My recipes" }],
          subNav: <RecipeViewSwitcher />,
          actions: [
            {
              id: "create-recipe",
              label: "Create recipe",
              href: ROUTES.recipeCreate,
              variant: "outline",
              size: "default",
              icon: <Plus />,
            },
          ],
        }}
      />
      <Suspense fallback={<RecipesPageSkeleton />}>
        {/* Keep tab and grid composition unchanged while moving to route group. */}
        <div className="group">
          <RecipeTabsContainer />
          <RecipeGridContainer
            occasion={occasion}
            search={search}
            protein={protein}
            type={type}
            time={time}
            archived={archived}
          />
        </div>
      </Suspense>
    </>
  );
}

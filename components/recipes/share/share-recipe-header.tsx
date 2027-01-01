import Link from "next/link";
import { CookingPot } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Separator } from "@/components/ui/separator";
import { APP_NAME, ROUTES } from "@/lib/constants";

type ShareRecipeHeaderProps = {
  recipeName: string;
};

/** Logo lockup from the landing page, then the recipe name: the share page is a way into the app. */
export function ShareRecipeHeader({ recipeName }: ShareRecipeHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-comfort border-b border-border bg-background px-4">
      <Link href={ROUTES.home} className="flex shrink-0 items-center gap-2 type-h2 text-foreground">
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-rose-sm">
          <CookingPot className="size-4" />
        </span>
        {/* Phones show the tile alone, which leaves room for long recipe names. */}
        <span className="max-sm:sr-only">{APP_NAME}</span>
      </Link>
      <Separator orientation="vertical" className="h-5" />
      <div className="min-w-0">
        <Breadcrumbs items={[{ label: recipeName }]} />
      </div>
    </header>
  );
}

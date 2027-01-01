import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Separator } from "@/components/ui/separator";
import { TurniplyMark } from "@/components/turniply-mark";
import { APP_NAME, ROUTES } from "@/lib/constants";

type ShareRecipeHeaderProps = {
  recipeName: string;
};

/** Logo lockup from the sidebar, then the recipe name: the share page is a way into the app. */
export function ShareRecipeHeader({ recipeName }: ShareRecipeHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-comfort border-b border-border bg-background px-4">
      <Link href={ROUTES.home} className="flex shrink-0 items-center gap-2 type-h2 text-foreground">
        <TurniplyMark className="h-8" />
        {/* Phones show the mark alone, which leaves room for long recipe names. */}
        <span className="max-sm:sr-only">{APP_NAME}</span>
      </Link>
      <Separator orientation="vertical" className="h-5" />
      <div className="min-w-0">
        <Breadcrumbs items={[{ label: recipeName }]} />
      </div>
    </header>
  );
}

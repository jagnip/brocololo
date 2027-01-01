import Link from "next/link";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IngredientIcon } from "@/components/ingredient-icon";
import { ROUTES } from "@/lib/constants";
import { getShoppingItems } from "@/lib/db/shopping-items";

type ShoppingItems = Awaited<ReturnType<typeof getShoppingItems>>;

export function ShoppingItemsList({ items }: { items: ShoppingItems }) {
  return (
    <ul className="flex flex-col gap-item group-has-[[data-pending='true']]:animate-pulse">
      {items.map((item) => {
        const metadata = [item.descriptor, item.brand].filter(Boolean).join(", ");
        const amount = item.defaultAmount == null ? null : `${item.defaultAmount}${item.defaultUnit ? ` ${item.defaultUnit.name}` : ""}`;
        return (
          <li key={item.id} className="group/row flex min-h-14 items-start justify-between gap-item rounded-md border border-border bg-card p-nest transition-colors hover:bg-muted/40 focus-within:bg-muted/40 md:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-item md:items-center">
              <IngredientIcon icon={item.icon} name={item.name} size={28} />
              <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 sm:gap-item">
                <p className="min-w-0 truncate type-title">
                  {item.name}
                  {metadata ? <span className="text-muted-foreground"> ({metadata})</span> : null}
                </p>
                <Badge variant="secondary">{item.category.name}</Badge>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-item">
              {amount ? <Badge variant="outline">{amount}</Badge> : null}
              <Button
                asChild
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={`Edit ${item.name}`}
                title="Edit shopping item"
                className="opacity-0 pointer-events-none transition-opacity duration-150 max-md:opacity-100 max-md:pointer-events-auto group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-focus-within/row:opacity-100 group-focus-within/row:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto"
              >
                <Link href={ROUTES.shoppingItemEdit(item.id)}><Pencil className="h-4 w-4" /></Link>
              </Button>
            </div>
          </li>
        );
      })}
      {items.length === 0 ? <li className="rounded-md border border-border bg-card p-nest type-body text-muted-foreground">No shopping items match. Try other filters, or clear them.</li> : null}
    </ul>
  );
}

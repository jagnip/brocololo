"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function CatalogTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const value = searchParams.get("view") === "shopping-items" ? "shopping-items" : "ingredients";

  function changeView(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    // Categories belong to the active item type; do not carry them into another tab.
    params.delete("category");
    params.delete("page");
    if (next === "shopping-items") {
      params.set("view", "shopping-items");
    } else {
      params.delete("view");
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <Tabs value={value} onValueChange={changeView} className="shrink-0">
      <TabsList aria-label="Catalog type">
        <TabsTrigger value="ingredients">Ingredients</TabsTrigger>
        <TabsTrigger value="shopping-items">Shopping items</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ViewTabs } from "@/components/view-tabs";

export function CatalogTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const value = searchParams.get("view") === "shopping-items" ? "shopping-items" : "ingredients";

  function changeView(next: "ingredients" | "shopping-items") {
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
    <ViewTabs
      aria-label="Catalog type"
      value={value}
      onValueChange={changeView}
      options={[
        { value: "ingredients", label: "Ingredients" },
        { value: "shopping-items", label: "Shopping items" },
      ]}
    />
  );
}

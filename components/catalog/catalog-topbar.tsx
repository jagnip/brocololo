"use client";

import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";

export function CatalogTopbar({ breadcrumbs = [{ label: "Catalog" }] }: { breadcrumbs?: Array<{ label: string; href?: string }> }) {
  // Catalog lives under the mobile More tab, so its root steps back there.
  const back = breadcrumbs.length === 1 ? { label: "More", href: ROUTES.more } : undefined;
  return <TopbarConfigController config={{ breadcrumbs, back, actions: [{ id: "create-item", label: "Create item", href: ROUTES.catalogCreate, variant: "outline", size: "default" }] }} />;
}

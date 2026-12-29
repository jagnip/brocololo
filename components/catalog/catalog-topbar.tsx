"use client";

import { CatalogCreateMenu } from "@/components/catalog/catalog-create-menu";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";

export function CatalogTopbar({ breadcrumbs = [{ label: "Catalog" }] }: { breadcrumbs?: Array<{ label: string; href?: string }> }) {
  // Catalog lives under the mobile More tab, so its root steps back there.
  const back = breadcrumbs.length === 1 ? { label: "More", href: ROUTES.more } : undefined;
  return <TopbarConfigController config={{ breadcrumbs, back, subNav: <CatalogTabs />, rightContent: <CatalogCreateMenu />, actions: [] }} />;
}

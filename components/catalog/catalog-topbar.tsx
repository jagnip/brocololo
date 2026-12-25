"use client";

import { CatalogCreateMenu } from "@/components/catalog/catalog-create-menu";
import { CatalogTabs } from "@/components/catalog/catalog-tabs";
import { TopbarConfigController } from "@/components/topbar-config";

export function CatalogTopbar({ breadcrumbs = [{ label: "Catalog" }] }: { breadcrumbs?: Array<{ label: string; href?: string }> }) {
  return <TopbarConfigController config={{ breadcrumbs, leftContent: <CatalogTabs />, rightContent: <CatalogCreateMenu />, actions: [] }} />;
}

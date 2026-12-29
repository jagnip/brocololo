import { StoragePageContainer } from "@/components/storage/storage-page-container";
import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";

export default function StoragePage() {
  return (
    <div className="page-container">
      <TopbarConfigController config={{ breadcrumbs: [{ label: "Meal plan", href: ROUTES.planCurrent }, { label: "Rolling meals" }], actions: [] }} />
      <StoragePageContainer />
    </div>
  );
}

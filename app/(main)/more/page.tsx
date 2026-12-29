import { MoreMenu } from "@/components/more-menu";
import { TopbarConfigController } from "@/components/topbar-config";

export default function MorePage() {
  return (
    <div className="page-container">
      <TopbarConfigController config={{ breadcrumbs: [{ label: "More" }], actions: [] }} />
      <MoreMenu />
    </div>
  );
}

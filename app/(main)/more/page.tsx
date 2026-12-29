import { MoreMenu } from "@/components/more-menu";
import { MobileSectionLinks } from "@/components/mobile-section-links";
import { TopbarConfigController } from "@/components/topbar-config";
import { Apple, Settings } from "lucide-react";
import { ROUTES } from "@/lib/constants";

export default function MorePage() {
  return (
    <>
      <TopbarConfigController config={{ breadcrumbs: [{ label: "More" }], actions: [] }} />
      <MobileSectionLinks links={[
        { href: ROUTES.catalog, label: "Catalog", icon: <Apple /> },
        { href: ROUTES.settings, label: "Settings", icon: <Settings /> },
      ]} />
      <div className="page-container"><MoreMenu /></div>
    </>
  );
}

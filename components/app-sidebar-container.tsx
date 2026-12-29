import { Suspense, type CSSProperties } from "react";
import {
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppSidebarSkeleton } from "@/components/app-sidebar-skeleton";
import { AppTabBar } from "@/components/app-tab-bar";
import { AppTopbar } from "@/components/app-topbar";
import { MobilePrimaryActionBar } from "@/components/mobile-primary-action-bar";
import { TopbarProvider } from "@/components/context/topbar-context";

/** Room for the grouped nav labels and their sub-items without truncation. */
const APP_SIDEBAR_WIDTH = "13rem";

export function AppSidebarContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // h-svh: lock the shell to the viewport so only the content pane scrolls.
    <SidebarProvider
      className="h-svh overflow-hidden"
      style={
        {
          "--sidebar-width": APP_SIDEBAR_WIDTH,
        } as CSSProperties
      }
    >
      <TopbarProvider>
        <Suspense fallback={<AppSidebarSkeleton />}>
          <AppSidebar />
        </Suspense>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden bg-background">
          <AppTopbar />
          {/* Scrollport below the topbar — page scrollbar starts under sticky chrome. */}
          <div
            data-app-scroll
            className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background [scrollbar-gutter:stable]"
          >
            {children}
          </div>
          {/* Mobile: the page's primary action (e.g. Save plan) docks above the tab bar. */}
          <MobilePrimaryActionBar />
          {/* Mobile bottom navigation; the sidebar takes over from md up. */}
          <Suspense fallback={null}>
            <AppTabBar />
          </Suspense>
        </SidebarInset>
      </TopbarProvider>
    </SidebarProvider>
  );
}

"use client";

// PROTOTYPE — baseline: today's Groceries page, unchanged structure.
import { LayoutList, Plus, Share, Trash2 } from "lucide-react";
import { TopbarConfigController } from "@/components/topbar-config";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { MockGroceryDialogs, MockGroceryList, layoutLabel, useMockGroceries } from "../../_shared/mock-groceries";
import { SectionLinks, baseTopbar } from "./shared";

export function V1Current() {
  const g = useMockGroceries();
  const [showCompleted, setShowCompleted] = useState(false);

  return (
    <>
      <TopbarConfigController
        config={baseTopbar({
          overflowMenu: {
            ariaLabel: "Groceries actions",
            items: [
              { id: "share", label: "Share", icon: <Share />, onSelect: () => g.setShareOpen(true) },
              { id: "edit-layout", label: "Edit supermarket layout", icon: <LayoutList />, onSelect: () => g.setLayoutDialog("edit") },
              { id: "create-layout", label: "Create supermarket layout", icon: <Plus />, onSelect: () => g.setLayoutDialog("create") },
              { id: "delete", label: "Delete groceries list", icon: <Trash2 />, destructive: true, onSelect: () => g.setDeleteOpen(true) },
            ],
          },
        })}
      />
      <SectionLinks />
      <div className="page-container space-y-8 py-8">
        <div className="space-y-6">
          <header className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Label htmlFor="proto-layout">Layout</Label>
              <Select value={g.activeLayout.id} onValueChange={g.switchLayout} allowInlineClear={false}>
                <SelectTrigger id="proto-layout" className="w-full min-w-0 sm:w-44" aria-label="Supermarket layout">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {g.layouts.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {layoutLabel(l)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="type-body text-foreground">Completed</span>
              <Tabs value={showCompleted ? "show" : "hide"} onValueChange={(v) => setShowCompleted(v === "show")} className="w-fit shrink-0">
                <TabsList className="h-10 gap-[2px] shadow-xs">
                  <TabsTrigger value="show">Show</TabsTrigger>
                  <TabsTrigger value="hide">Hide</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </header>
          <MockGroceryList g={g} mode={showCompleted ? "all" : "to-buy"} />
        </div>
      </div>
      <MockGroceryDialogs g={g} />
    </>
  );
}

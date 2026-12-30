import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { TopbarConfig } from "@/components/context/topbar-context";
import { CatalogTopbar } from "./catalog-topbar";

vi.mock("@/components/topbar-config", () => ({
  TopbarConfigController: ({ config }: { config: TopbarConfig }) => (
    <>{config.actions.map((action) => <a key={action.id} href={action.href}>{action.label}</a>)}{config.rightContent}</>
  ),
}));

it("offers one direct create action without catalog tabs or a menu", () => {
  render(<CatalogTopbar />);
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "Create item" }).getAttribute("href")).toBe("/catalog/create");
  expect(screen.queryByRole("tablist")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

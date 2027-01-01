import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TopbarOverflowMenu } from "./topbar-overflow-menu";

const mobile = vi.hoisted(() => ({ value: true }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mobile.value }));

function renderMenu(onSelect: () => void) {
  render(
    <TopbarOverflowMenu
      title="Pasta"
      config={{
        ariaLabel: "Recipe actions",
        items: [{ id: "share", label: "Share recipe", icon: null, onSelect }],
      }}
    />,
  );
}

describe("TopbarOverflowMenu", () => {
  beforeEach(() => {
    // Vaul reads the sheet's computed `transform`, which jsdom leaves undefined.
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      const style = real(element, pseudo);
      return new Proxy(style, {
        get(target, key) {
          if (key === "transform") return "none";
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("runs the chosen action from the phone sheet once it closes", async () => {
    mobile.value = true;
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderMenu(onSelect);

    await user.click(screen.getByRole("button", { name: "Recipe actions" }));
    await user.click(await screen.findByRole("button", { name: "Share recipe" }));

    await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1), { timeout: 2000 });
  });

  it("runs the chosen action from the desktop menu", async () => {
    mobile.value = false;
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderMenu(onSelect);

    await user.click(screen.getByRole("button", { name: "Recipe actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Share recipe" }));

    await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1));
  });
});

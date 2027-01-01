import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StampTrail } from "./stamp-trail";

const ICONS = Array.from({ length: 40 }, (_, i) => `icon-${i}`);

function press(pointerType: "mouse" | "touch", x = 200, y = 300) {
  // jsdom has no PointerEvent; the component only reads clientX/clientY/pointerType/target.
  const event = new MouseEvent("pointerdown", { clientX: x, clientY: y, bubbles: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  act(() => {
    document.body.dispatchEvent(event);
  });
}

function stamps(container: HTMLElement) {
  return container.querySelectorAll("img").length;
}

describe("StampTrail", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    // Keep the animation loop from running: only what the press spawns matters here.
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("throws a burst of icons on a mouse click", () => {
    const { container } = render(<StampTrail icons={ICONS} />);
    const layer = container.firstElementChild as HTMLElement;
    press("mouse");
    expect(stamps(layer)).toBe(14);
  });

  it("plants a single stamp, with no burst, on a touch", () => {
    const { container } = render(<StampTrail icons={ICONS} />);
    const layer = container.firstElementChild as HTMLElement;
    press("touch");
    expect(stamps(layer)).toBe(1);
  });
});

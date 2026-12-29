import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TopbarProvider, useTopbar } from "./topbar-context";

const api = {} as ReturnType<typeof useTopbar>;

function Probe() {
  Object.assign(api, useTopbar());
  return <div data-testid="state">{api.config ? "config" : "empty"}</div>;
}

describe("TopbarProvider", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("drops the previous route's config right after its page unmounts", () => {
    render(
      <TopbarProvider>
        <Probe />
      </TopbarProvider>,
    );
    act(() => api.setConfig({ actions: [] }));
    expect(screen.getByTestId("state")).toHaveTextContent("config");

    act(() => api.clearConfig());
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByTestId("state")).toHaveTextContent("empty");
  });

  it("keeps the config when the page re-registers in the same commit", () => {
    render(
      <TopbarProvider>
        <Probe />
      </TopbarProvider>,
    );
    act(() => api.setConfig({ actions: [] }));
    act(() => {
      api.clearConfig();
      api.setConfig({ actions: [] });
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByTestId("state")).toHaveTextContent("config");
  });
});

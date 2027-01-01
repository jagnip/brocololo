import { configure, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecipeShareDialog } from "./recipe-share-dialog";

// The dialog waits on server-action transitions; the default 1s is tight when the whole suite runs in parallel.
configure({ asyncUtilTimeout: 4000 });

const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toasts }));

vi.mock("@/actions/recipe-share-actions", () => ({
  getActiveRecipeShareAction: vi.fn(),
  createRecipeShareAction: vi.fn(),
  revokeRecipeShareAction: vi.fn(),
}));

import {
  createRecipeShareAction,
  getActiveRecipeShareAction,
  revokeRecipeShareAction,
} from "@/actions/recipe-share-actions";

const URL_A = "https://app.example.com/share/recipes/tok";

function renderDialog(onOpenChange = vi.fn()) {
  render(<RecipeShareDialog open onOpenChange={onOpenChange} recipeId="recipe-1" />);
  return onOpenChange;
}

describe("RecipeShareDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "none" });
  });

  it("explains what people will see before a link exists", async () => {
    renderDialog();

    expect(screen.getByRole("heading", { name: "Share recipe" })).toBeInTheDocument();
    expect(
      screen.getByText(/Your household, preferences and logs stay private/),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Create link" })).toBeEnabled());
    expect(screen.queryByRole("button", { name: "Stop sharing" })).not.toBeInTheDocument();
  });

  it("creates a link and shows it with preview, copy and stop sharing", async () => {
    const user = userEvent.setup();
    vi.mocked(createRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    renderDialog();

    await waitFor(() => expect(screen.getByRole("button", { name: "Create link" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Create link" }));

    expect(await screen.findByDisplayValue(URL_A)).toHaveAttribute("readonly");
    expect(createRecipeShareAction).toHaveBeenCalledWith("recipe-1");
    expect(screen.getByRole("button", { name: "Copy link" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stop sharing" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /create new link/i })).not.toBeInTheDocument();

    const preview = screen.getByRole("link", { name: "Preview" });
    expect(preview).toHaveAttribute("href", URL_A);
    expect(preview).toHaveAttribute("target", "_blank");
  });

  it("shows the existing link when the dialog opens", async () => {
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    renderDialog();

    expect(await screen.findByDisplayValue(URL_A)).toBeInTheDocument();
    expect(getActiveRecipeShareAction).toHaveBeenCalledWith("recipe-1");
    expect(screen.queryByRole("button", { name: "Create link" })).not.toBeInTheDocument();
  });

  it("copies the link, closes the dialog and confirms", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    const onOpenChange = renderDialog();

    await screen.findByDisplayValue(URL_A);
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(URL_A));
    expect(toasts.success).toHaveBeenCalledWith("Link copied");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("stops sharing without asking for confirmation", async () => {
    const user = userEvent.setup();
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    vi.mocked(revokeRecipeShareAction).mockResolvedValue({ type: "success" });
    renderDialog();

    await screen.findByDisplayValue(URL_A);
    await user.click(screen.getByRole("button", { name: "Stop sharing" }));

    await waitFor(() => expect(screen.queryByDisplayValue(URL_A)).not.toBeInTheDocument());
    expect(revokeRecipeShareAction).toHaveBeenCalledWith("recipe-1");
    expect(toasts.success).toHaveBeenCalledWith("Sharing stopped");
    expect(screen.getByRole("button", { name: "Create link" })).toBeInTheDocument();
  });

  it("shows the action's message when creating fails", async () => {
    const user = userEvent.setup();
    vi.mocked(createRecipeShareAction).mockResolvedValue({
      type: "error",
      message: "Couldn't create link. Try again.",
    });
    renderDialog();

    await waitFor(() => expect(screen.getByRole("button", { name: "Create link" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Create link" }));

    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Couldn't create link. Try again."));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("keeps the link when stopping fails", async () => {
    const user = userEvent.setup();
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    vi.mocked(revokeRecipeShareAction).mockResolvedValue({
      type: "error",
      message: "Couldn't stop sharing. Try again.",
    });
    renderDialog();

    await screen.findByDisplayValue(URL_A);
    await user.click(screen.getByRole("button", { name: "Stop sharing" }));

    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Couldn't stop sharing. Try again."));
    expect(screen.getByDisplayValue(URL_A)).toBeInTheDocument();
  });

  it("copies on pages without the clipboard API, like http over a local network on a phone", async () => {
    const user = userEvent.setup();
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    const onOpenChange = renderDialog();

    await screen.findByDisplayValue(URL_A);
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(toasts.success).toHaveBeenCalledWith("Link copied"));
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    if (original) Object.defineProperty(navigator, "clipboard", original);
  });

  it("reports a failed clipboard write without closing", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    vi.mocked(getActiveRecipeShareAction).mockResolvedValue({ type: "success", url: URL_A });
    const onOpenChange = renderDialog();

    await screen.findByDisplayValue(URL_A);
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith("Couldn't copy link. Try again."));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});

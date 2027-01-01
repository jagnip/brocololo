import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function HeaderDialog({
  showCloseButton,
  onOpenChange = () => {},
}: {
  showCloseButton?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={showCloseButton}>
        <DialogHeader>
          <DialogTitle>Share recipe</DialogTitle>
          <DialogDescription>Anyone with this link can view the recipe.</DialogDescription>
        </DialogHeader>
        <label>
          Name
          <input />
        </label>
        <DialogFooter>
          <button type="button">Create link</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog close button", () => {
  it("sits in the header row next to the title", () => {
    render(<HeaderDialog />);

    const header = screen.getByRole("dialog").querySelector('[data-slot="dialog-header"]');
    expect(header).not.toBeNull();
    expect(within(header as HTMLElement).getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(within(header as HTMLElement).getByText("Share recipe")).toBeInTheDocument();
  });

  it("closes the dialog when pressed", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<HeaderDialog onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("is absent when showCloseButton is false", () => {
    render(<HeaderDialog showCloseButton={false} />);

    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    // The header still shows its title and description.
    expect(screen.getByText("Anyone with this link can view the recipe.")).toBeInTheDocument();
  });

  it("keeps exactly one close button in a dialog that has no header", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Edit batch</DialogTitle>
          <DialogDescription>Batch details</DialogDescription>
        </DialogContent>
      </Dialog>,
    );

    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(1);
  });

  it("does not take focus when the dialog opens", async () => {
    render(<HeaderDialog />);

    // Focus lands on the first field, not on the close button that now comes first.
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveFocus());
    expect(screen.getByRole("button", { name: "Close" })).not.toHaveFocus();
  });

  it("focuses the first action when the dialog has no fields", async () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete recipe?</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <button type="button">Cancel</button>
            <button type="button">Delete recipe</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );

    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());
  });
});

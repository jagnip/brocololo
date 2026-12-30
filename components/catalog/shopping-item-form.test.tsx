import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createShoppingItemAction,
  updateShoppingItemAction,
} from "@/actions/shopping-item-actions";
import { TopbarProvider, useTopbar } from "@/components/context/topbar-context";
import { toast } from "sonner";
import { ShoppingItemForm } from "./shopping-item-form";
import { ROUTES } from "@/lib/constants";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = ResizeObserverMock;
}
if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {};
}
if (!HTMLElement.prototype.scrollTo) {
  HTMLElement.prototype.scrollTo = () => {};
}
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {};
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {};
}

const { push, refresh } = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, refresh }),
}));

vi.mock("@/actions/shopping-item-actions", () => ({
  createShoppingItemAction: vi.fn(),
  updateShoppingItemAction: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

const dependencies = {
  categories: [{ id: "category-1", name: "Household" }],
  units: [{ id: "unit-1", name: "pack" }],
  iconOptions: ["soap.svg"],
};

const item = {
  id: "item-1",
  userId: null,
  name: "Soap",
  brand: null,
  descriptor: null,
  icon: "soap.svg",
  supermarketUrl: null,
  categoryId: "category-1",
  defaultAmount: 1,
  defaultUnitId: "unit-1",
  additionalInfo: null,
  substitutionNote: null,
};

function TopbarProbe() {
  const { config } = useTopbar();
  return <output data-testid="topbar">{JSON.stringify(config)}</output>;
}

function renderForm(props: { isAdmin?: boolean; item?: typeof item } = {}) {
  return render(
    <TopbarProvider>
      <ShoppingItemForm {...dependencies} {...props} />
      <TopbarProbe />
    </TopbarProvider>,
  );
}

describe("ShoppingItemForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Successful actions redirect server-side and resolve without a result.
    vi.mocked(createShoppingItemAction).mockResolvedValue(undefined as never);
    vi.mocked(updateShoppingItemAction).mockResolvedValue(undefined as never);
  });

  it("configures Catalog breadcrumbs and exposes the shared pickers", () => {
    renderForm();

    expect(JSON.parse(screen.getByTestId("topbar").textContent ?? "")).toEqual({
      breadcrumbs: [
        { label: "Catalog", href: ROUTES.catalogShoppingItems },
        { label: "Create shopping item" },
      ],
      actions: [],
    });
    expect(
      within(screen.getByRole("group", { name: "Category" })).getByRole(
        "combobox",
      ),
    ).toBeEnabled();
    expect(
      within(screen.getByRole("group", { name: "Icon (optional)" })).getByRole(
        "combobox",
      ),
    ).toBeEnabled();
    expect(
      screen.queryByLabelText("Icon filename (optional)"),
    ).not.toBeInTheDocument();
  });

  it("does not show a save error while a successful save redirects", async () => {
    // Mirrors Next's client behavior: redirecting actions reject with NEXT_REDIRECT.
    const redirectError = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: `NEXT_REDIRECT;push;${ROUTES.catalogShoppingItems};307;`,
    });
    vi.mocked(createShoppingItemAction).mockRejectedValueOnce(redirectError);
    // The form rethrows it for Next's router; capture it instead of failing the run.
    const rethrown: unknown[] = [];
    const onRejection = (reason: unknown) => rethrown.push(reason);
    process.on("unhandledRejection", onRejection);
    const { container } = renderForm();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Name"), "Soap");
    await user.click(
      within(screen.getByRole("group", { name: "Category" })).getByRole(
        "combobox",
      ),
    );
    await user.click(screen.getByRole("option", { name: "Household" }));
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => expect(rethrown).toEqual([redirectError]));
    process.off("unhandledRejection", onRejection);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("leaves the default unit empty for new items", () => {
    renderForm();

    expect(screen.getByLabelText("Default unit (optional)")).toHaveTextContent(
      "Select unit",
    );
  });

  it.each([
    { isAdmin: true, visibility: "public" },
    { isAdmin: false, visibility: "private" },
  ])(
    "creates with $visibility visibility for isAdmin=$isAdmin",
    async ({ isAdmin, visibility }) => {
      const { container } = renderForm({ isAdmin });
      const user = userEvent.setup();

      if (!isAdmin) {
        expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
      }
      await user.type(screen.getByLabelText("Name"), "Soap");
      await user.click(
        within(screen.getByRole("group", { name: "Category" })).getByRole(
          "combobox",
        ),
      );
      await user.click(screen.getByRole("option", { name: "Household" }));
      fireEvent.submit(container.querySelector("form")!);

      await waitFor(() => {
        expect(createShoppingItemAction).toHaveBeenCalledWith(
          expect.objectContaining({ visibility, supermarketUrl: null }),
        );
      });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(push).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it("lets admins choose private creation", async () => {
    const user = userEvent.setup();
    const { container } = renderForm({ isAdmin: true });

    expect(
      screen.getByRole("radio", { name: "Public" }),
    ).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Only me" }));
    await user.type(screen.getByLabelText("Name"), "Soap");
    await user.click(
      within(screen.getByRole("group", { name: "Category" })).getByRole(
        "combobox",
      ),
    );
    await user.click(screen.getByRole("option", { name: "Household" }));
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(createShoppingItemAction).toHaveBeenCalledWith(
        expect.objectContaining({ visibility: "private" }),
      );
    });
  });

  it("lets non-admins save personal grocery details on public items", async () => {
    const user = userEvent.setup();
    renderForm({ item });

    expect(screen.getByLabelText("Name")).toBeDisabled();
    expect(
      within(screen.getByRole("group", { name: "Category" })).getByRole(
        "combobox",
      ),
    ).toBeDisabled();
    expect(
      within(screen.getByRole("group", { name: "Icon (optional)" })).getByRole(
        "combobox",
      ),
    ).toBeDisabled();
    await user.type(screen.getByLabelText("Notes (optional)"), "Unscented");
    await user.type(screen.getByLabelText("Substitutions (optional)"), "Bar soap");
    expect(screen.getByTestId("topbar")).toHaveTextContent("Edit Soap");
    await user.click(screen.getByRole("button", { name: "Update shopping item" }));
    await waitFor(() => expect(updateShoppingItemAction).toHaveBeenCalledWith(
      expect.objectContaining({ shoppingItemId: item.id, name: "Soap", additionalInfo: "Unscented", substitutionNote: "Bar soap" }),
    ));
  });

  it("validates fields inline without saving or navigating", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText("Supermarket URL (optional)"),
      "invalid",
    );
    await user.type(screen.getByLabelText("Default amount (optional)"), "-1");
    await user.click(
      screen.getByRole("button", { name: "Create shopping item" }),
    );

    expect(await screen.findByText("Enter an item name")).toBeVisible();
    expect(screen.getByLabelText("Name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
      "Enter an item name",
    );
    expect(screen.getByText("Choose a category")).toBeVisible();
    expect(
      screen.getByText("Enter a valid URL (include https://)"),
    ).toBeVisible();
    expect(screen.getByText("Enter an amount of 0 or more")).toBeVisible();
    expect(createShoppingItemAction).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("retains all creation values after a returned error and retries the same payload", async () => {
    vi.mocked(createShoppingItemAction).mockResolvedValueOnce({
      type: "error",
      message: "Choose a shopping-item category",
    });
    const user = userEvent.setup();
    renderForm({ isAdmin: true });

    const fields = [
      ["Name", "Hand soap"],
      ["Description (optional)", "Liquid"],
      ["Brand (optional)", "Acme"],
      ["Supermarket URL (optional)", "https://example.com/soap"],
      ["Notes (optional)", "Unscented"],
      ["Substitutions (optional)", "Bar soap"],
    ];
    for (const [label, value] of fields) {
      await user.type(screen.getByLabelText(label), value);
    }
    await user.type(screen.getByLabelText("Default amount (optional)"), "2.5");
    await user.click(
      within(screen.getByRole("group", { name: "Category" })).getByRole(
        "combobox",
      ),
    );
    await user.click(screen.getByRole("option", { name: "Household" }));
    await user.click(
      within(screen.getByRole("group", { name: "Icon (optional)" })).getByRole(
        "combobox",
      ),
    );
    await user.click(screen.getByRole("option", { name: /soap/ }));
    await user.click(screen.getByLabelText("Default unit (optional)"));
    await user.click(screen.getByRole("option", { name: "pack" }));
    await user.click(screen.getByRole("radio", { name: "Only me" }));
    await user.click(
      screen.getByRole("button", { name: "Create shopping item" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Choose a shopping-item category",
    );
    for (const [label, value] of fields) {
      expect(screen.getByLabelText(label)).toHaveValue(value);
    }
    expect(screen.getByLabelText("Default amount (optional)")).toHaveValue(2.5);
    expect(
      within(screen.getByRole("group", { name: "Category" })).getByRole(
        "combobox",
      ),
    ).toHaveTextContent("Household");
    expect(
      within(screen.getByRole("group", { name: "Icon (optional)" })).getByRole(
        "combobox",
      ),
    ).toHaveTextContent("soap");
    expect(screen.getByLabelText("Default unit (optional)")).toHaveTextContent(
      "pack",
    );
    expect(
      screen.getByRole("radio", { name: "Only me" }),
    ).toBeChecked();
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    const payload = {
      name: "Hand soap",
      descriptor: "Liquid",
      brand: "Acme",
      supermarketUrl: "https://example.com/soap",
      additionalInfo: "Unscented",
      substitutionNote: "Bar soap",
      defaultAmount: 2.5,
      categoryId: "category-1",
      icon: "soap.svg",
      defaultUnitId: "unit-1",
      visibility: "private",
    };
    expect(createShoppingItemAction).toHaveBeenNthCalledWith(1, payload);

    await user.click(
      screen.getByRole("button", { name: "Create shopping item" }),
    );
    await waitFor(() =>
      expect(createShoppingItemAction).toHaveBeenCalledTimes(2),
    );
    expect(createShoppingItemAction).toHaveBeenNthCalledWith(2, payload);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("lets admins edit public items and retains edits after a rejected save", async () => {
    vi.mocked(updateShoppingItemAction).mockRejectedValueOnce(
      new Error("Offline"),
    );
    const user = userEvent.setup();
    renderForm({ item, isAdmin: true });

    expect(screen.getByLabelText("Name")).toBeEnabled();
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Edited soap");
    await user.click(
      screen.getByRole("button", { name: "Update shopping item" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save shopping item. Try again.",
    );
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Update shopping item" }),
      ).toBeEnabled();
    });
    expect(screen.getByLabelText("Name")).toHaveValue("Edited soap");
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Update shopping item" }),
    );
    await waitFor(() =>
      expect(updateShoppingItemAction).toHaveBeenCalledTimes(2),
    );
    expect(push).not.toHaveBeenCalled();
    expect(updateShoppingItemAction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        shoppingItemId: item.id,
        name: "Edited soap",
        icon: "soap.svg",
      }),
    );
  });
});

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getMobilePrimaryAction, useTopbar } from "@/components/context/topbar-context";

/**
 * Mobile only: the page's primary text action (Save plan, Save groceries, Create recipe…) as a
 * full-width button above the tab bar, where the thumb reaches it. Secondary actions such as
 * Cancel or Clear plan stay in the header. It sits in the shell's flow, so it never covers content.
 */
export function MobilePrimaryActionBar() {
  const { config } = useTopbar();
  const action = getMobilePrimaryAction(config?.actions);
  if (!action) return null;

  const props = {
    className: "w-full",
    "aria-label": action.ariaLabel,
    "aria-busy": action.ariaBusy,
    disabled: action.disabled,
  } as const;

  return (
    <div data-testid="mobile-primary-action-bar" className="shrink-0 border-t border-border bg-background px-gutter py-item md:hidden">
      {action.href ? (
        <Button asChild {...props}>
          <Link href={action.href}>{action.label}</Link>
        </Button>
      ) : (
        <Button type="button" {...props} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

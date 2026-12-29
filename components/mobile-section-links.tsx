"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

/** `icon` is an element (not a component) so server components can pass it across the client boundary. */
export type MobileSectionLink = { href: string; label: string; icon: ReactNode };

/**
 * Mobile-only shortcuts to a tab's secondary screens (e.g. All plans, Rolling meals), shown on the
 * tab root where desktop users have sidebar sub-items. Hidden on edit routes.
 */
export function MobileSectionLinks({ links }: { links: MobileSectionLink[] }) {
  const pathname = usePathname();
  if (pathname.endsWith("/edit")) return null;

  return (
    <nav aria-label="More in this section" className="page-container pb-0 md:hidden">
      <ul className="grid grid-cols-2 gap-tight">
        {links.map(({ href, label, icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-12 items-center gap-item rounded-md border border-border bg-card p-nest outline-none transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-muted/40"
            >
              <span aria-hidden className="flex shrink-0 text-muted-foreground [&_svg]:size-5">
                {icon}
              </span>
              <span className="min-w-0 flex-1 truncate type-title text-foreground">{label}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { Apple, ChevronRight, LogOut, Settings, UserCircle } from "lucide-react";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ROW_CLASS =
  "flex min-h-14 w-full items-center gap-item rounded-md border border-border bg-card p-nest text-left outline-none transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-muted/40 [&_svg]:size-5 [&_svg]:shrink-0";

function RowContent({ icon, title, detail, chevron }: { icon: ReactNode; title: string; detail?: string; chevron?: boolean }) {
  return (
    <>
      <span className="text-muted-foreground">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate type-title text-foreground">{title}</span>
        {detail ? <span className="block truncate type-caption text-muted-foreground">{detail}</span> : null}
      </span>
      {chevron ? <ChevronRight className="text-muted-foreground" aria-hidden /> : null}
    </>
  );
}

/** Mobile More tab: setup destinations that don't earn a tab, plus account actions. */
export function MoreMenu() {
  const { user } = useUser();
  const clerk = useClerk();
  const email = user?.primaryEmailAddress?.emailAddress;

  return (
    <div className="flex flex-col gap-6">
      <ul className="hidden flex-col gap-item md:flex">
        <li>
          <Link href={ROUTES.catalog} className={ROW_CLASS}>
            <RowContent icon={<Apple />} title="Catalog" detail="Ingredients and shopping items" chevron />
          </Link>
        </li>
        <li>
          <Link href={ROUTES.settings} className={ROW_CLASS}>
            <RowContent icon={<Settings />} title="Settings" detail="Household, planner defaults, supermarket layout" chevron />
          </Link>
        </li>
      </ul>

      <section aria-labelledby="more-account-heading" className="flex flex-col gap-item">
        <h2 id="more-account-heading" className="type-label text-muted-foreground">
          Account
        </h2>
        <ul className="flex flex-col gap-item">
          <li>
            <button type="button" className={ROW_CLASS} onClick={() => clerk.openUserProfile()}>
              <RowContent icon={<UserCircle />} title="Manage account" detail={email} />
            </button>
          </li>
          <li>
            <button
              type="button"
              className={cn(ROW_CLASS, "[&_span]:text-destructive")}
              onClick={() => void clerk.signOut({ redirectUrl: ROUTES.signIn })}
            >
              <RowContent icon={<LogOut />} title="Sign out" />
            </button>
          </li>
        </ul>
      </section>
    </div>
  );
}

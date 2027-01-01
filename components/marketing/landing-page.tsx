import Link from "next/link";
import { TurniplyMark } from "@/components/turniply-mark";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { AccessRequestForm } from "./access-request-form";
import { StampTrail } from "./stamp-trail";

// Entrance via tw-animate-css, off for reduced motion.
const enter = "animate-in fade-in slide-in-from-bottom-2 duration-500 ease-out motion-reduce:animate-none";

/**
 * Launch-notification landing page. Vertical rhythm on the 4px scale:
 * logo mark ─24─ headline ─12─ chores ─20─ the turn ─40─ "It's free and almost ready." ─12─ form (+ reserved error line); Sign in is a footer.
 * Gaps are set against what the eye sees, including half-leading (chores use relaxed 26px lines):
 * ~27 logo, ~21 headline→chores, ~29 chores→turn, ~46 story→ask, ~15 ask→form.
 * The page owns touch (no panning, selection or callout) so finger drags draw stamps.
 */
export function LandingPage({ icons }: { icons: string[] }) {
  return (
    <main className="relative flex min-h-svh touch-none flex-col overflow-hidden bg-background px-4 select-none touch-callout-none">
      <StampTrail icons={icons} />
      <div data-landing-hero className="relative z-10 flex flex-1 flex-col items-center justify-center py-16 text-center">
        <Link
          href={ROUTES.home}
          aria-label={APP_NAME}
          className={`${enter} rounded-md focus-visible:outline-1 focus-visible:outline-primary focus-visible:ring-3 focus-visible:ring-primary/25`}
        >
          <TurniplyMark className="turniply-mark-lively h-20" />
        </Link>
        <h1 className={`${enter} mt-6 max-w-lg type-h1 text-balance`}>
          Also tired of cooking&apos;s mental load?
        </h1>
        <p className={`${enter} mt-3 max-w-lg type-body-relaxed text-pretty text-muted-foreground`}>
          What to eat, when to cook, to batch or not to batch. Then there&apos;s your
          family: different tastes, different portions and, for extra fun, different
          substitutes. And&nbsp;a&nbsp;grocery list your partner can&apos;t decipher without
          calling you a million times.
        </p>
        <p className={`${enter} mt-5 max-w-lg type-body text-pretty text-foreground`}>
          It&apos;s a part-time job. That&apos;s why I built Turniply. Now it does most of it for me.
        </p>
        <p className={`${enter} mt-10 type-body text-foreground`}>It&apos;s free and almost ready.</p>
        <div className={`${enter} mt-3 flex w-full justify-center`}>
          <AccessRequestForm />
        </div>
      </div>
      <footer data-landing-footer className={`${enter} relative z-10 flex justify-center pb-8`}>
        <p className="type-caption text-muted-foreground">
          Already have access?{" "}
          <Link
            href={ROUTES.signIn}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-1 focus-visible:outline-primary focus-visible:ring-3 focus-visible:ring-primary/25"
          >
            Sign in
          </Link>
        </p>
      </footer>
    </main>
  );
}

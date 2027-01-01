# Private landing page with access requests

## Problem Statement

Turniply is a private app for one household. The public home page still sells it like a product: a "Meal planning" hero, a features grid and two Sign up calls to action. Visitors who land there are invited to create an account for an app they can't use, and there's no way for a curious visitor to ask the owner for access.

## Solution

Replace the marketing page with a short, playful "private app" page. It says sorry, explains that the app is private, and offers one action: leave your email to request access. Submitting sends the owner an email with the visitor's address, so the owner can reply directly. Moving a mouse or dragging a finger across the page leaves a trail of ingredient icons that plop in, wobble and pop. Signed-in users still skip the page and land on Recipes, and the owner can still reach Sign in from a footer link.

The design was settled in a prototype: the Stamp trail, finger drawing on touch, and the copy and spacing below.

## User Stories

1. As a visitor, I want to see straight away that the app is private, so that I don't waste time trying to sign up.
2. As a visitor, I want the page to apologise in a friendly voice, so that being turned away doesn't feel cold.
3. As a visitor, I want a one-line explanation of what the app is, so that I know what I'm missing.
4. As a visitor, I want a single email field with a Request access button, so that asking for access takes one step.
5. As a visitor, I want an example placeholder in the field, so that I know what to type.
6. As a visitor, I want a clear message when my email address isn't valid, so that I can fix it before sending.
7. As a visitor, I want the error to disappear as soon as I start editing, so that I'm not nagged while correcting.
8. As a visitor, I want the button to show "Sending…" while the request is in flight, so that I know it's working and don't press twice.
9. As a visitor, I want a confirmation that my request was sent, so that I know I'll hear back.
10. As a visitor, I want a celebration burst of icons when my request goes through, so that the moment feels rewarding.
11. As a visitor, I want a plain error if sending fails, so that I can try again.
12. As a visitor, I want the page not to jump when an error or confirmation appears, so that the layout feels stable.
13. As a visitor on desktop, I want ingredient icons to stamp along my mouse path, so that the page is fun to play with.
14. As a visitor on desktop, I want a click on empty space to throw a burst of icons, so that there's a surprise to discover.
15. As a visitor on a phone, I want dragging my finger to stamp icons, so that I get the same fun without a mouse.
16. As a visitor on a phone, I want a touch on empty space to plant one stamp that my drag continues, so that the page feels like drawing, not fireworks.
17. As a visitor, I want a few stamps to pop up around the content when the page loads, without covering the text, so that I can see there's something to play with.
18. As a visitor, I want icons to be drawn from the whole ingredient icon set in random order, so that every visit looks different.
19. As a visitor who prefers reduced motion, I want the trail and entrance motion off, so that the page doesn't animate at me.
20. As a keyboard or screen-reader user, I want the email field labelled and the status announced, so that I can request access without seeing the page.
21. As a visitor on a slow connection, I want the icons to be preloaded a few at a time, so that stamps never appear blank.
22. As the owner, I want an email for every access request, so that I notice requests without checking a dashboard.
23. As the owner, I want the request email's Reply-To set to the visitor, so that I can answer with one click.
24. As the owner, I want bots that fill hidden fields to be ignored silently, so that my inbox isn't spammed.
25. As the owner, I want the recipient address and email credentials kept in environment variables, so that they're not in the repository.
26. As the owner, I want a missing email configuration to fail visibly in the logs, not crash the page, so that I can fix it without visitors seeing a broken page.
27. As the owner, I want a Sign in link at the bottom of the page, so that I can still get in.
28. As a signed-in user, I want to skip the landing page and go straight to Recipes, so that the home page never gets in my way.

## Implementation Decisions

- **Page composition.** The home route keeps its current signed-in redirect to Recipes and renders the new landing page for everyone else. The marketing layout is unchanged.
- **Copy.** The page pitches a free app and offers to email visitors once it's ready. UI copy never says "waiting list".
  - Headline: "Also tired of cooking's mental load?"
  - Chores (muted): "What to eat, when to cook, to batch or not to batch. Then there's your family: different tastes, different portions and, for extra fun, different substitutes. And a grocery list your partner can't decipher without calling you a million times."
  - Turn (foreground): "It's a part-time job. That's why I built Turniply. Now it does most of it for me."
  - Ask (foreground, directly above the form): "It's free and almost ready."
  - Button: "Notify me", then "Sending…" while pending. Success line: "Done. I'll email you once it's ready."
  - Errors: "That doesn't look like an email address." and "Couldn't save your email. Try again."
  - The owner's email: subject "Turniply: notify {email} at launch", body "{email} wants to hear when Turniply is ready. Reply to this email to get in touch."
- **Layout and rhythm.** The `TurniplyMark` logo alone (no wordmark, 80px tall, leaves wiggling as in the app, but idle every 6s instead of 12s), then 24px, headline, then 12px, chores, then 20px, the turn, then 40px, the ask, then 12px, the form, with Sign in as a footer.
- **Access request form.** A client component composing the react-aria TextField, the field primitive's `FieldGroup`, `Label` and the `Button` primitive. The label is visually hidden, the placeholder is an example address, and the button sits inside the field shell. It has these states: idle, sending, sent and error. The sent state replaces the form with a confirmation line of the same height. The error line is always reserved, so nothing shifts. A hidden honeypot input, named `website` and kept out of the tab order, travels with the submission.
- **Hero field size.** The prototype uses a 48px field shell (56px on coarse pointers) to match the reference. This is a per-caller size on `FieldGroup`, which DESIGN.md's Forms section doesn't yet allow. It's recorded as a decision to add to DESIGN.md, a hero Entry size, not as a silent override.
- **Stamp trail.** A client component that owns one fixed, pointer-transparent, `aria-hidden` layer behind the content and animates it with a single requestAnimationFrame loop and direct DOM writes, so React never re-renders per particle. Behaviour from the prototype:
  - On pointer move (mouse, or touch while dragging), a stamp spawns every 92px of travel. Each stamp is 56–76px, randomly rotated ±25°, and lives 2600ms: it plops in with overshoot and a settling wobble, then pops by scaling up and vanishing.
  - On a mouse press outside interactive elements, 14 icons are tossed radially with gravity (0.0022 px/ms²), spinning, and fade out after 2200ms or when they leave the screen. A touch press plants one stamp instead, and dragging continues the drawing; touch never throws a burst.
  - On load (after 700ms), about 7 stamps pop up one by one, 170ms apart and at least 120px from each other, in the free space around the hero and the footer, never over the text. The intro doesn't depend on the pointer, so a cursor already on the page doesn't cancel it. Chosen in a prototype over the original wave (it covered the copy), an orbit frame, a logo toss and a ghost cursor.
  - The page owns touch: the page surface disables panning, text selection and the long-press callout, so finger drags draw. This is safe because the page fits one viewport.
  - Success celebration: the form dispatches a window event, and the trail answers it with two staggered rings of stamps (10 at 150px, then 14 at 260px) around the form.
  - Reduced motion: no trail, no burst and no intro. A click places one static stamp.
  - At most 70 particles exist at once. The icon order is a shuffled queue, preloaded 24 ahead.
- **Icon list.** The server reads the ingredient icon directory at request time and passes the names to the landing page. The fallback icon is excluded. Production builds include that directory in the server's file tracing for the home route.
- **Access request module (the single test seam).** A server-side module exposing `submitAccessRequest(input, deps)`, where input is `{ email, website }`, deps is `{ send, to }`, and the result is `{ type: "success" } | { type: "error"; message }`.
  - It validates the email with zod (trimmed, lowercased, 254 characters at most, a valid email).
  - A filled honeypot returns success without sending.
  - Otherwise it calls `send` with a subject naming the requester, a plain-text body and Reply-To set to the requester.
  - A `send` failure maps to the "Couldn't save your email. Try again." message and is logged.
- **Email sending.** A thin Resend sender that calls the Resend HTTP API with `fetch`, without adding an SDK dependency. Configuration comes from environment variables:
  - `RESEND_API_KEY` (required).
  - `ACCESS_REQUEST_TO`, the owner's address (required).
  - `ACCESS_REQUEST_FROM` (optional, defaults to Resend's shared onboarding sender). Without a verified domain, Resend only delivers to the account owner's address, which is exactly this use.
- **Server action.** A public server action, `requestAccessAction`, that reads the configuration. If configuration is missing, it logs and returns the generic error. Otherwise it delegates to `submitAccessRequest`. It doesn't require a session, because the home route is public.
- **Removed.** The old features grid, the Sign up calls to action and the prototype route.

## Testing Decisions

- Good tests assert on external behaviour, inputs and results, and never on class names or internal state.
- **`submitAccessRequest`** is the one seam, unit-tested in Vitest beside its source with a fake `send`:
  - Invalid and empty emails return the validation error and never send.
  - A filled honeypot returns success and never sends.
  - A valid email sends exactly once, to the configured recipient, with Reply-To set to the requester and the address normalised.
  - A throwing `send` returns the generic error.
- Prior art: `lib/auth/admin.test.ts` and `lib/messages.test.ts`, which are co-located, node-environment unit tests.
- The stamp trail is motion and is verified by hand in the browser, not unit-tested.

## Out of Scope

- Storing access requests in the database or building an admin inbox.
- Inviting or creating accounts automatically from a request.
- Rate limiting beyond the honeypot.
- A confirmation email to the requester.
- Device tilt or shake interactions.

## Further Notes

- Setup steps for the owner: create a Resend account with the recipient address, create an API key, and set `RESEND_API_KEY` and `ACCESS_REQUEST_TO` locally and in Vercel.
- The DESIGN.md additions are pending the owner's approval: the hero Entry field size, a visually hidden label for single-field hero forms, and a description of the landing page.

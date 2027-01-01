/** Shown when every item is bought and hidden (Show completed is off). */
export function GroceriesAllDoneState() {
  return (
    <section className="mx-auto max-w-md space-y-2 rounded-xl border border-border bg-card p-8 text-center">
      <h2 className="type-h2 text-balance">Everything&apos;s bought</h2>
      <p className="type-body text-muted-foreground">
        Turn on Show bought to see them.
      </p>
    </section>
  );
}

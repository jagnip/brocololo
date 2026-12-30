// PROTOTYPE — /proto/groceries-nav. Dev-only; delete the whole app/(main)/proto folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GroceriesNavHarness } from "./harness";

export default function GroceriesNavProtoPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <GroceriesNavHarness />
    </Suspense>
  );
}

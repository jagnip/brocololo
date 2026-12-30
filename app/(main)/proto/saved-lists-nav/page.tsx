// PROTOTYPE — /proto/saved-lists-nav. Dev-only; delete the whole app/(main)/proto folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SavedListsNavHarness } from "./harness";

export default function SavedListsNavProtoPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <SavedListsNavHarness />
    </Suspense>
  );
}

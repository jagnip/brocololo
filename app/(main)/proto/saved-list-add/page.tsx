// PROTOTYPE — /proto/saved-list-add. Dev-only; delete the whole app/(main)/proto folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SavedListAddHarness } from "./harness";

export default function SavedListAddPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <SavedListAddHarness />
    </Suspense>
  );
}

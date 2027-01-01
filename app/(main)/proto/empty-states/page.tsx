// PROTOTYPE — /proto/empty-states. Dev-only; delete the whole folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EmptyStatesHarness } from "./audit";

export default function EmptyStatesProtoPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <EmptyStatesHarness />
    </Suspense>
  );
}

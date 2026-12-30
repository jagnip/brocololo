"use client";

// PROTOTYPE — picker wiring for /proto/saved-list-add.
import { ProtoHarness } from "../_shared/picker";
import { V1Picker, V2MultiPick, V3OneSearch, V4Browse } from "./variants";

export function SavedListAddHarness() {
  return (
    <ProtoHarness
      variants={[
        { name: "Picker", render: () => <V1Picker /> },
        { name: "Multi-pick", render: () => <V2MultiPick /> },
        { name: "One search", render: () => <V3OneSearch /> },
        { name: "Browse sheet", render: () => <V4Browse /> },
      ]}
    />
  );
}

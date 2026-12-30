"use client";

// PROTOTYPE — picker wiring for /proto/groceries-nav.
import { ProtoHarness } from "../_shared/picker";
import { V1Current } from "./_variants/v1-current";
import { V2Split } from "./_variants/v2-split";
import { V3ViewMenu } from "./_variants/v3-view-menu";
import { V4Views } from "./_variants/v4-views";

export function GroceriesNavHarness() {
  return (
    <ProtoHarness
      variants={[
        { name: "Current", render: () => <V1Current /> },
        { name: "Split by object", render: () => <V2Split /> },
        { name: "View control", render: () => <V3ViewMenu /> },
        { name: "To buy / Bought", render: () => <V4Views /> },
      ]}
    />
  );
}

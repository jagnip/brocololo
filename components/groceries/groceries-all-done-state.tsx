import { CheckCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

type GroceriesAllDoneStateProps = {
  onShowBought: () => void;
};

/** Shown when every item is bought and hidden (Show bought is off). */
export function GroceriesAllDoneState({ onShowBought }: GroceriesAllDoneStateProps) {
  return (
    <EmptyState
      size="page"
      icon={CheckCheck}
      title="Everything's bought"
      description="Every item on this list is checked off. Show bought items to review them."
      action={
        <Button type="button" variant="outline" onClick={onShowBought}>
          Show bought
        </Button>
      }
    />
  );
}

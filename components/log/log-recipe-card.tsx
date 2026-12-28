import Link from "next/link";
import Image from "next/image";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Copy, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/lib/constants";
import type { LogSlotData } from "@/lib/log/view-model";
import { cn } from "@/lib/utils";
import { RecipeImagePlaceholder } from "@/components/recipes/recipe-image-placeholder";

export const LOG_POINTER_SENSOR_OPTIONS = { activationConstraint: { distance: 8 } };

type LogRecipeCardProps = {
  dragSource?: {
    entryId: string;
    dateKey: string;
    mealType: LogSlotData["mealType"];
    cardId: string;
  };
  cardKind?: "recipe" | "custom" | "removed";
  /** Meal column label (Breakfast, Lunch, …) — same micro style as the old “No recipe” line on custom cards. */
  mealSlotLabel: LogSlotData["label"];
  title: string;
  slug: string | null;
  imageUrl: string | null;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
  /** True when this row is the one open in the ingredient editor (matches recipe-page instruction selection). */
  isSelected?: boolean;
  onClick?: () => void;
  /** Top-right icon control; kept separate from primary card click (open editor). */
  onRemove?: () => void;
  /** Top-right duplicate control; used to copy this card to another day/meal. */
  onCopy?: () => void;
};

export function LogRecipeCard({
  dragSource,
  cardKind = "recipe",
  mealSlotLabel,
  title,
  slug,
  imageUrl,
  calories,
  proteins,
  fats,
  carbs,
  isSelected = false,
  onClick,
  onRemove,
  onCopy,
}: LogRecipeCardProps) {
  const hasActions = onRemove || onCopy;
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `log-slot-item-${JSON.stringify([dragSource?.dateKey, dragSource?.mealType, dragSource?.entryId, dragSource?.cardId])}`,
      data: dragSource && {
        type: "log-slot-item",
        entryId: dragSource.entryId,
        dateKey: dragSource.dateKey,
        mealType: dragSource.mealType,
      },
      disabled: !dragSource,
    });

  return (
    <Card
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.5 : 1 }}
      {...(dragSource ? attributes : {})}
      {...(dragSource ? listeners : {})}
      className={cn(
        // Height follows content (text + wrapping macros); image column stretches to match (LogPlannerPoolCard pattern).
        "flex flex-row items-stretch gap-0 overflow-hidden rounded-lg border p-0 py-0 shadow-none transition-colors",
        // Scope hover/focus interactions (like remove icon reveal) to this specific card.
        "group/row",
        hasActions && "relative",
        isSelected ? "border-primary bg-accent/50" : "border-border bg-card",
        onClick && !isSelected && "hover:bg-muted/40",
        dragSource ? "cursor-grab active:cursor-grabbing" : onClick && "cursor-pointer",
      )}
      onClick={onClick}
      role={onClick || dragSource ? "button" : undefined}
      aria-pressed={onClick ? isSelected : undefined}
      tabIndex={onClick || dragSource ? 0 : undefined}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" && onClick && !isDragging) {
          event.preventDefault();
          onClick();
        } else if (dragSource) {
          listeners?.onKeyDown?.(event);
        } else if (event.key === " " && onClick) {
          event.preventDefault();
          onClick();
        }
      }}
    >
      {hasActions ? (
        <div onPointerDown={(event) => event.stopPropagation()} className="absolute right-1.5 top-1.5 z-10 flex items-center gap-1 transition-opacity duration-150 [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:opacity-0 group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100">
          {onCopy ? (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Duplicate to another date"
              onClick={(e) => {
                // Keep card click bound to editor-open only; action buttons own their interaction.
                e.stopPropagation();
                onCopy();
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
          ) : null}
          {onRemove ? (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              aria-label="Remove from slot"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "relative w-1/4 shrink-0 basis-1/4 self-stretch overflow-hidden transition-colors",
          isSelected
            ? "bg-transparent"
            : onClick
              ? "bg-muted group-hover/row:bg-transparent"
              : "bg-muted",
        )}
      >
        {/* Custom log meals always use the grey placeholder strip (same as no-image), not a recipe photo. */}
        {imageUrl && cardKind !== "custom" ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover"
            // ~¼ card width; avoid tiny `sizes` (e.g. 80px) or Next serves low-res src for retina / wide log columns.
            sizes="(max-width: 768px) 28vw, 200px"
            quality={85}
          />
        ) : (
          // Shared placeholder keeps all recipe image fallbacks visually consistent.
          <RecipeImagePlaceholder
            showLabel={false}
            variant={cardKind === "custom" ? "custom-meal" : "recipe"}
          />
        )}
      </div>

      {/* Padding + vertical gap match LogPlannerPoolCard; pr reserves space for the remove icon (top-right). */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col justify-center gap-2 p-3",
          hasActions && "pr-20",
        )}
      >
        <p className="type-micro uppercase tracking-wide text-muted-foreground">
          {mealSlotLabel}
        </p>
        {slug && !onClick ? (
          <Link
            href={ROUTES.recipe(slug)}
            className="min-w-0 truncate text-sm font-medium leading-snug hover:underline"
            title={title}
            onClick={(e) => e.stopPropagation()}
          >
            {title}
          </Link>
        ) : (
          <p
            className="truncate text-sm font-medium leading-snug text-foreground"
            title={title}
          >
            {title}
          </p>
        )}
        <div className="flex min-w-0 flex-wrap gap-2">
          <Badge
            variant="outline"
            className={cn(
              "px-1 py-0 tabular-nums",
              isSelected && "border-primary/20 bg-background",
            )}
          >
            {calories.toFixed(0)} kcal
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              "px-1 py-0 tabular-nums",
              isSelected && "border-primary/20 bg-background",
            )}
          >
            {fats.toFixed(1)}g fat
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              "px-1 py-0 tabular-nums",
              isSelected && "border-primary/20 bg-background",
            )}
          >
            {carbs.toFixed(1)}g carbs
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              "px-1 py-0 tabular-nums",
              isSelected && "border-primary/20 bg-background",
            )}
          >
            {proteins.toFixed(1)}g protein
          </Badge>
        </div>
      </div>
    </Card>
  );
}

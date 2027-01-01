"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createRecipeShareAction,
  getActiveRecipeShareAction,
  revokeRecipeShareAction,
} from "@/actions/recipe-share-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * `navigator.clipboard` only exists on secure pages, so it is missing over plain http (a phone
 * opening a dev server on the local network). Fall back to selecting a hidden field and copying.
 */
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  field.setSelectionRange(0, text.length);
  try {
    if (!document.execCommand("copy")) {
      throw new Error("copy command was refused");
    }
  } finally {
    document.body.removeChild(field);
  }
}

type RecipeShareDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipeId: string;
};

export function RecipeShareDialog({ open, onOpenChange, recipeId }: RecipeShareDialogProps) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isLoading, startLoadTransition] = useTransition();
  const [isMutating, startMutateTransition] = useTransition();

  const loadActiveShare = useCallback(() => {
    startLoadTransition(async () => {
      const result = await getActiveRecipeShareAction(recipeId);
      if (result.type === "success") {
        setShareUrl(result.url);
        return;
      }
      if (result.type === "none") {
        setShareUrl(null);
        return;
      }
      toast.error(result.message);
    });
  }, [recipeId]);

  useEffect(() => {
    if (open) {
      loadActiveShare();
    }
  }, [open, loadActiveShare]);

  const onCreateLink = () => {
    startMutateTransition(async () => {
      const result = await createRecipeShareAction(recipeId);
      if (result.type !== "success") {
        toast.error(result.type === "error" ? result.message : "Couldn't create link. Try again.");
        return;
      }
      setShareUrl(result.url);
    });
  };

  const onStopSharing = () => {
    startMutateTransition(async () => {
      const result = await revokeRecipeShareAction(recipeId);
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }
      setShareUrl(null);
      toast.success("Sharing stopped");
    });
  };

  const onCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await copyText(shareUrl);
      toast.success("Link copied");
      onOpenChange(false);
    } catch {
      toast.error("Couldn't copy link. Try again.");
    }
  };

  const busy = isMutating || isLoading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share recipe</DialogTitle>
          <DialogDescription>
            {shareUrl
              ? "Anyone with this link can view the recipe."
              : "People see the photo, ingredients, steps and nutrition per portion, and can change portions. Your household, preferences and logs stay private."}
          </DialogDescription>
        </DialogHeader>

        {shareUrl ? (
          <div className="space-y-2">
            <Label htmlFor="recipe-share-url">Share link</Label>
            <Input id="recipe-share-url" readOnly value={shareUrl} />
          </div>
        ) : null}

        <DialogFooter
          className={shareUrl ? "flex-col gap-2 sm:flex-row sm:justify-between" : "justify-end"}
        >
          {shareUrl ? (
            <>
              <Button type="button" variant="outline" onClick={onStopSharing} disabled={busy}>
                Stop sharing
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                    Preview
                  </a>
                </Button>
                <Button type="button" onClick={() => void onCopyLink()} disabled={busy}>
                  Copy link
                </Button>
              </div>
            </>
          ) : (
            <Button type="button" onClick={onCreateLink} disabled={busy}>
              {isMutating ? "Creating link…" : "Create link"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

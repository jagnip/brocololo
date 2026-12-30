"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SavedListNameDialog({ open, onOpenChange, title, initialName, onSubmit }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; initialName: string; onSubmit: (name: string) => Promise<string | void> }) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => { if (open) { setName(initialName); setError(""); } }, [open, initialName]);
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>Choose a name for this saved list.</DialogDescription></DialogHeader>
    <form onSubmit={async (event) => { event.preventDefault(); if (!name.trim() || pending) return; setPending(true); try { setError((await onSubmit(name.trim())) ?? ""); } catch { setError("Could not save list. Try again."); } finally { setPending(false); } }}>
      <div className="space-y-2"><Label htmlFor="saved-list-name">List name</Label><Input id="saved-list-name" value={name} maxLength={60} onChange={(event) => { setName(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "saved-list-name-error" : undefined} autoFocus />{error && <p id="saved-list-name-error" role="alert" className="type-caption text-destructive">{error}</p>}</div>
      <DialogFooter className="mt-4"><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button><Button type="submit" disabled={pending || !name.trim()}>{pending ? "Saving…" : "Save"}</Button></DialogFooter>
    </form></DialogContent></Dialog>;
}

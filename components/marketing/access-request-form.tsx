"use client";

import { useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Input as AriaInput, TextField } from "react-aria-components";
import { requestAccessAction } from "@/actions/access-request-actions";
import { Button } from "@/components/ui/button";
import { FieldGroup, Label } from "@/components/ui/field";
import { ACCESS_REQUEST_MESSAGES } from "@/lib/access-request/messages";
import { celebrateAt } from "./stamp-trail";

type Status = "idle" | "sending" | "sent" | "error";

// Cheap client check so obvious typos don't round-trip; the server validates again.
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AccessRequestForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);

  const fail = (message: string) => {
    setError(message);
    setStatus("error");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    const value = email.trim();
    if (!LOOKS_LIKE_EMAIL.test(value)) return fail(ACCESS_REQUEST_MESSAGES.invalidEmail);

    setError(null);
    setStatus("sending");
    try {
      const result = await requestAccessAction({
        email: value,
        website: honeypotRef.current?.value ?? "",
      });
      if (result.type === "error") return fail(result.message);
    } catch {
      return fail(ACCESS_REQUEST_MESSAGES.sendFailed);
    }

    setStatus("sent");
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) celebrateAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  return (
    // The error line is always reserved, so errors and the sent state never shift the page.
    <div ref={rootRef} className="w-full max-w-md">
      {status === "sent" ? (
        <div
          role="status"
          className="flex h-12 items-center justify-center gap-2 rounded-lg border border-border bg-card type-body text-foreground pointer-coarse:h-14"
        >
          <Check className="size-4 text-primary" aria-hidden="true" />
          Done. I&apos;ll email you once it&apos;s ready.
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          {/* Honeypot: invisible to people and skipped by keyboard; bots fill it. */}
          <input
            ref={honeypotRef}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="sr-only"
          />
          <TextField
            value={email}
            onChange={(value) => {
              setEmail(value);
              if (status === "error") {
                setStatus("idle");
                setError(null);
              }
            }}
            isInvalid={status === "error"}
            isDisabled={status === "sending"}
            type="email"
            autoComplete="email"
          >
            <Label className="sr-only">Email</Label>
            <FieldGroup variant="hero" isInvalid={status === "error"}>
              <AriaInput
                placeholder="you@example.com"
                inputMode="email"
                className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" disabled={status === "sending"} className="shrink-0">
                {status === "sending" ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden="true" />
                    Sending…
                  </>
                ) : (
                  "Notify me"
                )}
              </Button>
            </FieldGroup>
          </TextField>
        </form>
      )}
      <p aria-live="polite" className="mt-2 h-5 text-left type-caption text-destructive">
        {error}
      </p>
    </div>
  );
}

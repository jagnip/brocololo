import { z } from "zod";
import { ACCESS_REQUEST_MESSAGES } from "./messages";

export { ACCESS_REQUEST_MESSAGES };

const accessRequestSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  // Honeypot: hidden from people, filled in by bots.
  website: z.string().optional(),
});

export type AccessRequestInput = z.input<typeof accessRequestSchema>;

export type AccessRequestEmail = {
  to: string;
  replyTo: string;
  subject: string;
  text: string;
};

export type AccessRequestDeps = {
  to: string;
  send: (email: AccessRequestEmail) => Promise<void>;
};

export type AccessRequestResult =
  | { type: "success" }
  | { type: "error"; message: string };

export async function submitAccessRequest(
  input: AccessRequestInput,
  deps: AccessRequestDeps,
): Promise<AccessRequestResult> {
  const parsed = accessRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { type: "error", message: ACCESS_REQUEST_MESSAGES.invalidEmail };
  }

  const { email, website } = parsed.data;
  // Pretend it worked so bots don't learn to skip the field.
  if (website) return { type: "success" };

  try {
    await deps.send({
      to: deps.to,
      replyTo: email,
      subject: `Turniply: notify ${email} at launch`,
      text: [
        `${email} wants to hear when Turniply is ready.`,
        "",
        "Reply to this email to get in touch.",
      ].join("\n"),
    });
    return { type: "success" };
  } catch (error) {
    console.error("[access-request] send failed", error);
    return { type: "error", message: ACCESS_REQUEST_MESSAGES.sendFailed };
  }
}

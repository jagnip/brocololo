import "server-only";

// Resend's shared sender. Without a verified domain it only delivers to the
// Resend account owner's own address, which is all the access-request email needs.
const DEFAULT_FROM = "Turniply <onboarding@resend.dev>";

export type OutgoingEmail = {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
};

export async function sendWithResend(
  email: OutgoingEmail,
  { apiKey, from = DEFAULT_FROM }: { apiKey: string; from?: string },
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email.to],
      reply_to: email.replyTo,
      subject: email.subject,
      text: email.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
  }
}

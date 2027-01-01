"use server";

import {
  ACCESS_REQUEST_MESSAGES,
  submitAccessRequest,
  type AccessRequestInput,
  type AccessRequestResult,
} from "@/lib/access-request/submit-access-request";
import { sendWithResend } from "@/lib/email/send-with-resend";

// Public: the landing page is for signed-out visitors, so no session is required.
export async function requestAccessAction(
  input: AccessRequestInput,
): Promise<AccessRequestResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ACCESS_REQUEST_TO;
  if (!apiKey || !to) {
    console.error("[access-request] RESEND_API_KEY or ACCESS_REQUEST_TO is not set");
    return { type: "error", message: ACCESS_REQUEST_MESSAGES.sendFailed };
  }

  return submitAccessRequest(input, {
    to,
    send: (email) =>
      sendWithResend(email, { apiKey, from: process.env.ACCESS_REQUEST_FROM || undefined }),
  });
}

// Shared by the server module and the client form, so the form doesn't bundle zod.
export const ACCESS_REQUEST_MESSAGES = {
  invalidEmail: "That doesn't look like an email address.",
  sendFailed: "Couldn't save your email. Try again.",
} as const;

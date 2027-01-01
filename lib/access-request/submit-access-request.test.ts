import { describe, expect, it, vi } from "vitest";
import {
  ACCESS_REQUEST_MESSAGES,
  submitAccessRequest,
  type AccessRequestEmail,
} from "./submit-access-request";

function setup(send = vi.fn<(email: AccessRequestEmail) => Promise<void>>().mockResolvedValue()) {
  return { send, deps: { to: "owner@example.com", send } };
}

describe("submitAccessRequest", () => {
  it.each(["", "   ", "not-an-email", "a@b", "@example.com"])(
    "rejects %j without sending",
    async (email) => {
      const { send, deps } = setup();
      const result = await submitAccessRequest({ email }, deps);
      expect(result).toEqual({ type: "error", message: ACCESS_REQUEST_MESSAGES.invalidEmail });
      expect(send).not.toHaveBeenCalled();
    },
  );

  it("rejects addresses longer than 254 characters", async () => {
    const { send, deps } = setup();
    const email = `${"a".repeat(250)}@example.com`;
    const result = await submitAccessRequest({ email }, deps);
    expect(result.type).toBe("error");
    expect(send).not.toHaveBeenCalled();
  });

  it("silently succeeds without sending when the honeypot is filled", async () => {
    const { send, deps } = setup();
    const result = await submitAccessRequest(
      { email: "bot@example.com", website: "https://spam.example" },
      deps,
    );
    expect(result).toEqual({ type: "success" });
    expect(send).not.toHaveBeenCalled();
  });

  it("sends one email to the owner with the normalised requester as reply-to", async () => {
    const { send, deps } = setup();
    const result = await submitAccessRequest({ email: "  Friend@Example.COM ", website: "" }, deps);
    expect(result).toEqual({ type: "success" });
    expect(send).toHaveBeenCalledTimes(1);
    const sent = send.mock.calls[0][0];
    expect(sent.to).toBe("owner@example.com");
    expect(sent.replyTo).toBe("friend@example.com");
    expect(sent.subject).toContain("friend@example.com");
    expect(sent.text).toContain("friend@example.com");
  });

  it("returns the send error when delivery fails", async () => {
    const { deps } = setup(vi.fn().mockRejectedValue(new Error("boom")));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await submitAccessRequest({ email: "friend@example.com" }, deps);
    expect(result).toEqual({ type: "error", message: ACCESS_REQUEST_MESSAGES.sendFailed });
  });
});

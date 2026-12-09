import assert from "node:assert/strict";
import test from "node:test";
import handler from "../netlify/functions/delete-account";

test("deletion endpoint rejects reads without changing data", async () => {
  const response = await handler(new Request("https://drivereadyau.netlify.app/.netlify/functions/delete-account"));
  assert.equal(response.status, 405);
});

test("deletion endpoint rejects requests from another origin", async () => {
  const response = await handler(new Request("https://drivereadyau.netlify.app/.netlify/functions/delete-account", {
    method: "POST", headers: { Origin: "https://untrusted.example", "Content-Type": "application/json" }, body: "{}",
  }));
  assert.equal(response.status, 403);
});

test("Apple deletion fails closed when the server key is missing", async () => {
  delete process.env.APPLE_SIGN_IN_PRIVATE_KEY;
  const response = await handler(new Request("https://drivereadyau.netlify.app/.netlify/functions/delete-account", {
    method: "POST", headers: { Origin: "https://drivereadyau.netlify.app", "Content-Type": "application/json" },
    body: JSON.stringify({ authorizationCode: "test-only-code", appleUserId: "test-only-user" }),
  }));
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /not configured/);
});

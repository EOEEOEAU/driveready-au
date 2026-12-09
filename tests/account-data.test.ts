import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { driveReadyRepo } from "../src/lib/storage";

const local = new Map<string, string>();
const session = new Map<string, string>();
const storage = (data: Map<string, string>) => ({
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => data.set(key, value),
  removeItem: (key: string) => data.delete(key),
  clear: () => data.clear(),
});
beforeEach(() => {
  local.clear(); session.clear();
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    localStorage: storage(local), sessionStorage: storage(session), dispatchEvent: () => true,
  } });
});

test("deleting a personal account removes saved profile and learning state", () => {
  driveReadyRepo.loginAsStudent({ name: "Test learner", email: "qa@example.invalid", stateCode: "WA", knowledgeLevel: "zero" });
  assert.equal(driveReadyRepo.getState().authUser?.email, "qa@example.invalid");
  driveReadyRepo.clearAccountData();
  assert.equal(local.has("driveready_au_state_v1"), false);
  assert.equal(driveReadyRepo.getState().authUser, null);
});

test("sample data deletion preserves pre-existing personal learning data without restoring its session", () => {
  driveReadyRepo.loginAsStudent({ name: "Personal learner", email: "personal@example.invalid", stateCode: "NSW", knowledgeLevel: "zero" });
  driveReadyRepo.openSampleAccount("trainer");
  assert.equal(driveReadyRepo.getState().authUser?.provider, "demo");
  driveReadyRepo.clearAccountData();
  assert.equal(driveReadyRepo.getState().selectedState, "NSW");
  assert.equal(driveReadyRepo.getState().authUser, null);
  assert.equal(local.has("driveready_au_sample_backup_v1"), false);
});

test("switching sample roles does not replace the personal-data backup", () => {
  driveReadyRepo.loginAsStudent({ name: "Personal learner", email: "personal@example.invalid", stateCode: "VIC", knowledgeLevel: "zero" });
  driveReadyRepo.openSampleAccount("student");
  driveReadyRepo.openSampleAccount("trainer");
  driveReadyRepo.logout();
  assert.equal(driveReadyRepo.getState().selectedState, "VIC");
  assert.equal(driveReadyRepo.getState().authUser, null);
});

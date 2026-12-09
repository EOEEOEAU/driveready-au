import assert from "node:assert/strict";
import test from "node:test";
import { speakTrainer, spokenDrivingHint, stopTrainerVoice } from "../src/lib/trainerVoice";

test("spoken instructions omit keyboard shortcuts and read road units", () => {
  assert.equal(spokenDrivingHint("Trainer: Keep ≤ 40 km/h (S/↓) & Signal E!"), "Keep at or below 40 kilometres per hour and Signal right!");
  assert.equal(spokenDrivingHint("Examiner: Watch the 紅綠燈! Signal Left (Q)!"), "Watch the traffic lights! Signal left!");
});

test("native trainer speaks and clears speech on stop without browser duplication", () => {
  const messages: unknown[] = [];
  const previous = globalThis.window;
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    webkit: { messageHandlers: { trainerVoice: { postMessage: (message: unknown) => messages.push(message) } } },
  } });
  try {
    speakTrainer("Trainer: Stop at the line.");
    stopTrainerVoice();
    assert.deepEqual(messages, [{ text: "Stop at the line." }, { text: "" }]);
  } finally { Object.defineProperty(globalThis, "window", { configurable: true, value: previous }); }
});

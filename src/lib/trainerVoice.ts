type VoiceBridge = { postMessage: (body: { text: string }) => void };

export function spokenDrivingHint(hint: string): string {
  return hint.replace(/^(Trainer|Examiner):\s*/i, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/紅綠燈/g, "traffic lights")
    .replace(/≤/g, "at or below ").replace(/km\/h/g, "kilometres per hour")
    .replace(/\bSignal (?:Q|Left)/gi, "Signal left")
    .replace(/\bSignal (?:E|Right)/gi, "Signal right")
    .replace(/&/g, "and").replace(/\s+/g, " ").replace(/\s+([!,.?])/g, "$1").trim();
}

function nativeVoice(): VoiceBridge | undefined {
  return (window as Window & { webkit?: { messageHandlers?: { trainerVoice?: VoiceBridge } } }).webkit?.messageHandlers?.trainerVoice;
}

export function stopTrainerVoice(): void {
  nativeVoice()?.postMessage({ text: "" });
  window.speechSynthesis?.cancel();
}

export function speakTrainer(hint: string): void {
  const text = spokenDrivingHint(hint);
  if (!text) return;
  const bridge = nativeVoice();
  if (bridge) { bridge.postMessage({ text }); return; }
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-AU";
  speech.rate = 0.95;
  speech.volume = 1;
  const voice = window.speechSynthesis.getVoices().find(v => v.lang === "en-AU");
  if (voice) speech.voice = voice;
  window.speechSynthesis.speak(speech);
}

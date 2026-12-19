import { useCallback, useEffect, useState } from "react";

// Read text aloud with the browser's built-in voices (speechSynthesis).
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

export default function useSpeak() {
  const [voices, setVoices] = useState(() => synth?.getVoices() || []);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!synth) return undefined;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener?.("voiceschanged", load);
    return () => {
      synth.removeEventListener?.("voiceschanged", load);
      synth.cancel();
    };
  }, []);

  const voiceFor = useCallback(
    (speechLang) => {
      const base = speechLang.split("-")[0].toLowerCase();
      return (
        voices.find((v) => v.lang.toLowerCase() === speechLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(base))
      );
    },
    [voices]
  );

  const stop = useCallback(() => {
    synth?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text, speechLang) => {
      if (!synth || !text) return;
      synth.cancel();
      // Long text is split into sentences; some browsers cut off very long utterances
      const parts = String(text).match(/[^.!?।\n]+[.!?।]?/g) || [text];
      const voice = voiceFor(speechLang);
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part.trim());
        u.lang = speechLang;
        if (voice) u.voice = voice;
        u.rate = 0.95;
        if (i === 0) u.onstart = () => setSpeaking(true);
        if (i === parts.length - 1) {
          u.onend = () => setSpeaking(false);
          u.onerror = () => setSpeaking(false);
        }
        synth.speak(u);
      });
    },
    [voiceFor]
  );

  return {
    supported: Boolean(synth),
    speaking,
    speak,
    stop,
    hasVoice: (speechLang) => Boolean(voiceFor(speechLang)),
  };
}

import { useCallback, useEffect, useRef, useState } from "react";

// Real voice-to-text using the browser's Web Speech API (Chrome & Edge).
// - Live interim text while speaking
// - Final sentences are passed to onFinal so the caller can append them
// - Restarts automatically if the browser stops after a pause, until the user taps stop
const Recognition =
  typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const ERROR_KEYS = {
  "not-allowed": "micDenied",
  "service-not-allowed": "micDenied",
  "audio-capture": "micDenied",
  "no-speech": "noSpeech",
  network: "voiceNetwork",
  "language-not-supported": "voiceLangUnsupported",
};

export default function useSpeechRecognition(lang) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [errorKey, setErrorKey] = useState("");

  const recRef = useRef(null);
  const wantRef = useRef(false); // true while the user wants to keep listening
  const onFinalRef = useRef(null);
  const heardRef = useRef(false); // did we get any speech in this session?
  const emptyRestartsRef = useRef(0); // silent restarts in a row

  const supported = Boolean(Recognition);

  const stop = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop();
  }, []);

  const start = useCallback(
    (onFinal) => {
      if (!Recognition) return;
      onFinalRef.current = onFinal;
      wantRef.current = true;
      heardRef.current = false;
      emptyRestartsRef.current = 0;
      setErrorKey("");
      recRef.current?.abort();

      const rec = new Recognition();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        heardRef.current = true;
        emptyRestartsRef.current = 0;
        let live = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0].transcript;
          if (result.isFinal) onFinalRef.current?.(text.trim());
          else live += text;
        }
        setInterim(live);
      };

      rec.onerror = (event) => {
        if (event.error === "aborted") return;
        // A pause after the user has spoken is normal: keep listening
        if (event.error === "no-speech" && heardRef.current) return;
        wantRef.current = false;
        setErrorKey(ERROR_KEYS[event.error] || "error");
      };

      rec.onend = () => {
        setInterim("");
        // Chrome ends the session after silence; restart if the user hasn't pressed stop,
        // but give up after a few silent restarts so the mic isn't left on forever
        if (wantRef.current && emptyRestartsRef.current < 3) {
          emptyRestartsRef.current += 1;
          try {
            rec.start();
            return;
          } catch {
            /* fall through */
          }
        }
        setListening(false);
      };

      recRef.current = rec;
      try {
        rec.start();
        setListening(true);
      } catch {
        setErrorKey("error");
        setListening(false);
      }
    },
    [lang]
  );

  // Stop when the language changes or the component unmounts
  useEffect(() => () => {
    wantRef.current = false;
    recRef.current?.abort();
  }, [lang]);

  return { supported, listening, interim, errorKey, start, stop, clearError: () => setErrorKey("") };
}

import { useState } from "react";
import axios from "axios";
import { API_URL } from "../config";
import { speechCode } from "../i18n";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import useSpeak from "../hooks/useSpeak";
import MicButton from "./MicButton";

export default function PrecautionsAnalyzer({ t, lang, notify }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const voice = useSpeechRecognition(speechCode(lang));
  const tts = useSpeak();

  const analyse = async (e) => {
    e.preventDefault();
    if (voice.listening) voice.stop();
    const conditions = input.split(/[,،]/).map((c) => c.trim()).filter(Boolean);
    if (!conditions.length) return notify(t("required"), "error");
    tts.stop();
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/precautions`, { conditions, language: lang });
      setResult(res.data);
    } catch {
      notify(t("error"), "error");
    } finally {
      setLoading(false);
    }
  };

  const readAll = () => {
    if (tts.speaking) return tts.stop();
    const text = [
      `${t("precautions")}. ${(result.precautions || []).join(". ")}`,
      `${t("riskFactors")}. ${(result.riskFactors || []).join(". ")}`,
      `${t("measures")}. ${(result.measures || []).join(". ")}`,
      result.whenToSeeDoctor ? `${t("whenToSeeDoctor")}. ${result.whenToSeeDoctor}` : "",
    ].join(". ");
    speak(text);
  };

  // Read in the language the answer was written in
  const speak = (text) => tts.speak(text, speechCode(result?.language || lang));

  const sections = result
    ? [
        { key: "precautions", icon: "🛡️", items: result.precautions },
        { key: "riskFactors", icon: "⚠️", items: result.riskFactors },
        { key: "measures", icon: "✅", items: result.measures },
      ]
    : [];

  return (
    <section className="card">
      <div className="card-head">
        <span className="card-icon purple">🩺</span>
        <div>
          <h2>{t("precautionsTitle")}</h2>
          <p className="muted">{t("precautionsSubtitle")}</p>
        </div>
      </div>

      <form onSubmit={analyse} className="row">
        <input
          className="grow"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("conditionsPlaceholder")}
          lang={lang}
          aria-label={t("conditions")}
        />
        <MicButton
          size="sm"
          listening={voice.listening}
          disabled={!voice.supported}
          label={voice.listening ? t("listening") : t("tapToSpeak")}
          onClick={() =>
            voice.listening
              ? voice.stop()
              : voice.start((txt) => setInput((p) => (p ? `${p.trim()}, ${txt}` : txt)))
          }
        />
        <button className="btn purple" disabled={loading}>
          {loading ? t("analysing") : t("analyse")}
        </button>
      </form>
      {voice.interim && <p className="interim" lang={lang}>{voice.interim}…</p>}
      {voice.errorKey && <p className="hint warn">{t(voice.errorKey)}</p>}

      {result && (
        <div className="precautions" lang={result.language}>
          <div className="row between">
            <span className="pill">{result.generatedBy === "ai" ? `✨ ${t("byAI")}` : `📚 ${t("byLibrary")}`}</span>
            {tts.supported && (
              <button type="button" className={`btn small ${tts.speaking ? "danger" : "ghost"}`} onClick={readAll}>
                {tts.speaking ? `⏹ ${t("stopReading")}` : `🔊 ${t("readAloud")}`}
              </button>
            )}
          </div>
          {tts.supported && !tts.hasVoice(speechCode(result.language || lang)) && (
            <p className="hint">{t("noVoiceForLang")}</p>
          )}

          <div className="prec-grid">
            {sections.map((s) => (
              <div key={s.key} className="prec-block">
                <h3>{s.icon} {t(s.key)}</h3>
                <ul>
                  {(s.items || []).map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {result.whenToSeeDoctor && (
            <div className="see-doctor">
              <strong>🏥 {t("whenToSeeDoctor")}:</strong> {result.whenToSeeDoctor}
            </div>
          )}
          {result.disclaimer && <p className="hint">{result.disclaimer}</p>}
        </div>
      )}
    </section>
  );
}

import { useState } from "react";
import axios from "axios";
import { API_URL } from "../config";
import { speechCode } from "../i18n";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import MicButton from "./MicButton";

const URGENCY_ICON = { urgent: "🔴", soon: "🟡", routine: "🟢" };

export default function VoiceIntake({ t, lang, onSaved, notify }) {
  const [patient, setPatient] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  const voice = useSpeechRecognition(speechCode(lang));

  const toggleMic = () => {
    if (voice.listening) return voice.stop();
    setResult(null);
    voice.start((finalText) => setText((prev) => (prev ? `${prev.trim()} ${finalText}` : finalText)));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (voice.listening) voice.stop();
    if (!patient.trim() || !text.trim()) return notify(t("required"), "error");
    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/query`, { patientName: patient, transcribedText: text, language: lang });
      setResult(res.data.query);
      setText("");
      notify(t("querySent"));
      onSaved();
    } catch {
      notify(t("error"), "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="card card-voice">
      <div className="card-head">
        <span className="card-icon teal">🎙️</span>
        <div>
          <h2>{t("voiceTitle")}</h2>
          <p className="muted">{t("voiceSubtitle")}</p>
        </div>
      </div>

      <form onSubmit={submit} className="stack">
        <label className="field">
          <span>{t("patientName")} *</span>
          <input value={patient} onChange={(e) => setPatient(e.target.value)} placeholder="Ravi Kumar" />
        </label>

        <div className="voice-box">
          <div className="voice-mic">
            <MicButton
              listening={voice.listening}
              onClick={toggleMic}
              disabled={!voice.supported}
              label={voice.listening ? t("listening") : t("tapToSpeak")}
            />
            <span className={`voice-state ${voice.listening ? "on" : ""}`}>
              {voice.listening ? (
                <>
                  <span className="wave"><i /><i /><i /><i /></span> {t("listening")}
                </>
              ) : (
                t("tapToSpeak")
              )}
            </span>
          </div>

          <label className="field">
            <span>{t("transcript")} *</span>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("transcriptPlaceholder")}
              lang={lang}
            />
          </label>
          {voice.interim && <p className="interim" lang={lang}>{voice.interim}…</p>}

          {!voice.supported && <p className="hint warn">{t("voiceUnsupported")}</p>}
          {voice.errorKey && <p className="hint warn">{t(voice.errorKey)}</p>}
        </div>

        <div className="row">
          <button type="button" className="btn ghost" onClick={() => { setText(""); setResult(null); }} disabled={!text}>
            {t("clear")}
          </button>
          <button type="submit" className="btn teal grow" disabled={sending}>
            {sending ? t("submitting") : t("submitQuery")}
          </button>
        </div>
      </form>

      {result && (
        <div className={`triage triage-${result.urgency}`} role="status">
          <div className="triage-top">
            <strong>{t("triageTitle")}: {URGENCY_ICON[result.urgency]} {t(result.urgency)}</strong>
            {result.suggestedSpecialty && <span className="pill">{t("specialty")}: {result.suggestedSpecialty}</span>}
          </div>
          <p>{t(`${result.urgency}Advice`)}</p>
          {result.urgency === "urgent" && <p className="emergency">🚑 {t("emergency")}</p>}
        </div>
      )}
    </section>
  );
}

import { useState } from "react";
import axios from "axios";
import { API_URL } from "../config";
import { LANGUAGES, speechCode } from "../i18n";
import useSpeak from "../hooks/useSpeak";

const ICON = { urgent: "🔴", soon: "🟡", routine: "🟢" };
const FILTERS = ["all", "urgent", "soon", "routine"];

export default function QueryInbox({ t, queries, onChanged, notify }) {
  const [filter, setFilter] = useState("all");
  const tts = useSpeak();
  const [speakingId, setSpeakingId] = useState(null);

  const visible = filter === "all" ? queries : queries.filter((q) => (q.urgency || "routine") === filter);
  const counts = queries.reduce((acc, q) => ({ ...acc, [q.urgency || "routine"]: (acc[q.urgency || "routine"] || 0) + 1 }), {});

  const setStatus = async (id, status) => {
    try {
      await axios.patch(`${API_URL}/query/${id}/status`, { status });
      onChanged();
    } catch {
      notify(t("error"), "error");
    }
  };

  const remove = async (id) => {
    if (!window.confirm(t("confirmDelete"))) return;
    try {
      await axios.delete(`${API_URL}/query/${id}`);
      onChanged();
    } catch {
      notify(t("error"), "error");
    }
  };

  const listen = (q) => {
    if (tts.speaking && speakingId === q._id) {
      tts.stop();
      return setSpeakingId(null);
    }
    setSpeakingId(q._id);
    tts.speak(q.transcribedText, speechCode(q.language || "en"));
  };

  return (
    <section className="card">
      <div className="card-head">
        <span className="card-icon teal">📥</span>
        <div>
          <h2>{t("inboxTitle")}</h2>
          <p className="muted">{t("inboxSubtitle")}</p>
        </div>
      </div>

      <div className="filters" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            className={`filter ${filter === f ? "active" : ""} f-${f}`}
            onClick={() => setFilter(f)}
          >
            {f !== "all" && ICON[f]} {t(f)} <span>{f === "all" ? queries.length : counts[f] || 0}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="empty">{t("noQueries")}</p>
      ) : (
        <ul className="list">
          {visible.map((q) => {
            const urgency = q.urgency || "routine";
            const langLabel = LANGUAGES.find((l) => l.code === (q.language || "en"))?.label;
            const translated = q.translatedText && q.translatedText !== q.transcribedText;
            return (
              <li key={q._id} className={`query q-${urgency} ${q.status !== "Pending" ? "faded" : ""}`}>
                <div className="row between">
                  <strong>{q.patientName}</strong>
                  <div className="row tight">
                    <span className={`tag u-${urgency}`}>{ICON[urgency]} {t(urgency)}</span>
                    <span className="tag grey">{t(q.status)}</span>
                  </div>
                </div>

                <p className="quote" lang={q.language}>
                  <span className="lang-badge">{langLabel}</span> “{q.transcribedText}”
                </p>
                {translated && (
                  <p className="translation">
                    <span className="lang-badge en">{t("translation")}</span> {q.translatedText}
                  </p>
                )}
                {q.urgencyReason && (
                  <p className="muted small">
                    {q.urgencyReason}
                    {q.suggestedSpecialty && <> · <strong>{t("specialty")}:</strong> {q.suggestedSpecialty}</>}
                  </p>
                )}

                <div className="row between">
                  <span className="muted tiny">{new Date(q.createdAt).toLocaleString()}</span>
                  <div className="actions">
                    {tts.supported && (
                      <button className="btn small ghost" onClick={() => listen(q)} title={t("readAloud")}>
                        {tts.speaking && speakingId === q._id ? "⏹" : "🔊"}
                      </button>
                    )}
                    {q.status === "Pending" && (
                      <button className="btn small ghost" onClick={() => setStatus(q._id, "Reviewed")}>👁 {t("markReviewed")}</button>
                    )}
                    {q.status !== "Responded" && (
                      <button className="btn small green" onClick={() => setStatus(q._id, "Responded")}>✓ {t("markResponded")}</button>
                    )}
                    {q.status !== "Pending" && (
                      <button className="btn small ghost" onClick={() => setStatus(q._id, "Pending")}>↺ {t("reopen")}</button>
                    )}
                    <button className="btn small danger-ghost" onClick={() => remove(q._id)} title={t("delete")}>🗑</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";
import { API_URL } from "./config";
import { LANGUAGES, makeT } from "./i18n";
import VoiceIntake from "./components/VoiceIntake";
import ScheduleForm from "./components/ScheduleForm";
import PrecautionsAnalyzer from "./components/PrecautionsAnalyzer";
import AppointmentsList from "./components/AppointmentsList";
import QueryInbox from "./components/QueryInbox";

function savedLanguage() {
  try {
    const l = localStorage.getItem("mediconnect-lang");
    return LANGUAGES.some((x) => x.code === l) ? l : "en";
  } catch {
    return "en";
  }
}

export default function App() {
  const [lang, setLang] = useState(savedLanguage);
  const [appointments, setAppointments] = useState([]);
  const [queries, setQueries] = useState([]);
  const [status, setStatus] = useState("checking");
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(0);

  const t = useMemo(() => makeT(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("mediconnect-lang", lang);
    } catch {
      /* storage unavailable */
    }
  }, [lang]);

  const notify = useCallback((text, type = "ok") => {
    setToast({ text, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const refresh = useCallback(async () => {
    try {
      const [a, q] = await Promise.all([axios.get(`${API_URL}/all`), axios.get(`${API_URL}/queries`)]);
      setAppointments(a.data);
      setQueries(q.data);
      setNow(Date.now());
      setStatus("connected");
    } catch {
      setStatus("offline");
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const id = setInterval(refresh, 20000); // keep the doctor's inbox fresh
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [refresh]);

  const stats = [
    { label: t("statAppointments"), value: appointments.length, cls: "blue", icon: "🗓️" },
    {
      label: t("statUpcoming"),
      value: appointments.filter((a) => (a.status || "Scheduled") === "Scheduled" && new Date(a.appointmentDate).getTime() >= now).length,
      cls: "teal",
      icon: "⏰",
    },
    { label: t("statPending"), value: queries.filter((q) => q.status === "Pending").length, cls: "purple", icon: "💬" },
    { label: t("statUrgent"), value: queries.filter((q) => q.urgency === "urgent" && q.status !== "Responded").length, cls: "red", icon: "🚨" },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">⚕️</span>
          <div>
            <h1>MediConnect</h1>
            <p>{t("tagline")}</p>
          </div>
        </div>

        <div className="top-right">
          <div className="lang-switch" role="group" aria-label={t("language")}>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                className={lang === l.code ? "active" : ""}
                onClick={() => setLang(l.code)}
                aria-pressed={lang === l.code}
                title={l.label}
                lang={l.code}
              >
                <span className="lang-full">{l.label}</span>
                <span className="lang-short">{l.short}</span>
              </button>
            ))}
          </div>
          <span className={`status ${status}`}>
            <i /> {t(status === "connected" ? "connected" : status === "offline" ? "offline" : "checking")}
          </span>
        </div>
      </header>

      <main>
        <section className="stats">
          {stats.map((s) => (
            <div key={s.label} className={`stat ${s.cls}`}>
              <span className="stat-icon">{s.icon}</span>
              <div>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            </div>
          ))}
        </section>

        <div className="columns">
          <div className="col">
            <h2 className="col-title">🧑 {t("patientDesk")}</h2>
            <VoiceIntake t={t} lang={lang} onSaved={refresh} notify={notify} />
            <ScheduleForm t={t} onSaved={refresh} notify={notify} />
            <PrecautionsAnalyzer t={t} lang={lang} notify={notify} />
          </div>
          <div className="col">
            <h2 className="col-title">👨‍⚕️ {t("doctorDesk")}</h2>
            <QueryInbox t={t} queries={queries} onChanged={refresh} notify={notify} />
            <AppointmentsList t={t} lang={lang} appointments={appointments} onChanged={refresh} notify={notify} />
          </div>
        </div>
      </main>

      <footer className="footer">{t("disclaimer")}</footer>

      {toast && (
        <div key={toast.id} className={`toast ${toast.type}`} role="status">
          {toast.type === "error" ? "⚠️" : "✅"} {toast.text}
        </div>
      )}
    </div>
  );
}

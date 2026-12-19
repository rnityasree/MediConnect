import { useMemo, useState } from "react";
import axios from "axios";
import { API_URL } from "../config";

const STATUS_CLASS = { Scheduled: "blue", Completed: "green", Cancelled: "grey" };

export default function AppointmentsList({ t, lang, appointments, onChanged, notify }) {
  const [search, setSearch] = useState("");

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter((a) =>
      [a.patientId?.name, a.doctorName, a.patientId?.phoneNumber, ...(a.patientId?.medicalConditions || [])]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [appointments, search]);

  const setStatus = async (id, status) => {
    try {
      await axios.patch(`${API_URL}/${id}/status`, { status });
      onChanged();
    } catch {
      notify(t("error"), "error");
    }
  };

  const remove = async (id) => {
    if (!window.confirm(t("confirmDelete"))) return;
    try {
      await axios.delete(`${API_URL}/delete/${id}`);
      onChanged();
    } catch {
      notify(t("error"), "error");
    }
  };

  const locale = { en: "en-IN", hi: "hi-IN", te: "te-IN", kn: "kn-IN" }[lang];

  return (
    <section className="card">
      <div className="card-head">
        <span className="card-icon blue">📋</span>
        <h2>{t("appointmentsTitle")}</h2>
        <span className="count">{appointments.length}</span>
      </div>

      <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("search")} aria-label={t("search")} />

      {visible.length === 0 ? (
        <p className="empty">{t("noAppointments")}</p>
      ) : (
        <ul className="list">
          {visible.map((a) => {
            const status = a.status || "Scheduled";
            const when = new Date(a.appointmentDate);
            return (
              <li key={a._id} className={`item ${status === "Cancelled" ? "faded" : ""}`}>
                <div className="date-badge">
                  <strong>{when.toLocaleDateString(locale, { day: "numeric" })}</strong>
                  <span>{when.toLocaleDateString(locale, { month: "short" })}</span>
                </div>
                <div className="item-body">
                  <div className="row between">
                    <strong>{a.patientId?.name || "—"}</strong>
                    <span className={`tag ${STATUS_CLASS[status]}`}>{t(status)}</span>
                  </div>
                  <p className="muted small">
                    👨‍⚕️ {a.doctorName} · 🕒 {when.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })} · 📞 {a.patientId?.phoneNumber}
                  </p>
                  {a.patientId?.medicalConditions?.length > 0 && (
                    <div className="chips">
                      {a.patientId.medicalConditions.map((c) => (
                        <span key={c} className="chip">{c}</span>
                      ))}
                    </div>
                  )}
                  <div className="actions">
                    {status === "Scheduled" && (
                      <>
                        <button className="btn small green" onClick={() => setStatus(a._id, "Completed")}>✓ {t("markDone")}</button>
                        <button className="btn small ghost" onClick={() => setStatus(a._id, "Cancelled")}>{t("cancel")}</button>
                      </>
                    )}
                    {status !== "Scheduled" && (
                      <button className="btn small ghost" onClick={() => setStatus(a._id, "Scheduled")}>↺ {t("reschedule")}</button>
                    )}
                    <button className="btn small danger-ghost" onClick={() => remove(a._id)}>🗑 {t("delete")}</button>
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

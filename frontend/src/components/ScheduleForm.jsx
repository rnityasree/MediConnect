import { useState } from "react";
import axios from "axios";
import { API_URL } from "../config";

const empty = { name: "", phone: "", conditions: "", doctor: "", date: "" };

export default function ScheduleForm({ t, onSaved, notify }) {
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.doctor.trim()) return notify(t("required"), "error");
    setSaving(true);
    try {
      await axios.post(`${API_URL}/schedule`, {
        name: form.name,
        phoneNumber: form.phone,
        medicalConditions: form.conditions.split(",").map((c) => c.trim()).filter(Boolean),
        doctorName: form.doctor,
        appointmentDate: form.date ? new Date(form.date).toISOString() : new Date().toISOString(),
      });
      setForm(empty);
      notify(t("scheduled"));
      onSaved();
    } catch {
      notify(t("error"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <div className="card-head">
        <span className="card-icon blue">🗓️</span>
        <h2>{t("scheduleTitle")}</h2>
      </div>
      <form onSubmit={submit} className="grid2">
        <label className="field">
          <span>{t("patientName")} *</span>
          <input id="appt-name" value={form.name} onChange={set("name")} placeholder="Ravi Kumar" />
        </label>
        <label className="field">
          <span>{t("phone")} *</span>
          <input id="appt-phone" type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} placeholder="98xxxxxx10" />
        </label>
        <label className="field span2">
          <span>{t("conditions")}</span>
          <input id="appt-conditions" value={form.conditions} onChange={set("conditions")} placeholder={t("conditionsHint")} />
        </label>
        <label className="field">
          <span>{t("doctor")} *</span>
          <input id="appt-doctor" value={form.doctor} onChange={set("doctor")} placeholder="Dr. Sharma" />
        </label>
        <label className="field">
          <span>{t("dateTime")}</span>
          <input id="appt-date" type="datetime-local" value={form.date} onChange={set("date")} />
        </label>
        <button type="submit" className="btn blue span2" disabled={saving}>
          {saving ? t("saving") : t("saveRecord")}
        </button>
      </form>
    </section>
  );
}

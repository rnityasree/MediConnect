# ⚕️ MediConnect

> A multilingual clinic dashboard with **real voice-to-text**, **AI urgency triage** and **AI health precautions**, in **English, Hindi, Telugu and Kannada**.

MediConnect is a full-stack MERN app that streamlines patient–doctor interaction. A patient can **speak** their problem in their own language; the doctor instantly sees it **transcribed, translated into English and sorted by urgency**. Patients get simple, safe health guidance they can **read or listen to** in their language.

![MediConnect dashboard](docs/screenshots/dashboard-en.png)

---

## ✨ Features

| Feature | What it does |
| --- | --- |
| 🎙️ **Real voice-to-text intake** | Tap the mic and speak. Live transcription appears as you talk (Web Speech API), in English, Hindi, Telugu or Kannada. Text can be edited before sending. |
| 🌐 **4 languages** | One click switches the whole interface, voice recognition and AI answers between English, हिन्दी, తెలుగు and ಕನ್ನಡ. The choice is remembered. |
| 🚨 **AI urgency triage** | Every patient message is classified 🔴 Urgent / 🟡 Soon / 🟢 Routine with a reason and suggested specialty. Urgent cases show emergency numbers (108 / 112). |
| 🔤 **Auto-translation for doctors** | Messages in Hindi, Telugu or Kannada are shown with an English translation in the doctor's inbox. |
| 🩺 **AI Precautions Analyser** | Any condition (not a fixed list): precautions, risk factors, what you can do and when to see a doctor, written in the selected language with a medical disclaimer. Conditions can be spoken too. |
| 🔊 **Read aloud** | Precautions and patient messages can be read aloud in their language, helpful for elderly and low-literacy patients. |
| 👨‍⚕️ **Doctor actions** | Inbox sorted by urgency with filters; mark queries Reviewed / Responded; mark appointments Done / Cancelled / Restore; search; delete. |
| 📊 **Live dashboard** | Appointments, upcoming visits, pending queries and urgent cases at a glance; the inbox refreshes every 20 seconds. |
| 🛟 **Works without AI** | If no Gemini key is set (or the quota runs out), triage falls back to multilingual keyword rules and precautions to a built-in library, so the demo never breaks. |

| Hindi voice intake + triage | Mobile |
| --- | --- |
| ![Hindi](docs/screenshots/voice-hindi.png) | ![Mobile](docs/screenshots/mobile.png) |

---

## 🏗️ Architecture

```
React (Vite) ── Web Speech API (speech-to-text) + speechSynthesis (read aloud)
     │  REST (axios, VITE_API_URL)
     ▼
Node.js + Express ── Google Gemini (triage, translation, precautions; JSON mode)
     │                └─ offline fallback: keyword triage + precautions library
     ▼
MongoDB Atlas (Patients, Appointments, Queries)
```

## 🛠️ Tech Stack

- **Frontend:** React 19, Vite, Axios, Web Speech API, Speech Synthesis API, Noto Sans (Indic scripts)
- **Backend:** Node.js, Express 5, Mongoose
- **Database:** MongoDB Atlas
- **AI:** Google Gemini (`@google/genai`)
- **Hosting:** Vercel (frontend) + Render (backend)

## 📁 Structure

```text
MediConnect/
├── backend/
│   ├── models/          # Patient, Appointment, Query
│   ├── routes/          # appointments.js (appointments, queries, precautions)
│   ├── utils/           # gemini.js, medicalAI.js (triage, translation, precautions)
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/  # VoiceIntake, ScheduleForm, PrecautionsAnalyzer, QueryInbox, AppointmentsList
    │   ├── hooks/       # useSpeechRecognition, useSpeak
    │   ├── i18n.js      # all text in EN / HI / TE / KN
    │   ├── config.js    # backend URL
    │   └── App.jsx
    └── .env.example
```

## 🔌 API

Base: `/api/appointments`

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/schedule` | Create patient + appointment |
| `GET` | `/all` | All appointments (soonest first) |
| `PATCH` | `/:id/status` | `Scheduled` / `Completed` / `Cancelled` |
| `DELETE` | `/delete/:id` | Delete appointment and patient |
| `POST` | `/query` | Patient message `{ patientName, transcribedText, language }` → triage + translation |
| `GET` | `/queries` | Messages, urgent first |
| `PATCH` | `/query/:id/status` | `Pending` / `Reviewed` / `Responded` |
| `DELETE` | `/query/:id` | Delete message |
| `POST` | `/precautions` | `{ conditions: [], language }` → guidance in that language |

## 🚀 Run Locally

```bash
# Backend
cd backend
cp .env.example .env      # add MONGO_URI and (optionally) GEMINI_API_KEY
npm install
npm run dev               # http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173
```

> 🎙️ Voice input works in **Google Chrome and Microsoft Edge** (desktop and Android) and needs microphone permission. On `localhost` and on HTTPS sites (like Vercel) the browser allows the mic. Chrome processes speech using Google's servers; use demo data only.

## ☁️ Deploy

1. **MongoDB Atlas:** create a database user, allow network access from `0.0.0.0/0`, copy the connection string (end it with `/mediconnect`).
2. **Backend → Render:** New Web Service from this repo · Root Directory `backend` · Build `npm install` · Start `npm start` · Environment: `MONGO_URI`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-flash-lite-latest`.
3. **Frontend → Vercel:** Import this repo · Root Directory `frontend` · Framework Vite · Environment: `VITE_API_URL=https://<your-render-service>.onrender.com`.

## ⚠️ Disclaimer

MediConnect is a student project. It gives general information only and is **not** a substitute for professional medical advice. There is no login, so do not store real patient data in a public deployment. In an emergency, call **108 / 112**.

import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  // Form State Variables (Appointment Booking)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [conditions, setConditions] = useState('');
  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState('');

  // Voice Simulation State Variables
  const [voicePatient, setVoicePatient] = useState('');
  const [transcription, setTranscription] = useState('');
  const [activeQueries, setActiveQueries] = useState([]);

  // AI Precaution tool State Variables
  const [searchConditions, setSearchConditions] = useState('');
  const [aiOutput, setAiOutput] = useState(null);

  // Global Dashboard Dashboard Data State
  const [appointments, setAppointments] = useState([]);
  const [backendStatus, setBackendStatus] = useState('Checking...');

  // Backend API Base URL
  const API_URL = 'http://localhost:5000/api/appointments';

  // 1. Fetch data automatically on refresh
  const fetchDashboardData = async () => {
    try {
      const apptRes = await axios.get(`${API_URL}/all`);
      setAppointments(apptRes.data);
      
      const queryRes = await axios.get(`${API_URL}/queries`);
      setActiveQueries(queryRes.data);
      
      setBackendStatus('Connected to Local DB');
    } catch (err) {
      setBackendStatus('Backend Offline');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // 2. Handle Appointment Scheduling Form Submission
  const handleSchedule = async (e) => {
    e.preventDefault();
    const payload = {
      name,
      phoneNumber: phone,
      medicalConditions: conditions.split(',').map(c => c.trim()).filter(Boolean),
      doctorName: doctor,
      appointmentDate: date || new Date().toISOString()
    };

    try {
      await axios.post(`${API_URL}/schedule`, payload);
      alert('Appointment Scheduled Successfully!');
      setName(''); setPhone(''); setConditions(''); setDoctor(''); setDate('');
      fetchDashboardData();
    } catch (err) {
      alert('Error scheduling appointment');
    }
  };

  // 3. Handle Record Deletion
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to permanently delete this clinical record from the database?")) {
      try {
        await axios.delete(`${API_URL}/delete/${id}`);
        fetchDashboardData();
      } catch (err) {
        alert("Error deleting record");
      }
    }
  };

  // 4. Handle Voice Transcript Simulation Submission
  const handleVoiceSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/query`, {
        patientName: voicePatient,
        transcribedText: transcription
      });
      alert('Voice intake query logged successfully!');
      setVoicePatient('');
      setTranscription('');
      fetchDashboardData();
    } catch (err) {
      alert('Error logging transcription');
    }
  };

  // 5. Handle Fetching AI Precautions Toolkit
  const handleFetchPrecautions = async (e) => {
    e.preventDefault();
    const condArray = searchConditions.split(',').map(c => c.trim()).filter(Boolean);
    if (condArray.length === 0) return alert('Please enter at least one condition');

    try {
      const res = await axios.post(`${API_URL}/precautions`, { conditions: condArray });
      setAiOutput(res.data);
    } catch (err) {
      alert('Error retrieving AI analysis framework');
    }
  };

  return (
    <div style={{ fontFamily: 'Segoe UI, sans-serif', padding: '30px', backgroundColor: '#f5f7fb', minHeight: '100vh' }}>
      
      {/* GLOBAL HEADER HEADER */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', borderBottom: '2px solid #e0e6ed', paddingBottom: '15px' }}>
        <h1 style={{ color: '#1e293b', margin: 0 }}>⚕️ MediConnect Central Dashboard</h1>
        <span style={{ padding: '6px 12px', borderRadius: '20px', fontSize: '14px', fontWeight: 'bold', backgroundColor: backendStatus.includes('Connected') ? '#d1fae5' : '#fee2e2', color: backendStatus.includes('Connected') ? '#065f46' : '#991b1b' }}>
          {backendStatus}
        </span>
      </header>

      {/* DASHBOARD GRID CONTAINER */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        
        {/* ================= LEFT COLUMN: INPUT INTERFACES ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* FEATURE 1 & 2: CALENDAR SCHEDULER FORM */}
          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <h2 style={{ color: '#2563eb', marginTop: 0, marginBottom: '20px' }}>🗓️ Schedule New Appointment</h2>
            <form onSubmit={handleSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <label>
                <strong>Patient Name:</strong>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              </label>
              <label>
                <strong>Phone Number:</strong>
                <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              </label>
              <label>
                <strong>Medical Conditions (comma separated):</strong>
                <input type="text" value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="e.g., Asthma, High Blood Pressure" style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              </label>
              <label>
                <strong>Assign Doctor:</strong>
                <input type="text" value={doctor} onChange={(e) => setDoctor(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              </label>
              <label>
                <strong>Date & Time:</strong>
                <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              </label>
              <button type="submit" style={{ backgroundColor: '#2563eb', color: '#fff', padding: '12px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px', marginTop: '10px' }}>
                Save Clinical Record
              </button>
            </form>
          </div>

          {/* FEATURE 3: VOICE TO TEXT SIMULATION INTAKE */}
          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <h2 style={{ color: '#0d9488', marginTop: 0, marginBottom: '20px' }}>🎙️ Voice-to-Text Patient Intake</h2>
            <form onSubmit={handleVoiceSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <label>
                <strong>Patient Submitting Inquiry:</strong>
                <input type="text" value={voicePatient} onChange={(e) => setVoicePatient(e.target.value)} placeholder="Jane Doe" required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              </label>
              <label>
                <strong>Transcribed Voice Input:</strong>
                <textarea value={transcription} onChange={(e) => setTranscription(e.target.value)} placeholder="Simulate speech to text input here..." required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #cbd5e1', height: '80px', resize: 'vertical' }} />
              </label>
              <button type="submit" style={{ backgroundColor: '#0d9488', color: '#fff', padding: '12px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' }}>
                Transmit Voice Query
              </button>
            </form>
          </div>

          {/* FEATURE 4: AI CLINICAL SMART RISK PROFILE TOOL */}
          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <h2 style={{ color: '#7c3aed', marginTop: 0, marginBottom: '20px' }}>🤖 AI Precautions Analyser</h2>
            <form onSubmit={handleFetchPrecautions} style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <input type="text" value={searchConditions} onChange={(e) => setSearchConditions(e.target.value)} placeholder="Enter conditions (e.g., Asthma)" style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ backgroundColor: '#7c3aed', color: '#fff', padding: '10px 20px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                Analyse
              </button>
            </form>
            {aiOutput && (
              <div style={{ border: '1px dashed #7c3aed', padding: '15px', borderRadius: '8px', backgroundColor: '#faf5ff', fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div><strong style={{ color: '#6d28d9' }}>⚠️ Tailored Precautions:</strong> {aiOutput.aiPrecautionSummary}</div>
                <div><strong style={{ color: '#6d28d9' }}>📊 Target Risk Factors:</strong> {aiOutput.associatedRiskFactors}</div>
                <div><strong style={{ color: '#6d28d9' }}>📋 Preventative Measures:</strong> {aiOutput.recommendedMeasures}</div>
              </div>
            )}
          </div>

        </div>

        {/* ================= RIGHT COLUMN: OUTPUT DATA FEEDS ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* PORTAL VIEW 1: REVIEWS & CALENDAR APPOINTMENTS LIST */}
          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <h2 style={{ color: '#334155', marginTop: 0, marginBottom: '20px' }}>📑 Active Clinical Schedules</h2>
            {appointments.length === 0 ? (
              <p style={{ color: '#64748b' }}>No upcoming appointments found in database.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {appointments.map((appt) => (
                  <div key={appt._id} style={{ border: '1px solid #e2e8f0', padding: '15px', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', color: '#1e293b' }}>
                      <span>👤 {appt.patientId?.name || 'Unknown Patient'}</span>
                      <span style={{ color: '#2563eb' }}>👨‍⚕️ {appt.doctorName}</span>
                    </div>
                    <div style={{ fontSize: '14px', color: '#64748b', marginTop: '5px' }}>
                      📞 {appt.patientId?.phoneNumber} | 📅 {new Date(appt.appointmentDate).toLocaleString()}
                    </div>
                    {appt.patientId?.medicalConditions?.length > 0 && (
                      <div style={{ marginTop: '10px' }}>
                        {appt.patientId.medicalConditions.map((c, i) => (
                          <span key={i} style={{ backgroundColor: '#e2e8f0', color: '#334155', fontSize: '12px', padding: '3px 8px', borderRadius: '4px', marginRight: '5px' }}>
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                    <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
                      <button onClick={() => handleDelete(appt._id)} style={{ backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        🗑️ Delete Record
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PORTAL VIEW 2: VOICE COMM INBOX LIST */}
          <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <h2 style={{ color: '#334155', marginTop: 0, marginBottom: '20px' }}>📥 Transcribed Patient Communication Inbox</h2>
            {activeQueries.length === 0 ? (
              <p style={{ color: '#64748b' }}>Communication channel is clean. No active incoming text queries.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {activeQueries.map((query) => (
                  <div key={query._id} style={{ border: '1px solid #e2e8f0', padding: '15px', borderRadius: '8px', backgroundColor: '#f0fdfa' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', color: '#0f766e', marginBottom: '5px' }}>
                      <span>👤 Patient: {query.patientName}</span>
                      <span style={{ fontSize: '12px', backgroundColor: '#ccfbf1', padding: '2px 8px', borderRadius: '10px' }}>{query.status}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '14px', color: '#334155', fontStyle: 'italic' }}>
                      "{query.transcribedText}"
                    </p>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px', textAlign: 'right' }}>
                      Logged: {new Date(query.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}

export default App;
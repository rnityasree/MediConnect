const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Query = require('../models/Query');
const { triageQuery, getPrecautions, LANGUAGES } = require('../utils/medicalAI');

const cleanLang = (code) => (LANGUAGES[code] ? code : 'en');

// =====================================================================
// APPOINTMENTS
// =====================================================================

// POST /api/appointments/schedule: create a patient + appointment
router.post('/schedule', async (req, res) => {
  try {
    const { name, phoneNumber, medicalConditions, doctorName, appointmentDate } = req.body;

    if (!name?.trim() || !phoneNumber?.trim() || !doctorName?.trim()) {
      return res.status(400).json({ error: 'Patient name, phone number and doctor are required.' });
    }

    const savedPatient = await new Patient({
      name: name.trim(),
      phoneNumber: phoneNumber.trim(),
      medicalConditions: Array.isArray(medicalConditions) ? medicalConditions : []
    }).save();

    const savedAppointment = await new Appointment({
      patientId: savedPatient._id,
      doctorName: doctorName.trim(),
      appointmentDate: appointmentDate || new Date()
    }).save();

    res.status(201).json({
      message: 'Appointment scheduled successfully!',
      patient: savedPatient,
      appointment: savedAppointment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/appointments/all: all appointments, soonest first
router.get('/all', async (req, res) => {
  try {
    const appointments = await Appointment.find().populate('patientId').sort({ appointmentDate: 1 });
    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/appointments/delete/:id: delete an appointment and its patient record
router.delete('/delete/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    await Patient.findByIdAndDelete(appointment.patientId);
    await Appointment.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: 'Clinical record deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================================
// VOICE QUERIES (patient inbox for the doctor)
// =====================================================================

// POST /api/appointments/query: patient voice query → AI triage + English translation
router.post('/query', async (req, res) => {
  try {
    const { patientName, transcribedText } = req.body;
    const language = cleanLang(req.body.language);

    if (!patientName?.trim() || !transcribedText?.trim()) {
      return res.status(400).json({ error: 'Patient name and message are required.' });
    }

    const triage = await triageQuery(transcribedText.trim(), language);

    const savedQuery = await new Query({
      patientName: patientName.trim(),
      transcribedText: transcribedText.trim(),
      language,
      ...triage
    }).save();

    res.status(201).json({ message: 'Patient voice inquiry submitted successfully!', query: savedQuery });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/appointments/queries: urgent first, then newest
router.get('/queries', async (req, res) => {
  try {
    const order = { urgent: 0, soon: 1, routine: 2 };
    const queries = await Query.find().sort({ createdAt: -1 }).lean();
    queries.sort((a, b) => (order[a.urgency] ?? 2) - (order[b.urgency] ?? 2));
    res.status(200).json(queries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/appointments/query/:id/status: doctor marks Pending / Reviewed / Responded
router.patch('/query/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Reviewed', 'Responded'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const query = await Query.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!query) return res.status(404).json({ error: 'Query not found' });
    res.json(query);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/appointments/query/:id
router.delete('/query/:id', async (req, res) => {
  try {
    await Query.findByIdAndDelete(req.params.id);
    res.json({ message: 'Query deleted.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================================
// AI PRECAUTIONS ANALYSER
// =====================================================================

// POST /api/appointments/precautions  { conditions: [], language }
router.post('/precautions', async (req, res) => {
  try {
    const { conditions } = req.body;
    const language = cleanLang(req.body.language);

    if (!Array.isArray(conditions) || conditions.length === 0) {
      return res.status(400).json({ error: 'Please provide at least one medical condition.' });
    }

    const result = await getPrecautions(conditions.slice(0, 5).map(String), language);
    res.status(200).json({ targetConditions: conditions, language, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================================
// APPOINTMENT STATUS (keep after the /query routes)
// =====================================================================

// PATCH /api/appointments/:id/status: Scheduled / Completed / Cancelled
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Scheduled', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const appt = await Appointment.findByIdAndUpdate(req.params.id, { status }, { new: true }).populate('patientId');
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    res.json(appt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

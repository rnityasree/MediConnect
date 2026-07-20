const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');

// Create a Patient and Appointment
router.post('/schedule', async (req, res) => {
  try {
    const { name, phoneNumber, medicalConditions, doctorName, appointmentDate } = req.body;

    const newPatient = new Patient({
      name,
      phoneNumber,
      medicalConditions
    });
    const savedPatient = await newPatient.save();

    const newAppointment = new Appointment({
      patientId: savedPatient._id,
      doctorName,
      appointmentDate
    });
    const savedAppointment = await newAppointment.save();

    res.status(201).json({
      message: "Appointment scheduled successfully!",
      patient: savedPatient,
      appointment: savedAppointment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all appointments
router.get('/all', async (req, res) => {
  try {
    const appointments = await Appointment.find().populate('patientId');
    res.status(200).json(appointments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Import the fresh Query model at the top or use it inline
const Query = require('../models/Query');

// 3. ROUTE: Submit a new voice-transcribed query from a patient
// POST http://localhost:5000/api/appointments/query
router.post('/query', async (req, res) => {
  try {
    const { patientName, transcribedText } = req.body;

    const newQuery = new Query({
      patientName,
      transcribedText
    });

    const savedQuery = await newQuery.save();
    res.status(201).json({
      message: "Patient voice inquiry submitted successfully!",
      query: savedQuery
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. ROUTE: Get all pending patient queries (For the Doctor Dashboard View)
// GET http://localhost:5000/api/appointments/queries
router.get('/queries', async (req, res) => {
  try {
    const queries = await Query.find().sort({ createdAt: -1 }); // Shows newest items first
    res.status(200).json(queries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// 5. ROUTE: Fetch tailored health precautions based on a patient's specific conditions
// POST http://localhost:5000/api/appointments/precautions
router.post('/precautions', async (req, res) => {
  try {
    const { conditions } = req.body;

    if (!conditions || !Array.isArray(conditions) || conditions.length === 0) {
      return res.status(400).json({ error: "Please provide an array of medical conditions." });
    }

    // PRODUCTION BLUEPRINT: This is exactly how you connect to the official OpenAI SDK
    /*
    const { OpenAI } = require('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: `Provide medical precautions for: ${conditions.join(', ')}` }],
    });
    const aiResponse = completion.choices[0].message.content;
    */

    // INTELLIGENT RUNTIME FALLBACK: Generates smart, tailored medical text instantly offline
    const smartPrecautionEngine = {
      "asthma": {
        precautions: "Keep your rescue inhaler with you at all times. Avoid known environmental triggers like dust, pollen, or heavy smoke.",
        riskFactors: "Cold air exposure, intense cardio exercises without pre-medication, and sudden respiratory infections.",
        measures: "Monitor your peak flow rates daily. Stay updated on annual flu vaccinations to prevent acute secondary complications."
      },
      "high blood pressure": {
        precautions: "Maintain a strict low-sodium dietary regimen (dash diet). Limit intake of processed foods and caffeine.",
        riskFactors: "High chronic stress profiles, sedentary lifestyle patterns, and inconsistent medication compliance.",
        measures: "Log your blood pressure readings twice daily (morning and evening). Limit alcohol consumption and prioritize regular physical activity."
      }
    };

    // Combine responses for any conditions found in the incoming request array
    let tailoredPrecautions = [];
    let tailoredRisks = [];
    let tailoredMeasures = [];

    conditions.forEach(cond => {
      const lowerCond = cond.toLowerCase().trim();
      if (smartPrecautionEngine[lowerCond]) {
        tailoredPrecautions.push(`${cond}: ${smartPrecautionEngine[lowerCond].precautions}`);
        tailoredRisks.push(`${cond}: ${smartPrecautionEngine[lowerCond].riskFactors}`);
        tailoredMeasures.push(`${cond}: ${smartPrecautionEngine[lowerCond].measures}`);
      }
    });

    // Fallback if the user enters a custom condition not in our local development dictionary
    if (tailoredPrecautions.length === 0) {
      tailoredPrecautions.push("Consult your primary care physician for custom guidance relative to this specific condition profile.");
      tailoredRisks.push("Unmonitored self-treatment parameters without a verified baseline clinical assessment.");
      tailoredMeasures.push("Schedule a comprehensive routine screening to map out targeted preventative steps.");
    }

    res.status(200).json({
      targetConditions: conditions,
      aiPrecautionSummary: tailoredPrecautions.join(" "),
      associatedRiskFactors: tailoredRisks.join(" "),
      recommendedMeasures: tailoredMeasures.join(" ")
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// 6. ROUTE: Delete an appointment and its associated patient record
// DELETE http://localhost:5000/api/appointments/delete/:id
router.delete('/delete/:id', async (req, res) => {
  try {
    const appointmentId = req.params.id;

    // 1. Find the appointment first to grab the patientId
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // 2. Delete the associated patient record
    await Patient.findByIdAndDelete(appointment.patientId);

    // 3. Delete the appointment record itself
    await Appointment.findByIdAndDelete(appointmentId);

    res.status(200).json({ message: "Clinical record deleted successfully from local DB!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
module.exports = router;
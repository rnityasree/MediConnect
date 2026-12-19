const mongoose = require('mongoose');

const QuerySchema = new mongoose.Schema({
  patientName: {
    type: String,
    required: true,
    trim: true
  },
  // What the patient said, in their own language (from voice-to-text or typing)
  transcribedText: {
    type: String,
    required: true
  },
  // Language the patient spoke in: en, hi, te, kn
  language: {
    type: String,
    default: 'en'
  },
  // English translation for the doctor (same as transcribedText when already English)
  translatedText: {
    type: String,
    default: ''
  },
  // AI urgency triage
  urgency: {
    type: String,
    enum: ['urgent', 'soon', 'routine'],
    default: 'routine'
  },
  urgencyReason: {
    type: String,
    default: ''
  },
  suggestedSpecialty: {
    type: String,
    default: ''
  },
  triagedBy: {
    type: String,
    enum: ['ai', 'keywords'],
    default: 'keywords'
  },
  status: {
    type: String,
    enum: ['Pending', 'Reviewed', 'Responded'],
    default: 'Pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Query', QuerySchema);

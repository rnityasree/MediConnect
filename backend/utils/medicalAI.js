// AI helpers for MediConnect. Every function works without Gemini too (keyword / dictionary fallback),
// so the app never breaks during a demo if the API key is missing or the quota runs out.
const { askGeminiJSON, hasGemini } = require("./gemini");

const LANGUAGES = { en: "English", hi: "Hindi", te: "Telugu", kn: "Kannada" };
const langName = (code) => LANGUAGES[code] || "English";

// ---------------------------------------------------------------------------
// 1. Urgency triage + English translation of a patient's voice query
// ---------------------------------------------------------------------------
const URGENT_WORDS = [
  // English
  "chest pain", "heart attack", "can't breathe", "cannot breathe", "difficulty breathing", "shortness of breath",
  "unconscious", "fainted", "passed out", "seizure", "stroke", "severe bleeding", "bleeding heavily",
  "suicide", "poison", "overdose", "paralysis", "slurred speech",
  // Hindi
  "सीने में दर्द", "छाती में दर्द", "सांस नहीं", "सांस लेने में", "बेहोश", "दौरा", "बहुत खून", "लकवा",
  // Telugu
  "ఛాతీ నొప్పి", "శ్వాస తీసుకోవడం", "ఊపిరి", "స్పృహ", "మూర్ఛ", "రక్తస్రావం", "పక్షవాతం",
  // Kannada
  "ಎದೆ ನೋವು", "ಉಸಿರಾಟ", "ಉಸಿರು", "ಪ್ರಜ್ಞೆ", "ಮೂರ್ಛೆ", "ರಕ್ತಸ್ರಾವ", "ಪಾರ್ಶ್ವವಾಯು",
];
const SOON_WORDS = [
  "fever", "vomit", "pain", "infection", "swelling", "dizzy", "dizziness", "rash", "diarrhea", "cough", "headache", "injury",
  "बुखार", "उल्टी", "दर्द", "सूजन", "चक्कर", "खांसी", "दस्त",
  "జ్వరం", "వాంతి", "నొప్పి", "వాపు", "తలతిరుగుడు", "దగ్గు", "విరేచనాలు",
  "ಜ್ವರ", "ವಾಂತಿ", "ನೋವು", "ಊತ", "ತಲೆತಿರುಗುವಿಕೆ", "ಕೆಮ್ಮು", "ಅತಿಸಾರ",
];

function keywordTriage(text) {
  const t = String(text || "").toLowerCase();
  const urgentHit = URGENT_WORDS.find((w) => t.includes(w.toLowerCase()));
  if (urgentHit) return { urgency: "urgent", urgencyReason: `Mentions "${urgentHit}", which may need immediate attention.` };
  const soonHit = SOON_WORDS.find((w) => t.includes(w.toLowerCase()));
  if (soonHit) return { urgency: "soon", urgencyReason: `Mentions "${soonHit}". Should be seen within 24–48 hours.` };
  return { urgency: "routine", urgencyReason: "No warning signs detected in the message." };
}

async function triageQuery(text, language = "en") {
  if (hasGemini()) {
    try {
      const ai = await askGeminiJSON(`
You are a careful triage assistant for a clinic dashboard. A patient left this message (language: ${langName(language)}):

"""${String(text).slice(0, 2000)}"""

1. Translate it into clear English for the doctor (if it is already English, lightly clean it up).
2. Classify urgency:
   - "urgent": possible emergency (chest pain, breathing difficulty, stroke signs, heavy bleeding, unconsciousness, suicidal thoughts, severe allergic reaction)
   - "soon": should be seen within 24–48 hours
   - "routine": general questions, follow-ups, mild symptoms
   When unsure between two levels, choose the more urgent one.
3. Give a one-sentence reason and the most relevant medical specialty.

Return JSON: { "translatedText": "...", "urgency": "urgent|soon|routine", "urgencyReason": "...", "suggestedSpecialty": "..." }`, { temperature: 0.1 });

      if (["urgent", "soon", "routine"].includes(ai.urgency)) {
        // Safety net: never downgrade something the keyword check calls urgent
        const kw = keywordTriage(text);
        const urgency = kw.urgency === "urgent" ? "urgent" : ai.urgency;
        return {
          translatedText: String(ai.translatedText || text),
          urgency,
          urgencyReason: urgency !== ai.urgency ? kw.urgencyReason : String(ai.urgencyReason || ""),
          suggestedSpecialty: String(ai.suggestedSpecialty || ""),
          triagedBy: "ai",
        };
      }
    } catch (err) {
      console.error("Triage AI fallback:", err.message);
    }
  }
  return {
    translatedText: language === "en" ? text : "",
    suggestedSpecialty: "",
    triagedBy: "keywords",
    ...keywordTriage(text),
  };
}

// ---------------------------------------------------------------------------
// 2. Precautions analyser: any condition, answered in the patient's language
// ---------------------------------------------------------------------------
const FALLBACK_LIBRARY = {
  asthma: {
    precautions: ["Keep your rescue inhaler with you at all times.", "Avoid triggers like dust, pollen and smoke."],
    riskFactors: ["Cold air exposure", "Intense exercise without pre-medication", "Respiratory infections"],
    measures: ["Monitor peak flow daily.", "Get your annual flu vaccination."],
  },
  "high blood pressure": {
    precautions: ["Follow a low-salt diet.", "Limit processed food and caffeine."],
    riskFactors: ["Chronic stress", "Sedentary lifestyle", "Missing medication doses"],
    measures: ["Check your blood pressure morning and evening.", "Exercise regularly and limit alcohol."],
  },
  diabetes: {
    precautions: ["Check blood sugar as advised by your doctor.", "Avoid sugary drinks and refined carbohydrates."],
    riskFactors: ["Irregular meals", "Physical inactivity", "Foot injuries that go unnoticed"],
    measures: ["Walk 30 minutes a day.", "Inspect your feet daily and get yearly eye check-ups."],
  },
};

function fallbackPrecautions(conditions) {
  const out = { precautions: [], riskFactors: [], measures: [] };
  conditions.forEach((c) => {
    const entry = FALLBACK_LIBRARY[c.toLowerCase().trim()];
    if (entry) {
      out.precautions.push(...entry.precautions.map((p) => `${c}: ${p}`));
      out.riskFactors.push(...entry.riskFactors.map((r) => `${c}: ${r}`));
      out.measures.push(...entry.measures.map((m) => `${c}: ${m}`));
    }
  });
  if (!out.precautions.length) {
    out.precautions.push("Consult your doctor for guidance specific to this condition.");
    out.riskFactors.push("Self-treatment without a proper clinical assessment.");
    out.measures.push("Book a routine check-up to plan preventive steps.");
  }
  return {
    ...out,
    whenToSeeDoctor: "See a doctor if symptoms get worse, are new, or don't improve.",
    disclaimer: "This is general information, not medical advice. Always follow your doctor's guidance.",
  };
}

async function getPrecautions(conditions, language = "en") {
  if (hasGemini()) {
    try {
      const ai = await askGeminiJSON(`
You are a careful health educator writing for patients in India. Write ALL text in ${langName(language)}${language === "en" ? "" : ` (use ${langName(language)} script)`}.
Conditions: ${conditions.join(", ")}

Give practical, safe, general guidance. No diagnoses, no medicine names or doses.
Use simple words a non-medical person understands. 3–5 short items per list.

Return JSON:
{
  "precautions": ["..."],
  "riskFactors": ["..."],
  "measures": ["..."],
  "whenToSeeDoctor": "one sentence about warning signs that need a doctor",
  "disclaimer": "one sentence: this is general information, not medical advice"
}`, { temperature: 0.3 });
      if (Array.isArray(ai.precautions) && ai.precautions.length) {
        return { ...ai, generatedBy: "ai" };
      }
    } catch (err) {
      console.error("Precautions AI fallback:", err.message);
    }
  }
  return { ...fallbackPrecautions(conditions), generatedBy: "library" };
}

module.exports = { triageQuery, keywordTriage, getPrecautions, LANGUAGES };

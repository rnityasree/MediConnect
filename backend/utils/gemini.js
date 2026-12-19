// Shared Gemini helper. Forces JSON answers and parses them safely.
// If GEMINI_API_KEY is missing, callers fall back to non-AI logic.
const { GoogleGenAI } = require("@google/genai");

let client = null;

const hasGemini = () => Boolean(process.env.GEMINI_API_KEY);

function getClient() {
  if (!hasGemini()) throw new Error("GEMINI_API_KEY is not set");
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

function parseJSON(text) {
  const cleaned = (text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.search(/[[{]/);
    const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("AI returned invalid JSON");
  }
}

async function askGeminiJSON(prompt, { temperature = 0.4 } = {}) {
  const ai = getClient();
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
        contents: prompt,
        config: { responseMimeType: "application/json", temperature },
      });
      return parseJSON(response.text);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

module.exports = { askGeminiJSON, hasGemini, parseJSON };

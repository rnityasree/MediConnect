// Backend address. On Vercel set VITE_API_URL to your Render URL, e.g. https://mediconnect-api.onrender.com
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

export const API_BASE = BASE;
export const API_URL = `${BASE}/api/appointments`;

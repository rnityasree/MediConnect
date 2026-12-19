const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Connect to MongoDB
if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is missing. Add it to backend/.env (or your host\'s environment settings).');
}
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected successfully!'))
  .catch(err => console.error('MongoDB connection error:', err.message));

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'MediConnect Backend API is running',
    ai: process.env.GEMINI_API_KEY ? 'gemini' : 'offline-fallback',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Routes
const appointmentRoutes = require('./routes/appointments');
app.use('/api/appointments', appointmentRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.originalUrl}` }));

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

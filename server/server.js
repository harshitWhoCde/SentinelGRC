require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const { seedDatabase } = require('./seed/seedControls');
const controlRoutes = require('./routes/controlRoutes');
const targetRoutes = require('./routes/targetRoutes');
const scanRoutes = require('./routes/scanRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : null;

app.use(
  corsOrigins && corsOrigins.length > 0
    ? cors({ origin: corsOrigins })
    : cors()
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'operational',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    },
    message: 'SentinelGRC API is operational'
  });
});

app.use('/api/controls', controlRoutes);
app.use('/api/targets', targetRoutes);
app.use('/api/scans', scanRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    data: null,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`SentinelGRC API server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start SentinelGRC server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };

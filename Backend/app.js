const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const errorMiddleware = require('./middleware/errorMiddleware');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const metricRoutes = require('./routes/metricRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/metrics', metricRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(errorMiddleware);

module.exports = app;

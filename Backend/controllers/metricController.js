const { validationResult } = require('express-validator');
const Metric = require('../models/Metric');

async function ingestMetric(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }

  const { method, endpoint, statusCode, responseTime, timestamp } = req.body;
  const metric = await Metric.create({
    projectId: req.project._id,
    method,
    endpoint,
    statusCode,
    responseTime,
    ...(timestamp ? { timestamp: new Date(timestamp) } : {}),
  });

  return res.status(201).json({
    message: 'Metric recorded successfully',
    metricId: metric.id,
  });
}

module.exports = { ingestMetric };

const express = require('express');
const { body } = require('express-validator');
const apiKeyMiddleware = require('../middleware/apiKeyMiddleware');
const metricController = require('../controllers/metricController');

const router = express.Router();

router.post(
  '/ingest',
  apiKeyMiddleware,
  [
    body('method').isString().withMessage('Method is required').trim().notEmpty(),
    body('endpoint').isString().withMessage('Endpoint is required').trim().notEmpty(),
    body('statusCode').isInt({ min: 100, max: 599 }).withMessage('Status code must be a valid HTTP status code').toInt(),
    body('responseTime').isFloat({ min: 0 }).withMessage('Response time must be non-negative').toFloat(),
    body('timestamp').optional().isISO8601().withMessage('Timestamp must be a valid date'),
  ],
  metricController.ingestMetric
);

module.exports = router;

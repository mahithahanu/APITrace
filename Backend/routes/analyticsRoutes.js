const express = require('express');
const { query } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const analyticsController = require('../controllers/analyticsController');

const router = express.Router();

router.use(authMiddleware);

router.get('/:projectId/overview', analyticsController.overview);
router.get('/:projectId/endpoints', analyticsController.endpoints);
router.get('/:projectId/recent', analyticsController.recent);
router.get(
  '/:projectId/errors',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100').toInt(),
  ],
  analyticsController.errors
);
router.get(
  '/:projectId/timeline',
  [
    query('period')
      .optional()
      .isIn(['24h', '7d', '30d'])
      .withMessage('Period must be 24h, 7d, or 30d'),
  ],
  analyticsController.timeline
);

module.exports = router;

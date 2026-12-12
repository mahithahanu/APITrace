const express = require('express');
const { body } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const projectController = require('../controllers/projectController');

const router = express.Router();

router.use(authMiddleware);

router.post(
  '/',
  [
    body('name')
      .isString()
      .withMessage('Project name is required')
      .trim()
      .notEmpty()
      .withMessage('Project name is required'),
  ],
  projectController.createProject
);

router.get('/', projectController.listProjects);
router.get('/:id', projectController.getProject);
router.delete('/:id', projectController.deleteProject);
router.post('/:id/regenerate-key', projectController.regenerateApiKey);

module.exports = router;

const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const analyticsService = require('../services/analyticsService');

function sendValidationErrors(req, res) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return false;
  }

  res.status(400).json({
    error: 'Validation failed',
    details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
  });
  return true;
}

async function getOwnedProject(req, res) {
  if (!mongoose.isValidObjectId(req.params.projectId)) {
    res.status(404).json({ error: 'Project not found' });
    return null;
  }

  const project = await Project.exists({
    _id: req.params.projectId,
    userId: req.user.id,
  });

  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return null;
  }

  return new mongoose.Types.ObjectId(req.params.projectId);
}

async function overview(req, res) {
  const projectId = await getOwnedProject(req, res);
  if (!projectId) return;

  const data = await analyticsService.getOverview(projectId);
  return res.status(200).json({ projectId: projectId.toString(), ...data });
}

async function endpoints(req, res) {
  const projectId = await getOwnedProject(req, res);
  if (!projectId) return;

  const data = await analyticsService.getEndpointStats(projectId);
  return res.status(200).json({ projectId: projectId.toString(), endpoints: data });
}

async function errors(req, res) {
  if (sendValidationErrors(req, res)) return;

  const projectId = await getOwnedProject(req, res);
  if (!projectId) return;

  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 20;
  const data = await analyticsService.getErrors(projectId, page, limit);
  return res.status(200).json({ projectId: projectId.toString(), ...data });
}

async function recent(req, res) {
  const projectId = await getOwnedProject(req, res);
  if (!projectId) return;

  const activities = await analyticsService.getRecentMetrics(projectId);
  return res.status(200).json({ projectId: projectId.toString(), activities });
}

async function timeline(req, res) {
  if (sendValidationErrors(req, res)) return;

  const projectId = await getOwnedProject(req, res);
  if (!projectId) return;

  const period = req.query.period || '24h';
  const data = await analyticsService.getTimeline(projectId, period);
  return res.status(200).json({
    projectId: projectId.toString(),
    period,
    timeline: data,
  });
}

module.exports = { overview, endpoints, errors, recent, timeline };

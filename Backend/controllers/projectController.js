const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const generateApiKey = require('../utils/generateApiKey');

function safeProject(project) {
  return {
    id: project.id,
    name: project.name,
    createdAt: project.createdAt,
  };
}

async function createProject(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }

  const { apiKey, apiKeyHash } = generateApiKey();
  const project = await Project.create({
    name: req.body.name,
    userId: req.user.id,
    apiKeyHash,
  });

  return res.status(201).json({
    message: 'Project created. Copy this API key now; it will not be shown again.',
    project: safeProject(project),
    apiKey,
  });
}

async function listProjects(req, res) {
  const projects = await Project.find({ userId: req.user.id })
    .select('_id name createdAt')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    projects: projects.map(safeProject),
  });
}

async function getProject(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const project = await Project.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).select('_id name createdAt');

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  return res.status(200).json({ project: safeProject(project) });
}

async function deleteProject(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const project = await Project.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  return res.status(200).json({ message: 'Project deleted successfully' });
}

async function regenerateApiKey(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const project = await Project.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const { apiKey, apiKeyHash } = generateApiKey();
  project.apiKeyHash = apiKeyHash;
  await project.save();

  return res.status(200).json({
    message: 'API key regenerated. Copy this API key now; it will not be shown again.',
    project: safeProject(project),
    apiKey,
  });
}

module.exports = {
  createProject,
  listProjects,
  getProject,
  deleteProject,
  regenerateApiKey,
};

import { asyncHandler } from '../utils/asyncHandler.js';
import * as projectService from '../services/project.service.js';

/** GET /api/projects - 200 { projects } */
export const list = asyncHandler(async (req, res) => {
  const projects = await projectService.listProjects(req.userId);
  res.json({ projects });
});

/** POST /api/projects - 201 { project } */
export const create = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.userId, req.body);
  res.status(201).json({ project });
});

/** GET /api/projects/:id - 200 { project, recentReviews } */
export const getById = asyncHandler(async (req, res) => {
  const project = await projectService.getOwnedProject(req.userId, req.params.id);
  const recentReviews = await projectService.recentReviewsForProject(req.userId, project._id);
  res.json({ project, recentReviews });
});

/** PUT /api/projects/:id - 200 { project } */
export const update = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(req.userId, req.params.id, req.body);
  res.json({ project });
});

/** DELETE /api/projects/:id - 204 (also deletes its reviews) */
export const remove = asyncHandler(async (req, res) => {
  await projectService.deleteProject(req.userId, req.params.id);
  res.status(204).end();
});

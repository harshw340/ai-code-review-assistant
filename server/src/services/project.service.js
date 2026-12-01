import { Project } from '../models/Project.js';
import { Review } from '../models/Review.js';
import { notFound } from '../utils/ApiError.js';

/**
 * Loads a project and enforces ownership. Returns 404 (not 403) when the
 * project exists but belongs to another user, to avoid leaking existence.
 */
export async function getOwnedProject(userId, projectId) {
  const project = await Project.findOne({ _id: projectId, userId });
  if (!project) throw notFound('Project not found');
  return project;
}

export async function listProjects(userId) {
  return Project.find({ userId }).sort({ createdAt: -1 }).lean();
}

export async function createProject(userId, { name, description, defaultLanguage }) {
  return Project.create({ userId, name, description, defaultLanguage });
}

export async function updateProject(userId, projectId, updates) {
  const project = await getOwnedProject(userId, projectId);
  Object.assign(project, updates);
  await project.save();
  return project;
}

/**
 * Deleting a project also deletes all of its reviews (LLD 3.2).
 */
export async function deleteProject(userId, projectId) {
  const project = await getOwnedProject(userId, projectId);
  await Review.deleteMany({ projectId: project._id });
  await project.deleteOne();
}

export async function recentReviewsForProject(userId, projectId, limit = 5) {
  return Review.find({ userId, projectId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('language score createdAt')
    .lean();
}

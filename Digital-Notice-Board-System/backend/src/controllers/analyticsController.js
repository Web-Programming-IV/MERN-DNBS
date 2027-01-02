import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  getCategoryAnalytics,
  getDashboardAnalytics,
  getDepartmentAnalytics,
  getNoticeIndexes,
  getPriorityAnalytics,
  getRecentActivity,
} from '../services/analyticsService.js';

export const getAnalyticsDashboard = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics(req.validatedQuery || {});
  res.json({
    success: true,
    data,
  });
});

export const getDepartmentStats = asyncHandler(async (req, res) => {
  const data = await getDepartmentAnalytics(req.validatedQuery || {});
  res.json({
    success: true,
    count: data.length,
    pipeline: ['$match', '$addFields', '$group', '$project', '$sort'],
    data,
  });
});

export const getPriorityStats = asyncHandler(async (req, res) => {
  const data = await getPriorityAnalytics(req.validatedQuery || {});
  res.json({
    success: true,
    count: data.length,
    pipeline: ['$match', '$addFields', '$group', '$project', '$sort'],
    data,
  });
});

export const getCategoryStats = asyncHandler(async (req, res) => {
  const data = await getCategoryAnalytics(req.validatedQuery || {});
  res.json({
    success: true,
    count: data.length,
    pipeline: ['$match', '$addFields', '$group', '$project', '$sort'],
    data,
  });
});

export const getRecentNoticeActivity = asyncHandler(async (req, res) => {
  const limit = req.validatedQuery?.limit || req.validatedQuery?.recentLimit || 8;
  const data = await getRecentActivity(req.validatedQuery || {}, limit);
  res.json({
    success: true,
    count: data.length,
    pipeline: ['$match', '$sort', '$limit', '$lookup', '$unwind', '$project'],
    data,
  });
});

export const getIndexes = asyncHandler(async (_req, res) => {
  const data = await getNoticeIndexes();
  res.json({
    success: true,
    count: data.length,
    data,
  });
});

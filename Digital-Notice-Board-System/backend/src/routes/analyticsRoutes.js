import { Router } from 'express';
import {
  getAnalyticsDashboard,
  getCategoryStats,
  getDepartmentStats,
  getIndexes,
  getPriorityStats,
  getRecentNoticeActivity,
} from '../controllers/analyticsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validateAdvancedQuery } from '../middleware/validateMiddleware.js';

const router = Router();

// All analytics endpoints are strictly Admin-only and require active MongoDB connection
router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', validateAdvancedQuery, getAnalyticsDashboard);
router.get('/departments', validateAdvancedQuery, getDepartmentStats);
router.get('/priorities', validateAdvancedQuery, getPriorityStats);
router.get('/categories', validateAdvancedQuery, getCategoryStats);
router.get('/recent', validateAdvancedQuery, getRecentNoticeActivity);
router.get('/indexes', getIndexes);

export default router;

import { Router } from 'express';
import {
  addNotice,
  editNotice,
  getAdvancedNotices,
  getMetadata,
  getNotice,
  getNotices,
  getNoticeStats,
  getPublicNotices,
  removeNotice,
} from '../controllers/noticeController.js';
import { requireAuth, requireDatabase, requireRole } from '../middleware/authMiddleware.js';
import { validateAdvancedQuery, validateNoticeBody } from '../middleware/validateMiddleware.js';

const router = Router();

// Static dropdown options
router.get('/meta', getMetadata);

// Public preview of active campus-wide announcements
router.get('/public', requireDatabase, getPublicNotices);

// Protected role-aware routes (Admin sees all; Student sees Active + All/My Dept)
router.use(requireAuth);

router.get('/', getNotices);
router.get('/advanced', validateAdvancedQuery, getAdvancedNotices);
router.get('/stats', getNoticeStats);
router.get('/:id', getNotice);

// Admin-only mutations
router.post('/', requireRole('admin'), validateNoticeBody(false), addNotice);
router.put('/:id', requireRole('admin'), validateNoticeBody(true), editNotice);
router.delete('/:id', requireRole('admin'), removeNotice);

export default router;

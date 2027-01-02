import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  createNotice,
  deleteNotice,
  getNoticeByIdForUser,
  getNoticeStatsForUser,
  listNoticesForUser,
  listPublicNotices,
  updateNotice,
} from '../services/noticeService.js';
import { listAdvancedNoticesForUser } from '../services/analyticsService.js';
import { NOTICE_CATEGORIES, NOTICE_PRIORITIES, NOTICE_STATUSES } from '../models/Notice.js';
import { DEPARTMENTS, STUDENT_DEPARTMENTS } from '../models/User.js';
import { emitNoticeCreated, emitNoticeDeleted, emitNoticeUpdated } from '../socket/socketServer.js';

export const getMetadata = (_req, res) => {
  res.json({
    success: true,
    data: {
      categories: NOTICE_CATEGORIES,
      departments: DEPARTMENTS,
      studentDepartments: STUDENT_DEPARTMENTS,
      priorities: NOTICE_PRIORITIES,
      statuses: NOTICE_STATUSES,
    },
  });
};

export const getPublicNotices = asyncHandler(async (req, res) => {
  const notices = await listPublicNotices(req.query.limit);
  res.json({
    success: true,
    count: notices.length,
    data: notices,
  });
});

export const getNotices = asyncHandler(async (req, res) => {
  const notices = await listNoticesForUser(req.user, req.query);
  res.json({
    success: true,
    count: notices.length,
    data: notices,
  });
});

export const getAdvancedNotices = asyncHandler(async (req, res) => {
  const result = await listAdvancedNoticesForUser(req.user, req.validatedQuery || {});
  res.json({
    success: true,
    count: result.items.length,
    pagination: result.pagination,
    sort: result.sort,
    filters: result.filters,
    pipelineStages: result.pipelineStages,
    data: result.items,
  });
});

export const getNoticeStats = asyncHandler(async (req, res) => {
  const stats = await getNoticeStatsForUser(req.user);
  res.json({
    success: true,
    data: stats,
  });
});

export const getNotice = asyncHandler(async (req, res) => {
  const notice = await getNoticeByIdForUser(req.params.id, req.user);
  res.json({
    success: true,
    data: notice,
  });
});

export const addNotice = asyncHandler(async (req, res) => {
  const notice = await createNotice(req.validatedNotice, req.user);
  emitNoticeCreated(notice, req.user);
  res.status(201).json({
    success: true,
    message: notice.status === 'Draft' ? 'Notice saved as draft.' : 'Notice published successfully.',
    data: notice,
  });
});

export const editNotice = asyncHandler(async (req, res) => {
  const { previous, updated } = await updateNotice(req.params.id, req.validatedNotice, {
    includePrevious: true,
  });
  emitNoticeUpdated(previous, updated, req.user);
  res.json({
    success: true,
    message: 'Notice updated successfully.',
    data: updated,
  });
});

export const removeNotice = asyncHandler(async (req, res) => {
  const deleted = await deleteNotice(req.params.id);
  emitNoticeDeleted(deleted, req.user);
  res.json({
    success: true,
    message: 'Notice deleted successfully.',
  });
});

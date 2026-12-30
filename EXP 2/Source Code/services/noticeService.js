import mongoose from 'mongoose';
import Notice, { NOTICE_CATEGORIES, NOTICE_PRIORITIES } from '../models/Notice.js';
import { DEPARTMENTS } from '../models/User.js';
import { AppError } from '../middleware/errorMiddleware.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function activeClause(now = new Date()) {
  return {
    status: 'Published',
    publishAt: { $lte: now },
    expiresAt: { $gt: now },
  };
}

function buildSearchClause(search) {
  const trimmed = String(search || '').trim();
  if (!trimmed) return null;
  const regex = new RegExp(escapeRegex(trimmed), 'i');
  return [{ title: regex }, { description: regex }, { department: regex }, { category: regex }];
}

export async function listPublicNotices(limit = 6) {
  const now = new Date();
  const filter = { ...activeClause(now), department: 'All Departments' };
  const notices = await Notice.find(filter)
    .sort({ pinned: -1, publishAt: -1 })
    .limit(Math.min(Math.max(Number(limit) || 6, 1), 12))
    .populate('createdBy', 'name department');
  return notices;
}

export async function listNoticesForUser(user, query = {}) {
  const now = new Date();
  const andConditions = [];

  if (user.role === 'student') {
    andConditions.push(activeClause(now));
    if (query.scope === 'my-dept') {
      andConditions.push({ department: user.department });
    } else if (query.scope === 'campus') {
      andConditions.push({ department: 'All Departments' });
    } else {
      andConditions.push({ department: { $in: ['All Departments', user.department] } });
    }
  } else {
    // Admin full lifecycle & department filters
    if (query.department && DEPARTMENTS.includes(query.department)) {
      andConditions.push({ department: query.department });
    }
    if (query.lifecycle === 'Active') {
      andConditions.push(activeClause(now));
    } else if (query.lifecycle === 'Scheduled') {
      andConditions.push({ status: 'Published', publishAt: { $gt: now } });
    } else if (query.lifecycle === 'Expired') {
      andConditions.push({ status: 'Published', expiresAt: { $lte: now } });
    } else if (query.lifecycle === 'Draft') {
      andConditions.push({ status: 'Draft' });
    } else if (query.status && ['Draft', 'Published'].includes(query.status)) {
      andConditions.push({ status: query.status });
    }
  }

  if (query.category && NOTICE_CATEGORIES.includes(query.category)) {
    andConditions.push({ category: query.category });
  }
  if (query.priority && NOTICE_PRIORITIES.includes(query.priority)) {
    andConditions.push({ priority: query.priority });
  }

  const searchOr = buildSearchClause(query.search);
  if (searchOr) {
    andConditions.push({ $or: searchOr });
  }

  const filter = andConditions.length ? { $and: andConditions } : {};

  let sortSpec = { pinned: -1, publishAt: -1, createdAt: -1 };
  if (query.sort === 'oldest') {
    sortSpec = { pinned: -1, publishAt: 1, createdAt: 1 };
  } else if (query.sort === 'expiry') {
    sortSpec = { expiresAt: 1, pinned: -1 };
  } else if (query.sort === 'title') {
    sortSpec = { title: 1 };
  }

  let notices = await Notice.find(filter)
    .sort(sortSpec)
    .populate('createdBy', 'name department');

  if (query.sort === 'priority') {
    const rank = { Urgent: 3, Important: 2, Normal: 1 };
    notices = [...notices].sort((a, b) => {
      const diff = (rank[b.priority] || 0) - (rank[a.priority] || 0);
      if (diff !== 0) return diff;
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return new Date(b.publishAt) - new Date(a.publishAt);
    });
  }

  return notices;
}

export async function getNoticeStatsForUser(user) {
  const now = new Date();

  if (user.role === 'student') {
    const baseVisible = {
      ...activeClause(now),
      department: { $in: ['All Departments', user.department] },
    };
    const [visible, myDepartment, academic, examination, events, urgent] = await Promise.all([
      Notice.countDocuments(baseVisible),
      Notice.countDocuments({ ...activeClause(now), department: user.department }),
      Notice.countDocuments({ ...baseVisible, category: 'Academic' }),
      Notice.countDocuments({ ...baseVisible, category: 'Examination' }),
      Notice.countDocuments({ ...baseVisible, category: 'Events' }),
      Notice.countDocuments({ ...baseVisible, priority: 'Urgent' }),
    ]);
    return { visible, myDepartment, academic, examination, events, urgent };
  }

  const [total, active, scheduled, expired, draft, urgent] = await Promise.all([
    Notice.countDocuments(),
    Notice.countDocuments(activeClause(now)),
    Notice.countDocuments({ status: 'Published', publishAt: { $gt: now } }),
    Notice.countDocuments({ status: 'Published', expiresAt: { $lte: now } }),
    Notice.countDocuments({ status: 'Draft' }),
    Notice.countDocuments({ ...activeClause(now), priority: 'Urgent' }),
  ]);
  return { total, active, scheduled, expired, draft, urgent };
}

export async function getNoticeByIdForUser(id, user) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid notice ID.', 400, { code: 'INVALID_ID' });
  }
  const notice = await Notice.findById(id).populate('createdBy', 'name email department');
  if (!notice) {
    throw new AppError('Notice not found.', 404, { code: 'NOT_FOUND' });
  }

  if (user.role === 'student') {
    const now = new Date();
    const isActive =
      notice.status === 'Published' && notice.publishAt <= now && notice.expiresAt > now;
    const isRelevantDept =
      notice.department === 'All Departments' || notice.department === user.department;
    if (!isActive || !isRelevantDept) {
      throw new AppError('This notice is not available for your account.', 403, {
        code: 'FORBIDDEN',
      });
    }
  }

  return notice;
}

export async function createNotice(data, adminUser) {
  const notice = await Notice.create({ ...data, createdBy: adminUser._id });
  return notice.populate('createdBy', 'name department');
}

export async function updateNotice(id, data, options = {}) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid notice ID.', 400, { code: 'INVALID_ID' });
  }
  const notice = await Notice.findById(id);
  if (!notice) {
    throw new AppError('Notice not found.', 404, { code: 'NOT_FOUND' });
  }

  const previous = notice.toJSON();
  Object.assign(notice, data);
  await notice.save();
  const updated = await notice.populate('createdBy', 'name department');
  if (options.includePrevious) {
    return { previous, updated };
  }
  return updated;
}

export async function deleteNotice(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid notice ID.', 400, { code: 'INVALID_ID' });
  }
  const notice = await Notice.findByIdAndDelete(id);
  if (!notice) {
    throw new AppError('Notice not found.', 404, { code: 'NOT_FOUND' });
  }
  return notice;
}

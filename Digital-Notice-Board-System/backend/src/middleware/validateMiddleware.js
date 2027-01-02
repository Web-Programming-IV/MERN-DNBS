import { AppError } from './errorMiddleware.js';
import { DEPARTMENTS, STUDENT_DEPARTMENTS } from '../models/User.js';
import { NOTICE_CATEGORIES, NOTICE_PRIORITIES, NOTICE_STATUSES } from '../models/Notice.js';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function validatePassword(password) {
  const value = String(password || '');
  const errors = [];
  if (value.length < 8) errors.push('at least 8 characters');
  if (!/[A-Z]/.test(value)) errors.push('one uppercase letter');
  if (!/[a-z]/.test(value)) errors.push('one lowercase letter');
  if (!/\d/.test(value)) errors.push('one number');
  return errors;
}

export function validateStudentRegister(req, _res, next) {
  const errors = {};
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const department = String(req.body.department || '').trim();
  const registerNumber = String(req.body.registerNumber || '').trim().toUpperCase();

  if (name.length < 2) errors.name = 'Full name must be at least 2 characters.';
  if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
  if (!STUDENT_DEPARTMENTS.includes(department)) {
    errors.department = 'Select your department.';
  }
  const pwMissing = validatePassword(password);
  if (pwMissing.length > 0) {
    errors.password = `Password must contain ${pwMissing.join(', ')}.`;
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    errors.password = 'Password cannot exceed 72 UTF-8 bytes.';
  }
  if (registerNumber && registerNumber.length > 30) {
    errors.registerNumber = 'Register number cannot exceed 30 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return next(
      new AppError('Please fix the highlighted registration errors.', 400, {
        code: 'VALIDATION_ERROR',
        errors,
      })
    );
  }

  req.validated = { name, email, password, department, registerNumber };
  next();
}

export function validateLoginBody(req, _res, next) {
  const errors = {};
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';

  if (Object.keys(errors).length > 0) {
    return next(
      new AppError('Enter a valid email and password.', 400, {
        code: 'VALIDATION_ERROR',
        errors,
      })
    );
  }

  req.validated = { email, password };
  next();
}

export function validateNoticeBody(isUpdate = false) {
  return (req, _res, next) => {
    const errors = {};
    const data = {};

    const has = (k) => req.body[k] !== undefined;

    if (!isUpdate || has('title')) {
      const title = String(req.body.title || '').trim();
      if (title.length < 3) errors.title = 'Notice title must be at least 3 characters.';
      else if (title.length > 140) errors.title = 'Notice title cannot exceed 140 characters.';
      else data.title = title;
    }

    if (!isUpdate || has('description')) {
      const description = String(req.body.description || '').trim();
      if (description.length < 5) errors.description = 'Notice details must be at least 5 characters.';
      else if (description.length > 10000) errors.description = 'Notice details cannot exceed 10000 characters.';
      else data.description = description;
    }

    if (!isUpdate || has('category')) {
      const category = String(req.body.category || '').trim();
      if (!NOTICE_CATEGORIES.includes(category)) errors.category = 'Choose a valid notice category.';
      else data.category = category;
    }

    if (!isUpdate || has('department')) {
      const department = String(req.body.department || '').trim();
      if (!DEPARTMENTS.includes(department)) errors.department = 'Choose a valid target department.';
      else data.department = department;
    }

    if (has('priority')) {
      const priority = String(req.body.priority || '').trim();
      if (!NOTICE_PRIORITIES.includes(priority)) errors.priority = 'Choose Normal, Important, or Urgent priority.';
      else data.priority = priority;
    }

    if (has('status')) {
      const status = String(req.body.status || '').trim();
      if (!NOTICE_STATUSES.includes(status)) errors.status = 'Status must be Draft or Published.';
      else data.status = status;
    }

    if (has('pinned')) {
      data.pinned = Boolean(req.body.pinned);
    }

    if (!isUpdate || has('publishAt')) {
      const d = new Date(req.body.publishAt);
      if (Number.isNaN(d.getTime())) errors.publishAt = 'Enter a valid publishing date and time.';
      else data.publishAt = d;
    }

    if (!isUpdate || has('expiresAt')) {
      const d = new Date(req.body.expiresAt);
      if (Number.isNaN(d.getTime())) errors.expiresAt = 'Enter a valid expiry date and time.';
      else data.expiresAt = d;
    }

    if (data.publishAt && data.expiresAt && data.expiresAt <= data.publishAt) {
      errors.expiresAt = 'Expiry date must be later than the publishing date.';
    }

    if (Object.keys(errors).length > 0) {
      return next(
        new AppError('Please fix the highlighted notice errors.', 400, {
          code: 'VALIDATION_ERROR',
          errors,
        })
      );
    }

    req.validatedNotice = data;
    next();
  };
}

const ALLOWED_SORTS = ['newest', 'oldest', 'priority', 'category', 'department', 'expiry', 'title'];
const ALLOWED_LIFECYCLES = ['Active', 'Scheduled', 'Expired', 'Draft'];
const ALLOWED_SCOPES = ['all', 'my-dept', 'campus'];
const ALLOWED_DATE_FIELDS = ['publishAt', 'expiresAt', 'createdAt'];

function parseDateParam(raw, isEndOfDay = false) {
  if (!raw) return null;
  const str = String(raw).trim();
  if (!str) return null;
  // Support bare YYYY-MM-DD gracefully as start/end of UTC day
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(str);
  const parsed = new Date(isDateOnly ? `${str}T${isEndOfDay ? '23:59:59.999' : '00:00:00.000'}Z` : str);
  if (Number.isNaN(parsed.getTime())) return 'INVALID';
  return parsed;
}

export function validateAdvancedQuery(req, _res, next) {
  const errors = {};
  const q = {};

  if (req.query.search !== undefined) {
    const s = String(req.query.search).trim();
    if (s.length > 100) errors.search = 'Search query cannot exceed 100 characters.';
    else if (s) q.search = s;
  }

  if (req.query.category) {
    const cat = String(req.query.category).trim();
    if (!NOTICE_CATEGORIES.includes(cat)) errors.category = 'Invalid category filter.';
    else q.category = cat;
  }

  if (req.query.department) {
    const dept = String(req.query.department).trim();
    if (!DEPARTMENTS.includes(dept)) errors.department = 'Invalid department filter.';
    else q.department = dept;
  }

  if (req.query.priority) {
    const prio = String(req.query.priority).trim();
    if (!NOTICE_PRIORITIES.includes(prio)) errors.priority = 'Invalid priority filter.';
    else q.priority = prio;
  }

  if (req.query.lifecycle) {
    const lc = String(req.query.lifecycle).trim();
    if (!ALLOWED_LIFECYCLES.includes(lc)) errors.lifecycle = 'Invalid lifecycle status filter.';
    else q.lifecycle = lc;
  }

  if (req.query.status) {
    const st = String(req.query.status).trim();
    if (!NOTICE_STATUSES.includes(st)) errors.status = 'Invalid status filter.';
    else q.status = st;
  }

  if (req.query.scope) {
    const sc = String(req.query.scope).trim();
    if (!ALLOWED_SCOPES.includes(sc)) errors.scope = 'Invalid scope filter.';
    else q.scope = sc;
  }

  if (req.query.pinned !== undefined && req.query.pinned !== '') {
    if (req.query.pinned === 'true' || req.query.pinned === '1') q.pinned = true;
    else if (req.query.pinned === 'false' || req.query.pinned === '0') q.pinned = false;
    else errors.pinned = 'Pinned filter must be true or false.';
  }

  if (req.query.sort) {
    const s = String(req.query.sort).trim();
    if (!ALLOWED_SORTS.includes(s)) errors.sort = `Sort must be one of: ${ALLOWED_SORTS.join(', ')}.`;
    else q.sort = s;
  }

  if (req.query.dateField) {
    const df = String(req.query.dateField).trim();
    if (!ALLOWED_DATE_FIELDS.includes(df)) errors.dateField = `dateField must be one of: ${ALLOWED_DATE_FIELDS.join(', ')}.`;
    else q.dateField = df;
  }

  const startDate = parseDateParam(req.query.startDate, false);
  const endDate = parseDateParam(req.query.endDate, true);
  if (startDate === 'INVALID') errors.startDate = 'Invalid startDate format. Use ISO date or YYYY-MM-DD.';
  else if (startDate) q.startDate = startDate;
  if (endDate === 'INVALID') errors.endDate = 'Invalid endDate format. Use ISO date or YYYY-MM-DD.';
  else if (endDate) q.endDate = endDate;
  if (q.startDate && q.endDate && q.endDate < q.startDate) {
    errors.endDate = 'endDate must be on or after startDate.';
  }

  if (req.query.page !== undefined && req.query.page !== '') {
    const p = Number(req.query.page);
    if (!Number.isInteger(p) || p < 1 || p > 10000) errors.page = 'page must be a positive integer.';
    else q.page = p;
  }

  if (req.query.limit !== undefined && req.query.limit !== '') {
    const l = Number(req.query.limit);
    if (!Number.isInteger(l) || l < 1 || l > 50) errors.limit = 'limit must be an integer between 1 and 50.';
    else q.limit = l;
  }

  if (req.query.recentLimit !== undefined && req.query.recentLimit !== '') {
    const rl = Number(req.query.recentLimit);
    if (!Number.isInteger(rl) || rl < 1 || rl > 25) errors.recentLimit = 'recentLimit must be an integer between 1 and 25.';
    else q.recentLimit = rl;
  }

  if (Object.keys(errors).length > 0) {
    return next(
      new AppError('Invalid query parameters provided.', 400, {
        code: 'INVALID_QUERY',
        errors,
      })
    );
  }

  req.validatedQuery = q;
  next();
}

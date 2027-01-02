import Notice, { NOTICE_CATEGORIES, NOTICE_PRIORITIES } from '../models/Notice.js';
import { DEPARTMENTS } from '../models/User.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildLifecycleExpr(now) {
  return {
    $cond: [
      { $eq: ['$status', 'Draft'] },
      'Draft',
      {
        $cond: [
          { $gt: ['$publishAt', now] },
          'Scheduled',
          {
            $cond: [{ $lte: ['$expiresAt', now] }, 'Expired', 'Active'],
          },
        ],
      },
    ],
  };
}

function buildPriorityRankExpr() {
  return {
    $switch: {
      branches: [
        { case: { $eq: ['$priority', 'Urgent'] }, then: 3 },
        { case: { $eq: ['$priority', 'Important'] }, then: 2 },
      ],
      default: 1,
    },
  };
}

function buildDateRangeMatch(startDate, endDate, field = 'publishAt') {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) range.$gte = startDate;
  if (endDate) range.$lte = endDate;
  return { [field]: range };
}

function buildAdminMatch(query = {}, now = new Date()) {
  const andConditions = [];

  if (query.department && DEPARTMENTS.includes(query.department)) {
    andConditions.push({ department: query.department });
  }
  if (query.category && NOTICE_CATEGORIES.includes(query.category)) {
    andConditions.push({ category: query.category });
  }
  if (query.priority && NOTICE_PRIORITIES.includes(query.priority)) {
    andConditions.push({ priority: query.priority });
  }
  if (query.lifecycle === 'Active') {
    andConditions.push({ status: 'Published', publishAt: { $lte: now }, expiresAt: { $gt: now } });
  } else if (query.lifecycle === 'Scheduled') {
    andConditions.push({ status: 'Published', publishAt: { $gt: now } });
  } else if (query.lifecycle === 'Expired') {
    andConditions.push({ status: 'Published', expiresAt: { $lte: now } });
  } else if (query.lifecycle === 'Draft') {
    andConditions.push({ status: 'Draft' });
  } else if (query.status && ['Draft', 'Published'].includes(query.status)) {
    andConditions.push({ status: query.status });
  }

  const dateMatch = buildDateRangeMatch(query.startDate, query.endDate, query.dateField || 'publishAt');
  if (dateMatch) andConditions.push(dateMatch);

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    andConditions.push({
      $or: [{ title: regex }, { description: regex }, { department: regex }, { category: regex }],
    });
  }

  return andConditions.length ? { $and: andConditions } : {};
}

function buildSortStage(sortKey = 'newest') {
  switch (sortKey) {
    case 'oldest':
      return { publishAt: 1, createdAt: 1 };
    case 'priority':
      return { priorityRank: -1, pinned: -1, publishAt: -1 };
    case 'category':
      return { category: 1, publishAt: -1 };
    case 'department':
      return { department: 1, publishAt: -1 };
    case 'expiry':
      return { expiresAt: 1, pinned: -1 };
    case 'title':
      return { title: 1 };
    case 'newest':
    default:
      return { pinned: -1, publishAt: -1, createdAt: -1 };
  }
}

/**
 * Department-wise aggregation pipeline ($match -> $group -> $project -> $sort)
 */
export async function getDepartmentAnalytics(filters = {}) {
  const now = new Date();
  const match = buildAdminMatch(filters, now);

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        lifecycleState: buildLifecycleExpr(now),
      },
    },
    {
      $group: {
        _id: '$department',
        total: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
        expired: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Expired'] }, 1, 0] } },
        scheduled: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Scheduled'] }, 1, 0] } },
        draft: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Draft'] }, 1, 0] } },
        urgent: { $sum: { $cond: [{ $eq: ['$priority', 'Urgent'] }, 1, 0] } },
        important: { $sum: { $cond: [{ $eq: ['$priority', 'Important'] }, 1, 0] } },
        normal: { $sum: { $cond: [{ $eq: ['$priority', 'Normal'] }, 1, 0] } },
        pinned: { $sum: { $cond: ['$pinned', 1, 0] } },
        latestNoticeAt: { $max: '$publishAt' },
      },
    },
    {
      $project: {
        _id: 0,
        department: '$_id',
        total: 1,
        active: 1,
        expired: 1,
        scheduled: 1,
        draft: 1,
        urgent: 1,
        important: 1,
        normal: 1,
        pinned: 1,
        latestNoticeAt: 1,
      },
    },
    { $sort: { total: -1, active: -1, department: 1 } },
  ];

  const rows = await Notice.aggregate(pipeline);
  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

  return rows.map((row) => ({
    ...row,
    percentage: grandTotal > 0 ? Number(((row.total / grandTotal) * 100).toFixed(1)) : 0,
  }));
}

/**
 * Priority-wise aggregation pipeline ($match -> $group -> $project -> $sort)
 */
export async function getPriorityAnalytics(filters = {}) {
  const now = new Date();
  const match = buildAdminMatch(filters, now);

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        lifecycleState: buildLifecycleExpr(now),
      },
    },
    {
      $group: {
        _id: '$priority',
        total: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
        expired: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Expired'] }, 1, 0] } },
        scheduled: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Scheduled'] }, 1, 0] } },
        draft: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Draft'] }, 1, 0] } },
        pinned: { $sum: { $cond: ['$pinned', 1, 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        priority: '$_id',
        total: 1,
        active: 1,
        expired: 1,
        scheduled: 1,
        draft: 1,
        pinned: 1,
        sortRank: {
          $switch: {
            branches: [
              { case: { $eq: ['$_id', 'Urgent'] }, then: 1 },
              { case: { $eq: ['$_id', 'Important'] }, then: 2 },
            ],
            default: 3,
          },
        },
      },
    },
    { $sort: { sortRank: 1 } },
    { $project: { sortRank: 0 } },
  ];

  const rawRows = await Notice.aggregate(pipeline);
  const grandTotal = rawRows.reduce((sum, r) => sum + r.total, 0);
  const byPriority = new Map(rawRows.map((r) => [r.priority, r]));

  return ['Urgent', 'Important', 'Normal'].map((level) => {
    const row = byPriority.get(level) || {
      priority: level,
      total: 0,
      active: 0,
      expired: 0,
      scheduled: 0,
      draft: 0,
      pinned: 0,
    };
    return {
      ...row,
      percentage: grandTotal > 0 ? Number(((row.total / grandTotal) * 100).toFixed(1)) : 0,
    };
  });
}

/**
 * Category-wise aggregation pipeline ($match -> $group -> $project -> $sort)
 */
export async function getCategoryAnalytics(filters = {}) {
  const now = new Date();
  const match = buildAdminMatch(filters, now);

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        lifecycleState: buildLifecycleExpr(now),
      },
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
        expired: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Expired'] }, 1, 0] } },
        scheduled: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Scheduled'] }, 1, 0] } },
        draft: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Draft'] }, 1, 0] } },
        urgent: { $sum: { $cond: [{ $eq: ['$priority', 'Urgent'] }, 1, 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        category: '$_id',
        total: 1,
        active: 1,
        expired: 1,
        scheduled: 1,
        draft: 1,
        urgent: 1,
      },
    },
    { $sort: { total: -1, category: 1 } },
  ];

  const rows = await Notice.aggregate(pipeline);
  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

  return rows.map((row) => ({
    ...row,
    percentage: grandTotal > 0 ? Number(((row.total / grandTotal) * 100).toFixed(1)) : 0,
  }));
}

/**
 * Recent notice activity with author join ($match -> $sort -> $limit -> $lookup -> $project)
 */
export async function getRecentActivity(filters = {}, limit = 8) {
  const now = new Date();
  const match = buildAdminMatch(filters, now);
  const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 25);

  const pipeline = [
    { $match: match },
    { $sort: { createdAt: -1, publishAt: -1 } },
    { $limit: safeLimit },
    {
      $lookup: {
        from: 'users',
        localField: 'createdBy',
        foreignField: '_id',
        pipeline: [
          {
            $project: {
              _id: 1,
              name: 1,
              department: 1,
              role: 1,
            },
          },
        ],
        as: 'author',
      },
    },
    {
      $unwind: {
        path: '$author',
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 1,
        title: 1,
        category: 1,
        department: 1,
        priority: 1,
        status: 1,
        pinned: 1,
        publishAt: 1,
        expiresAt: 1,
        createdAt: 1,
        updatedAt: 1,
        lifecycleState: buildLifecycleExpr(now),
        authorName: { $ifNull: ['$author.name', 'Campus Administration'] },
        authorDepartment: { $ifNull: ['$author.department', 'All Departments'] },
      },
    },
  ];

  return Notice.aggregate(pipeline);
}

/**
 * Complete dashboard analytics powered by a single MongoDB $facet aggregation
 * demonstrating $match, $group, $sort, $project, $lookup, and $limit.
 */
export async function getDashboardAnalytics(filters = {}) {
  const now = new Date();
  const match = buildAdminMatch(filters, now);
  const recentLimit = Math.min(Math.max(Number(filters.recentLimit) || 8, 1), 25);

  const [facetResult] = await Notice.aggregate([
    { $match: match },
    {
      $addFields: {
        lifecycleState: buildLifecycleExpr(now),
      },
    },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
              scheduled: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Scheduled'] }, 1, 0] } },
              expired: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Expired'] }, 1, 0] } },
              draft: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Draft'] }, 1, 0] } },
              pinned: { $sum: { $cond: ['$pinned', 1, 0] } },
              urgent: { $sum: { $cond: [{ $eq: ['$priority', 'Urgent'] }, 1, 0] } },
              urgentActive: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$lifecycleState', 'Active'] },
                        { $eq: ['$priority', 'Urgent'] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              departmentsCovered: { $addToSet: '$department' },
              categoriesCovered: { $addToSet: '$category' },
            },
          },
          {
            $project: {
              _id: 0,
              total: 1,
              active: 1,
              scheduled: 1,
              expired: 1,
              draft: 1,
              pinned: 1,
              urgent: 1,
              urgentActive: 1,
              departmentsCount: { $size: '$departmentsCovered' },
              categoriesCount: { $size: '$categoriesCovered' },
            },
          },
        ],
        byDepartment: [
          {
            $group: {
              _id: '$department',
              total: { $sum: 1 },
              active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
              expired: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Expired'] }, 1, 0] } },
              scheduled: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Scheduled'] }, 1, 0] } },
              draft: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Draft'] }, 1, 0] } },
              urgent: { $sum: { $cond: [{ $eq: ['$priority', 'Urgent'] }, 1, 0] } },
              pinned: { $sum: { $cond: ['$pinned', 1, 0] } },
              latestNoticeAt: { $max: '$publishAt' },
            },
          },
          {
            $project: {
              _id: 0,
              department: '$_id',
              total: 1,
              active: 1,
              expired: 1,
              scheduled: 1,
              draft: 1,
              urgent: 1,
              pinned: 1,
              latestNoticeAt: 1,
            },
          },
          { $sort: { total: -1, active: -1, department: 1 } },
        ],
        byPriority: [
          {
            $group: {
              _id: '$priority',
              total: { $sum: 1 },
              active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
              expired: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Expired'] }, 1, 0] } },
              scheduled: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Scheduled'] }, 1, 0] } },
              draft: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Draft'] }, 1, 0] } },
            },
          },
          {
            $project: {
              _id: 0,
              priority: '$_id',
              total: 1,
              active: 1,
              expired: 1,
              scheduled: 1,
              draft: 1,
            },
          },
        ],
        byCategory: [
          {
            $group: {
              _id: '$category',
              total: { $sum: 1 },
              active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
              urgent: { $sum: { $cond: [{ $eq: ['$priority', 'Urgent'] }, 1, 0] } },
            },
          },
          {
            $project: {
              _id: 0,
              category: '$_id',
              total: 1,
              active: 1,
              urgent: 1,
            },
          },
          { $sort: { total: -1, category: 1 } },
        ],
        monthlyTrend: [
          {
            $group: {
              _id: {
                year: { $year: '$publishAt' },
                month: { $month: '$publishAt' },
              },
              count: { $sum: 1 },
              active: { $sum: { $cond: [{ $eq: ['$lifecycleState', 'Active'] }, 1, 0] } },
            },
          },
          { $sort: { '_id.year': -1, '_id.month': -1 } },
          { $limit: 6 },
          { $sort: { '_id.year': 1, '_id.month': 1 } },
          {
            $project: {
              _id: 0,
              year: '$_id.year',
              month: '$_id.month',
              count: 1,
              active: 1,
            },
          },
        ],
        recentActivity: [
          { $sort: { createdAt: -1, publishAt: -1 } },
          { $limit: recentLimit },
          {
            $lookup: {
              from: 'users',
              localField: 'createdBy',
              foreignField: '_id',
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    name: 1,
                    department: 1,
                  },
                },
              ],
              as: 'author',
            },
          },
          {
            $unwind: {
              path: '$author',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              title: 1,
              category: 1,
              department: 1,
              priority: 1,
              status: 1,
              lifecycleState: 1,
              pinned: 1,
              publishAt: 1,
              expiresAt: 1,
              createdAt: 1,
              authorName: { $ifNull: ['$author.name', 'Campus Administration'] },
              authorDepartment: { $ifNull: ['$author.department', 'All Departments'] },
            },
          },
        ],
      },
    },
  ]);

  const summary = facetResult?.summary?.[0] || {
    total: 0,
    active: 0,
    scheduled: 0,
    expired: 0,
    draft: 0,
    pinned: 0,
    urgent: 0,
    urgentActive: 0,
    departmentsCount: 0,
    categoriesCount: 0,
  };

  const total = summary.total || 0;

  const byDepartment = (facetResult?.byDepartment || []).map((row) => ({
    ...row,
    percentage: total > 0 ? Number(((row.total / total) * 100).toFixed(1)) : 0,
  }));

  const priorityMap = new Map((facetResult?.byPriority || []).map((r) => [r.priority, r]));
  const byPriority = ['Urgent', 'Important', 'Normal'].map((level) => {
    const row = priorityMap.get(level) || {
      priority: level,
      total: 0,
      active: 0,
      expired: 0,
      scheduled: 0,
      draft: 0,
    };
    return {
      ...row,
      percentage: total > 0 ? Number(((row.total / total) * 100).toFixed(1)) : 0,
    };
  });

  const byCategory = (facetResult?.byCategory || []).map((row) => ({
    ...row,
    percentage: total > 0 ? Number(((row.total / total) * 100).toFixed(1)) : 0,
  }));

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTrend = (facetResult?.monthlyTrend || []).map((row) => ({
    ...row,
    label: `${monthNames[(row.month || 1) - 1]} ${row.year}`,
  }));

  return {
    generatedAt: now.toISOString(),
    summary,
    byDepartment,
    byPriority,
    byCategory,
    monthlyTrend,
    recentActivity: facetResult?.recentActivity || [],
    pipelineStages: ['$match', '$addFields', '$facet', '$group', '$sort', '$limit', '$lookup', '$unwind', '$project'],
  };
}

/**
 * Advanced role-aware notice search, filtering, date-range, sorting, lookup & pagination
 * using MongoDB Aggregation Pipeline.
 */
export async function listAdvancedNoticesForUser(user, query = {}) {
  const now = new Date();
  const andConditions = [];

  if (user.role === 'student') {
    andConditions.push({ status: 'Published', publishAt: { $lte: now }, expiresAt: { $gt: now } });
    if (query.scope === 'my-dept') {
      andConditions.push({ department: user.department });
    } else if (query.scope === 'campus') {
      andConditions.push({ department: 'All Departments' });
    } else {
      andConditions.push({ department: { $in: ['All Departments', user.department] } });
    }
  } else {
    if (query.department && DEPARTMENTS.includes(query.department)) {
      andConditions.push({ department: query.department });
    }
    if (query.lifecycle === 'Active') {
      andConditions.push({ status: 'Published', publishAt: { $lte: now }, expiresAt: { $gt: now } });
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
  if (typeof query.pinned === 'boolean') {
    andConditions.push({ pinned: query.pinned });
  }

  const dateMatch = buildDateRangeMatch(query.startDate, query.endDate, query.dateField || 'publishAt');
  if (dateMatch) andConditions.push(dateMatch);

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    andConditions.push({
      $or: [{ title: regex }, { description: regex }, { department: regex }, { category: regex }],
    });
  }

  const match = andConditions.length ? { $and: andConditions } : {};
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;
  const sortKey = query.sort || 'newest';
  const sortStage = buildSortStage(sortKey);

  const [result] = await Notice.aggregate([
    { $match: match },
    {
      $addFields: {
        lifecycleState: buildLifecycleExpr(now),
        priorityRank: buildPriorityRankExpr(),
      },
    },
    {
      $facet: {
        totalCount: [{ $count: 'count' }],
        items: [
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'users',
              localField: 'createdBy',
              foreignField: '_id',
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    name: 1,
                    department: 1,
                  },
                },
              ],
              as: 'author',
            },
          },
          {
            $unwind: {
              path: '$author',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              title: 1,
              description: 1,
              category: 1,
              department: 1,
              priority: 1,
              pinned: 1,
              status: 1,
              lifecycleState: 1,
              publishAt: 1,
              expiresAt: 1,
              createdAt: 1,
              updatedAt: 1,
              createdBy: {
                _id: '$author._id',
                name: { $ifNull: ['$author.name', 'Campus Administration'] },
                department: { $ifNull: ['$author.department', 'All Departments'] },
              },
            },
          },
        ],
      },
    },
  ]);

  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    items: result?.items || [],
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    sort: sortKey,
    filters: {
      search: query.search || null,
      category: query.category || null,
      department: user.role === 'admin' ? query.department || null : query.scope || 'all',
      priority: query.priority || null,
      lifecycle: user.role === 'admin' ? query.lifecycle || null : 'Active',
      startDate: query.startDate ? query.startDate.toISOString() : null,
      endDate: query.endDate ? query.endDate.toISOString() : null,
    },
    pipelineStages: ['$match', '$addFields', '$facet', '$sort', '$skip', '$limit', '$lookup', '$unwind', '$project'],
  };
}

/**
 * Inspect active MongoDB indexes on notices collection for EXP 9 verification.
 */
export async function getNoticeIndexes() {
  const indexes = await Notice.collection.indexes();
  return indexes.map((idx) => ({
    name: idx.name,
    keys: idx.key,
    unique: Boolean(idx.unique),
    textIndexVersion: idx.textIndexVersion || null,
  }));
}

import http from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { env } from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import { closeSocketServer, initSocketServer } from '../socket/socketServer.js';
import User from '../models/User.js';
import Notice from '../models/Notice.js';

const PORT = 5065;
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];

function record(label, passed, detail) {
  results.push({ label, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${label} | ${detail}`);
}

async function api(method, endpoint, { body, token } = {}) {
  const res = await fetch(`${BASE}${endpoint}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

function addDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function run() {
  console.log('=== EXP 9 – Advanced MongoDB Aggregation, Filtering, Sorting & Pagination Tests ===');
  const connected = await connectDatabase();
  if (!connected) {
    throw new Error('Could not connect to MongoDB. Configure MONGODB_URI in backend/.env.');
  }

  // Ensure new indexes are created
  await Notice.syncIndexes();

  const server = http.createServer(app);
  initSocketServer(server);
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

  const stamp = Date.now();
  const adminEmail = `analytics_admin_${stamp}@dnbs.local`;
  const studentEmail = `analytics_student_${stamp}@dnbs.local`;
  const pass = `AnlPass!${String(stamp).slice(-4)}`;
  const createdIds = [];
  let adminToken = '';
  let studentToken = '';

  try {
    const hash = await bcrypt.hash(pass, 10);
    await User.create({
      name: 'Analytics Admin',
      email: adminEmail,
      passwordHash: hash,
      role: 'admin',
      department: 'All Departments',
    });

    const adminLogin = await api('POST', '/api/auth/login', { body: { email: adminEmail, password: pass } });
    adminToken = adminLogin.json?.token || '';
    const regStudent = await api('POST', '/api/auth/register', {
      body: { name: 'Analytics Student', email: studentEmail, password: pass, department: 'CSE' },
    });
    studentToken = regStudent.json?.token || '';

    // 1. RBAC protection checks
    const unauth = await api('GET', '/api/analytics/dashboard');
    record('Analytics rejects unauthenticated (401)', unauth.status === 401, `HTTP ${unauth.status}`);

    const studBlocked = await api('GET', '/api/analytics/dashboard', { token: studentToken });
    record('Analytics blocks student role (403)', studBlocked.status === 403, `HTTP ${studBlocked.status}`);

    const unauthAdv = await api('GET', '/api/notices/advanced');
    record('Advanced notices rejects unauth (401)', unauthAdv.status === 401, `HTTP ${unauthAdv.status}`);

    // 2. Insert controlled test dataset across departments, priorities, categories, and lifecycles
    const fixtures = [
      {
        title: `ANL-${stamp}-1 CSE Urgent Exam`,
        description: 'End-sem analytics verification exam schedule for CSE.',
        category: 'Examination',
        department: 'CSE',
        priority: 'Urgent',
        pinned: true,
        status: 'Published',
        publishAt: addDays(-2),
        expiresAt: addDays(10),
      },
      {
        title: `ANL-${stamp}-2 CSE Normal Event`,
        description: 'Department coding sprint verification notice.',
        category: 'Events',
        department: 'CSE',
        priority: 'Normal',
        pinned: false,
        status: 'Published',
        publishAt: addDays(-5),
        expiresAt: addDays(15),
      },
      {
        title: `ANL-${stamp}-3 ECE Expired Academic`,
        description: 'Expired ECE academic circular for aggregation count check.',
        category: 'Academic',
        department: 'ECE',
        priority: 'Important',
        pinned: false,
        status: 'Published',
        publishAt: addDays(-30),
        expiresAt: addDays(-5),
      },
      {
        title: `ANL-${stamp}-4 Campus Draft Holiday`,
        description: 'Draft holiday notice must remain invisible to students.',
        category: 'Holidays',
        department: 'All Departments',
        priority: 'Normal',
        pinned: false,
        status: 'Draft',
        publishAt: addDays(2),
        expiresAt: addDays(20),
      },
      {
        title: `ANL-${stamp}-5 IT Scheduled Workshop`,
        description: 'Scheduled IT cloud workshop for lifecycle accuracy test.',
        category: 'Department',
        department: 'IT',
        priority: 'Important',
        pinned: false,
        status: 'Published',
        publishAt: addDays(4),
        expiresAt: addDays(14),
      },
      {
        title: `ANL-${stamp}-6 Campus Active General`,
        description: 'Library extended hours campus-wide active announcement.',
        category: 'General',
        department: 'All Departments',
        priority: 'Urgent',
        pinned: false,
        status: 'Published',
        publishAt: addDays(-1),
        expiresAt: addDays(12),
      },
    ];

    for (const item of fixtures) {
      const res = await api('POST', '/api/notices', { body: item, token: adminToken });
      if (res.json?.data?._id) createdIds.push(res.json.data._id);
    }
    record('Seeded 6 controlled test notices', createdIds.length === 6, `created=${createdIds.length}`);

    // 3. Compare dashboard aggregation directly against MongoDB countDocuments()
    const [dbTotal, dbDraft] = await Promise.all([
      Notice.countDocuments(),
      Notice.countDocuments({ status: 'Draft' }),
    ]);

    const dash = await api('GET', '/api/analytics/dashboard?recentLimit=5', { token: adminToken });
    const summary = dash.json?.data?.summary;
    record(
      'Dashboard aggregation total matches DB',
      dash.status === 200 && summary?.total === dbTotal,
      `agg=${summary?.total} db=${dbTotal}`
    );
    record(
      'Dashboard aggregation draft count matches DB',
      summary?.draft === dbDraft,
      `agg=${summary?.draft} db=${dbDraft}`
    );
    record(
      'Dashboard includes pipeline stages',
      Array.isArray(dash.json?.data?.pipelineStages) && dash.json.data.pipelineStages.includes('$lookup'),
      `stages=${dash.json?.data?.pipelineStages?.join(',')}`
    );

    // 4. Department-wise aggregation accuracy
    const deptRes = await api('GET', `/api/analytics/departments?search=ANL-${stamp}`, { token: adminToken });
    const cseRow = (deptRes.json?.data || []).find((d) => d.department === 'CSE');
    const eceRow = (deptRes.json?.data || []).find((d) => d.department === 'ECE');
    record(
      'Department aggregation CSE exact counts',
      deptRes.status === 200 && cseRow?.total === 2 && cseRow?.active === 2 && cseRow?.urgent === 1,
      JSON.stringify(cseRow)
    );
    record(
      'Department aggregation ECE expired exact count',
      eceRow?.total === 1 && eceRow?.expired === 1,
      JSON.stringify(eceRow)
    );

    // 5. Priority-wise aggregation accuracy
    const prioRes = await api('GET', `/api/analytics/priorities?search=ANL-${stamp}`, { token: adminToken });
    const urgentRow = (prioRes.json?.data || []).find((p) => p.priority === 'Urgent');
    const impRow = (prioRes.json?.data || []).find((p) => p.priority === 'Important');
    const normRow = (prioRes.json?.data || []).find((p) => p.priority === 'Normal');
    record(
      'Priority aggregation exact counts (Urgent=2, Important=2, Normal=2)',
      prioRes.status === 200 && urgentRow?.total === 2 && impRow?.total === 2 && normRow?.total === 2,
      `U=${urgentRow?.total} I=${impRow?.total} N=${normRow?.total}`
    );

    // 6. Category-wise aggregation accuracy
    const catRes = await api('GET', `/api/analytics/categories?search=ANL-${stamp}`, { token: adminToken });
    record(
      'Category aggregation returns 6 unique categories for fixture',
      catRes.status === 200 && catRes.json?.data?.length === 6,
      `categories=${catRes.json?.data?.length}`
    );

    // 7. Recent activity $lookup join + $limit (zero password leak)
    const recRes = await api('GET', '/api/analytics/recent?limit=4', { token: adminToken });
    const firstRec = recRes.json?.data?.[0];
    record(
      'Recent activity enforces $limit and $lookup author',
      recRes.status === 200 &&
        recRes.json.data.length === 4 &&
        Boolean(firstRec?.authorName) &&
        !('passwordHash' in firstRec),
      `count=${recRes.json?.data?.length} author=${firstRec?.authorName}`
    );

    // 8. Index verification
    const idxRes = await api('GET', '/api/analytics/indexes', { token: adminToken });
    const idxNames = (idxRes.json?.data || []).map((i) => i.name);
    record(
      'MongoDB text & compound indexes exist',
      idxRes.status === 200 && idxNames.includes('notice_text_search') && idxNames.length >= 5,
      `count=${idxNames.length} hasText=${idxNames.includes('notice_text_search')}`
    );

    // 9. Advanced filtering, sorting, date-range, and pagination
    const page1 = await api('GET', `/api/notices/advanced?search=ANL-${stamp}&page=1&limit=2&sort=priority`, {
      token: adminToken,
    });
    const page2 = await api('GET', `/api/notices/advanced?search=ANL-${stamp}&page=2&limit=2&sort=priority`, {
      token: adminToken,
    });
    record(
      'Pagination page 1 & page 2 metadata exact',
      page1.status === 200 &&
        page1.json.data.length === 2 &&
        page1.json.pagination.total === 6 &&
        page1.json.pagination.totalPages === 3 &&
        page1.json.pagination.hasNextPage === true &&
        page1.json.pagination.hasPrevPage === false &&
        page2.json.pagination.hasPrevPage === true,
      `p1=${page1.json?.data?.length} total=${page1.json?.pagination?.total} pages=${page1.json?.pagination?.totalPages}`
    );
    record(
      'Sorting by priority places Urgent first',
      page1.json?.data?.[0]?.priority === 'Urgent' && page1.json?.data?.[1]?.priority === 'Urgent',
      `top2=${page1.json?.data?.map((n) => n.priority).join(',')}`
    );

    // Sort by category
    const byCat = await api('GET', `/api/notices/advanced?search=ANL-${stamp}&sort=category&limit=6`, {
      token: adminToken,
    });
    const cats = (byCat.json?.data || []).map((n) => n.category);
    const sortedCats = [...cats].sort((a, b) => a.localeCompare(b));
    record(
      'Sorting by category alphabetical',
      JSON.stringify(cats) === JSON.stringify(sortedCats),
      `cats=${cats.join(',')}`
    );

    // Date range filter (only notices published in the last 3 days up to tomorrow)
    const start = addDays(-3).toISOString().slice(0, 10);
    const end = addDays(0).toISOString().slice(0, 10);
    const rangeRes = await api('GET', `/api/notices/advanced?search=ANL-${stamp}&startDate=${start}&endDate=${end}`, {
      token: adminToken,
    });
    record(
      'Date-range filtering returns matching window only',
      rangeRes.status === 200 && rangeRes.json?.pagination?.total === 2,
      `window=${start}..${end} count=${rangeRes.json?.pagination?.total}`
    );

    // Student scoping on advanced endpoint (no Draft, no Expired, no IT, no Scheduled)
    const studAdv = await api('GET', `/api/notices/advanced?search=ANL-${stamp}`, { token: studentToken });
    record(
      'Student scoping enforced on /api/notices/advanced',
      studAdv.status === 200 && studAdv.json?.pagination?.total === 3,
      `visibleToCSE=${studAdv.json?.pagination?.total} (expected 3: 2 CSE + 1 All Active)`
    );

    // 10. Input validation error handling
    const badPage = await api('GET', '/api/notices/advanced?page=-1&limit=999', { token: adminToken });
    record('Validation rejects invalid page/limit (400)', badPage.status === 400 && badPage.json?.code === 'INVALID_QUERY', `HTTP ${badPage.status} ${badPage.json?.code}`);

    const badDate = await api('GET', '/api/notices/advanced?startDate=2026-12-31&endDate=2026-01-01', { token: adminToken });
    record('Validation rejects reversed date range (400)', badDate.status === 400, `HTTP ${badDate.status} ${badDate.json?.errors?.endDate}`);

    const badSort = await api('GET', '/api/notices/advanced?sort=dropDatabase', { token: adminToken });
    record('Validation rejects invalid sort key (400)', badSort.status === 400, `HTTP ${badSort.status}`);
  } finally {
    // Clean up all temporary test records
    if (createdIds.length > 0) {
      await Notice.deleteMany({ _id: { $in: createdIds } });
    }
    await User.deleteMany({ email: { $in: [adminEmail, studentEmail] } });
    await closeSocketServer();
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed (total ${results.length})`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Analytics verification failed:', err.message);
  process.exit(1);
});

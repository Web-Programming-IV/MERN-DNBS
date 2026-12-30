import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import User from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');
const PORT = 5000;
const BASE = `http://127.0.0.1:${PORT}`;

const results = [];
function record(label, passed, detail) {
  results.push({ label, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${label} | ${detail}`);
}

function startBackend() {
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: backendRoot,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let resolveReady;
  const ready = new Promise((r) => { resolveReady = r; });
  child.stdout.on('data', (d) => {
    if (d.toString().includes('Running at')) resolveReady(true);
  });
  return {
    async waitReady() {
      await Promise.race([ready, new Promise((r) => setTimeout(r, 20000))]);
      for (let i = 0; i < 20; i++) {
        try {
          const r = await fetch(`${BASE}/api/health`);
          if (r.ok) return r.json();
        } catch {}
        await new Promise((r) => setTimeout(r, 300));
      }
      return null;
    },
    async stop() {
      if (!child.killed) {
        child.kill('SIGTERM');
        await new Promise((r) => setTimeout(r, 500));
      }
    },
  };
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

async function run() {
  console.log('=== Digital Notice Board System (DNBS) – Live E2E Verification ===');
  console.log(`Target URI: ${env.mongoUri.replace(/\/\/([^@/]+)@/, '//***:***@')}`);

  const stamp = Date.now();
  const adminEmail = `admin_e2e_${stamp}@dnbs.local`;
  const studentCseEmail = `cse_e2e_${stamp}@dnbs.local`;
  const studentEceEmail = `ece_e2e_${stamp}@dnbs.local`;
  const strongPass = `DnbsPass!${String(stamp).slice(-4)}`;

  const createdNoticeIds = [];
  let adminToken = '';
  let cseToken = '';
  let eceToken = '';

  // Insert temporary admin directly via Mongoose (never via public register)
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  record('Direct MongoDB Atlas connect', true, `db=${mongoose.connection.name}`);
  const adminHash = await bcrypt.hash(strongPass, 12);
  await User.create({
    name: 'E2E Admin',
    email: adminEmail,
    passwordHash: adminHash,
    role: 'admin',
    department: 'All Departments',
  });
  await mongoose.disconnect();

  let srv = startBackend();
  try {
    const health = await srv.waitReady();
    record('Backend #1 startup + Atlas connected', Boolean(health?.database?.connected), `db=${health?.database?.databaseName}`);

    // Public metadata & health
    const meta = await api('GET', '/api/notices/meta');
    record('GET /api/notices/meta', meta.status === 200 && meta.json?.data?.categories?.includes('Examination'), `categories=${meta.json?.data?.categories?.length}`);

    // Student Registration (must force role='student' even if role='admin' is passed!)
    const regCse = await api('POST', '/api/auth/register', {
      body: {
        name: 'CSE Student',
        email: studentCseEmail,
        password: strongPass,
        department: 'CSE',
        registerNumber: '24CSE001',
        role: 'admin', // attempted privilege escalation must be ignored!
      },
    });
    cseToken = regCse.json?.token || '';
    record('Student registration forces role=student', regCse.status === 201 && regCse.json?.user?.role === 'student', `HTTP ${regCse.status} role=${regCse.json?.user?.role}`);

    const regEce = await api('POST', '/api/auth/register', {
      body: { name: 'ECE Student', email: studentEceEmail, password: strongPass, department: 'ECE' },
    });
    eceToken = regEce.json?.token || '';
    record('Second student (ECE) registration', regEce.status === 201 && regEce.json?.user?.department === 'ECE', `HTTP ${regEce.status}`);

    // Duplicate email rejected
    const dup = await api('POST', '/api/auth/register', {
      body: { name: 'Dup', email: studentCseEmail, password: strongPass, department: 'CSE' },
    });
    record('Duplicate registration -> 409', dup.status === 409, `HTTP ${dup.status}`);

    // Validation rejects invalid registration
    const badReg = await api('POST', '/api/auth/register', {
      body: { name: 'A', email: 'bad', password: 'weak', department: 'INVALID' },
    });
    record('Invalid student registration -> 400', badReg.status === 400 && badReg.json?.code === 'VALIDATION_ERROR', `HTTP ${badReg.status}`);

    // Admin login
    const badAdminLogin = await api('POST', '/api/auth/login', { body: { email: adminEmail, password: 'WrongPassword1' } });
    record('Wrong password login -> 401', badAdminLogin.status === 401, `HTTP ${badAdminLogin.status}`);

    const adminLogin = await api('POST', '/api/auth/login', { body: { email: adminEmail, password: strongPass } });
    adminToken = adminLogin.json?.token || '';
    record('Admin login -> JWT issued', adminLogin.status === 200 && adminLogin.json?.user?.role === 'admin', `HTTP ${adminLogin.status}`);

    // Unauthenticated access rejected
    const unauthNotices = await api('GET', '/api/notices');
    record('GET /api/notices without JWT -> 401', unauthNotices.status === 401, `HTTP ${unauthNotices.status}`);

    // Student blocked from Admin CRUD
    const now = Date.now();
    const validDates = {
      publishAt: new Date(now - 3600_000).toISOString(),
      expiresAt: new Date(now + 7 * 86400_000).toISOString(),
    };
    const studentCreate = await api('POST', '/api/notices', {
      token: cseToken,
      body: { title: 'Unauthorized Notice', description: 'Should fail with 403.', category: 'General', department: 'All Departments', ...validDates },
    });
    record('Student blocked from POST /api/notices -> 403', studentCreate.status === 403, `HTTP ${studentCreate.status}`);

    // Admin validation: expiry before publish rejected
    const badDates = await api('POST', '/api/notices', {
      token: adminToken,
      body: {
        title: 'Bad Dates',
        description: 'Expiry before publish date test.',
        category: 'Academic',
        department: 'All Departments',
        publishAt: new Date(now + 86400_000).toISOString(),
        expiresAt: new Date(now - 86400_000).toISOString(),
      },
    });
    record('Expiry before publish date rejected -> 400', badDates.status === 400 && Boolean(badDates.json?.errors?.expiresAt), `HTTP ${badDates.status}`);

    // Admin creates 3 notices: Campus-wide Active, CSE Active, Draft
    const nAll = await api('POST', '/api/notices', {
      token: adminToken,
      body: {
        title: `Campus Exam Update ${stamp}`,
        description: 'All department students check exam hall seating.',
        category: 'Examination',
        department: 'All Departments',
        priority: 'Urgent',
        pinned: true,
        status: 'Published',
        ...validDates,
      },
    });
    createdNoticeIds.push(nAll.json?.data?._id);
    record('Admin creates Campus-wide Urgent notice', nAll.status === 201, `HTTP ${nAll.status}`);

    const nCse = await api('POST', '/api/notices', {
      token: adminToken,
      body: {
        title: `CSE Seminar ${stamp}`,
        description: 'Exclusive CSE AI Systems seminar in Hall A.',
        category: 'Department',
        department: 'CSE',
        priority: 'Important',
        status: 'Published',
        ...validDates,
      },
    });
    createdNoticeIds.push(nCse.json?.data?._id);
    record('Admin creates CSE-specific notice', nCse.status === 201, `HTTP ${nCse.status}`);

    const nDraft = await api('POST', '/api/notices', {
      token: adminToken,
      body: {
        title: `Draft Hidden ${stamp}`,
        description: 'Draft notice must never appear to students.',
        category: 'General',
        department: 'All Departments',
        status: 'Draft',
        ...validDates,
      },
    });
    createdNoticeIds.push(nDraft.json?.data?._id);
    record('Admin creates Draft notice', nDraft.status === 201, `HTTP ${nDraft.status}`);

    // Department & role filtering verification
    const cseList = await api('GET', `/api/notices?search=${stamp}`, { token: cseToken });
    const cseTitles = (cseList.json?.data || []).map((n) => n.title);
    record(
      'CSE student sees Campus + CSE only (no Draft)',
      cseList.status === 200 && cseTitles.includes(`Campus Exam Update ${stamp}`) && cseTitles.includes(`CSE Seminar ${stamp}`) && !cseTitles.includes(`Draft Hidden ${stamp}`),
      `count=${cseTitles.length}`
    );

    const eceList = await api('GET', `/api/notices?search=${stamp}`, { token: eceToken });
    const eceTitles = (eceList.json?.data || []).map((n) => n.title);
    record(
      'ECE student sees Campus only (not CSE or Draft)',
      eceList.status === 200 && eceTitles.includes(`Campus Exam Update ${stamp}`) && !eceTitles.includes(`CSE Seminar ${stamp}`) && !eceTitles.includes(`Draft Hidden ${stamp}`),
      `count=${eceTitles.length}`
    );

    // Student blocked from viewing Draft detail directly
    const draftDetail = await api('GET', `/api/notices/${createdNoticeIds[2]}`, { token: cseToken });
    record('Student blocked from Draft notice detail -> 403', draftDetail.status === 403, `HTTP ${draftDetail.status}`);

    // Public preview shows active All Departments notices only
    const pubList = await api('GET', '/api/notices/public?limit=12');
    const pubTitles = (pubList.json?.data || []).map((n) => n.title);
    record(
      'GET /api/notices/public exposes campus-wide active only',
      pubList.status === 200 && pubTitles.includes(`Campus Exam Update ${stamp}`) && !pubTitles.includes(`CSE Seminar ${stamp}`) && !pubTitles.includes(`Draft Hidden ${stamp}`),
      `HTTP ${pubList.status}`
    );

    // Admin Update notice
    const upd = await api('PUT', `/api/notices/${createdNoticeIds[1]}`, {
      token: adminToken,
      body: { title: `CSE Seminar Updated ${stamp}` },
    });
    record('Admin updates CSE notice (PUT)', upd.status === 200 && upd.json?.data?.title === `CSE Seminar Updated ${stamp}`, `HTTP ${upd.status}`);

    // Restart backend to verify MongoDB persistence
    await srv.stop();
    console.log('--- Backend #1 stopped; restarting Backend #2 to verify persistence ---');
    srv = startBackend();
    const health2 = await srv.waitReady();
    record('Backend #2 restarted + Atlas connected', Boolean(health2?.database?.connected), `db=${health2?.database?.status}`);

    const persisted = await api('GET', `/api/notices/${createdNoticeIds[1]}`, { token: adminToken });
    record('Updated notice persisted after restart', persisted.status === 200 && persisted.json?.data?.title === `CSE Seminar Updated ${stamp}`, `HTTP ${persisted.status}`);

    // Admin stats & student stats
    const aStats = await api('GET', '/api/notices/stats', { token: adminToken });
    const sStats = await api('GET', '/api/notices/stats', { token: cseToken });
    record('Role-aware /api/notices/stats works', aStats.status === 200 && sStats.status === 200 && 'draft' in aStats.json.data && 'myDepartment' in sStats.json.data, `adminTotal=${aStats.json?.data?.total} studentVisible=${sStats.json?.data?.visible}`);

    // Cleanup via Admin DELETE
    for (const id of createdNoticeIds) {
      if (id) {
        const del = await api('DELETE', `/api/notices/${id}`, { token: adminToken });
        record(`Admin deletes notice ${id.slice(-6)}`, del.status === 200, `HTTP ${del.status}`);
      }
    }
  } finally {
    await srv.stop();
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 }).catch(() => null);
    if (mongoose.connection.readyState === 1) {
      await User.deleteMany({ email: { $in: [adminEmail, studentCseEmail, studentEceEmail] } });
      await mongoose.disconnect();
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nDNBS E2E SUMMARY: ${passed} passed, ${failed} failed (total ${results.length})`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('DNBS E2E failed:', err.message);
  process.exit(1);
});

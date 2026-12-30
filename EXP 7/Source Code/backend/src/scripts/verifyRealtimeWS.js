import http from 'node:http';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { env } from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import { closeSocketServer, initSocketServer } from '../socket/socketServer.js';
import User from '../models/User.js';

const require = createRequire(import.meta.url);
const { io: ioClient } = require('../../../frontend/node_modules/socket.io-client/build/cjs/index.js');

const PORT = 5055;
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];

function record(label, passed, detail) {
  results.push({ label, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${label} | ${detail}`);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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

function connectSocket(token) {
  return new Promise((resolve) => {
    const socket = ioClient(BASE, {
      auth: token ? { token } : undefined,
      transports: ['websocket'],
      reconnection: false,
      timeout: 5000,
    });
    const events = [];
    const onAny = (name, payload) => events.push({ name, payload });
    socket.onAny(onAny);
    let settled = false;
    socket.on('connect', () => {
      if (!settled) {
        settled = true;
        resolve({ connected: true, socket, events });
      }
    });
    socket.on('connect_error', (err) => {
      if (!settled) {
        settled = true;
        socket.disconnect();
        resolve({ connected: false, error: err.message, events });
      }
    });
    setTimeout(() => {
      if (!settled) {
        settled = true;
        socket.disconnect();
        resolve({ connected: false, error: 'TIMEOUT', events });
      }
    }, 5500);
  });
}

async function run() {
  console.log('=== EXP 7 & EXP 8 – Real-Time WebSocket + MongoDB Sort Verification ===');
  await connectDatabase();

  const server = http.createServer(app);
  initSocketServer(server);
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

  const stamp = Date.now();
  const adminEmail = `ws_admin_${stamp}@dnbs.local`;
  const cseEmail = `ws_cse_${stamp}@dnbs.local`;
  const eceEmail = `ws_ece_${stamp}@dnbs.local`;
  const pass = `WsPass!${String(stamp).slice(-4)}`;
  const createdIds = [];
  const sockets = [];

  try {
    // Seed temporary admin directly
    const hash = await bcrypt.hash(pass, 10);
    await User.create({ name: 'WS Admin', email: adminEmail, passwordHash: hash, role: 'admin', department: 'All Departments' });

    const adminLogin = await api('POST', '/api/auth/login', { body: { email: adminEmail, password: pass } });
    const cseReg = await api('POST', '/api/auth/register', { body: { name: 'WS CSE Student', email: cseEmail, password: pass, department: 'CSE' } });
    const eceReg = await api('POST', '/api/auth/register', { body: { name: 'WS ECE Student', email: eceEmail, password: pass, department: 'ECE' } });

    const adminToken = adminLogin.json?.token;
    const cseToken = cseReg.json?.token;
    const eceToken = eceReg.json?.token;

    // 1. Unauthenticated socket rejected
    const unauth = await connectSocket(null);
    record('Unauthenticated socket rejected', !unauth.connected && unauth.error === 'UNAUTHORIZED', `err=${unauth.error}`);

    // 2. Invalid JWT socket rejected
    const badJwt = await connectSocket('invalid.jwt.token');
    record('Invalid JWT socket rejected', !badJwt.connected && badJwt.error === 'INVALID_TOKEN', `err=${badJwt.error}`);

    // 3. Connect Admin, CSE, and ECE sockets
    const adminWs = await connectSocket(adminToken);
    const cseWs = await connectSocket(cseToken);
    const eceWs = await connectSocket(eceToken);
    sockets.push(adminWs.socket, cseWs.socket, eceWs.socket);
    await wait(250);

    record('Admin socket connected + ready', adminWs.connected && adminWs.events.some((e) => e.name === 'socket:ready'), `rooms=${adminWs.events.find((e) => e.name === 'socket:ready')?.payload?.rooms?.join(',')}`);
    record('CSE student socket connected', cseWs.connected && cseWs.events.some((e) => e.name === 'socket:ready'), `rooms=${cseWs.events.find((e) => e.name === 'socket:ready')?.payload?.rooms?.join(',')}`);
    record('ECE student socket connected', eceWs.connected && eceWs.events.some((e) => e.name === 'socket:ready'), `rooms=${eceWs.events.find((e) => e.name === 'socket:ready')?.payload?.rooms?.join(',')}`);

    // Check health includes realtime counts
    const health = await api('GET', '/api/health');
    record('/api/health reports live WebSocket clients', health.json?.realtime?.connections === 3, `connections=${health.json?.realtime?.connections}`);

    const now = Date.now();
    const dates = {
      publishAt: new Date(now - 3600_000).toISOString(),
      expiresAt: new Date(now + 7 * 86400_000).toISOString(),
    };

    // 4. Create CSE-only notice -> CSE & Admin receive, ECE MUST NOT
    adminWs.events.length = 0; cseWs.events.length = 0; eceWs.events.length = 0;
    const cseCreate = await api('POST', '/api/notices', {
      token: adminToken,
      body: { title: `WS CSE Alert ${stamp}`, description: 'CSE department live test notice.', category: 'Department', department: 'CSE', priority: 'Important', status: 'Published', ...dates },
    });
    createdIds.push(cseCreate.json?.data?._id);
    await wait(300);

    const cseGotCreate = cseWs.events.filter((e) => e.name === 'notice:created' && e.payload.noticeId === cseCreate.json?.data?._id);
    const eceGotCreate = eceWs.events.filter((e) => e.name === 'notice:created' && e.payload.noticeId === cseCreate.json?.data?._id);
    const adminGotCreate = adminWs.events.filter((e) => e.name === 'notice:created' && e.payload.noticeId === cseCreate.json?.data?._id);
    record('Department isolation: CSE receives CSE notice', cseGotCreate.length === 1 && adminGotCreate.length === 1, `cse=${cseGotCreate.length} admin=${adminGotCreate.length}`);
    record('Department isolation: ECE does NOT receive CSE notice', eceGotCreate.length === 0, `ece=${eceGotCreate.length}`);

    // 5. Create Draft notice -> Only Admin receives
    adminWs.events.length = 0; cseWs.events.length = 0; eceWs.events.length = 0;
    const draftCreate = await api('POST', '/api/notices', {
      token: adminToken,
      body: { title: `WS Draft ${stamp}`, description: 'Private draft notice.', category: 'General', department: 'All Departments', status: 'Draft', ...dates },
    });
    createdIds.push(draftCreate.json?.data?._id);
    await wait(300);

    record('Draft privacy: students do NOT receive Draft', cseWs.events.length === 0 && eceWs.events.length === 0 && adminWs.events.some((e) => e.name === 'notice:created'), `cse=${cseWs.events.length} ece=${eceWs.events.length}`);

    // 6. Update CSE notice -> retarget to ECE -> CSE gets deleted, ECE gets created
    adminWs.events.length = 0; cseWs.events.length = 0; eceWs.events.length = 0;
    await api('PUT', `/api/notices/${createdIds[0]}`, {
      token: adminToken,
      body: { department: 'ECE', title: `WS Retargeted to ECE ${stamp}` },
    });
    await wait(300);

    const cseRemoved = cseWs.events.some((e) => e.name === 'notice:deleted' && e.payload.noticeId === createdIds[0]);
    const eceAdded = eceWs.events.some((e) => e.name === 'notice:created' && e.payload.noticeId === createdIds[0]);
    record('Retarget CSE->ECE removes from CSE and adds to ECE', cseRemoved && eceAdded, `cseRemoved=${cseRemoved} eceAdded=${eceAdded}`);

    // 7. Create All-Departments notice -> each student receives EXACTLY ONCE (no duplicates!)
    adminWs.events.length = 0; cseWs.events.length = 0; eceWs.events.length = 0;
    const allCreate = await api('POST', '/api/notices', {
      token: adminToken,
      body: { title: `WS Campus Wide ${stamp}`, description: 'Urgent campus-wide alert test.', category: 'Examination', department: 'All Departments', priority: 'Urgent', status: 'Published', ...dates },
    });
    createdIds.push(allCreate.json?.data?._id);
    await wait(300);

    const cseAll = cseWs.events.filter((e) => e.name === 'notice:created' && e.payload.noticeId === allCreate.json?.data?._id);
    const eceAll = eceWs.events.filter((e) => e.name === 'notice:created' && e.payload.noticeId === allCreate.json?.data?._id);
    record('Campus-wide notice delivered once (no duplicates)', cseAll.length === 1 && eceAll.length === 1 && Boolean(cseAll[0].payload.eventId), `cse=${cseAll.length} ece=${eceAll.length}`);

    // 8. Delete Campus-wide notice -> both students receive notice:deleted
    cseWs.events.length = 0; eceWs.events.length = 0;
    await api('DELETE', `/api/notices/${allCreate.json?.data?._id}`, { token: adminToken });
    await wait(300);

    const cseDel = cseWs.events.filter((e) => e.name === 'notice:deleted' && e.payload.noticeId === allCreate.json?.data?._id);
    const eceDel = eceWs.events.filter((e) => e.name === 'notice:deleted' && e.payload.noticeId === allCreate.json?.data?._id);
    record('Delete broadcasts notice:deleted to students', cseDel.length === 1 && eceDel.length === 1, `cse=${cseDel.length} ece=${eceDel.length}`);

    // 9. EXP 8 MongoDB sorting checks
    const byPriority = await api('GET', '/api/notices?sort=priority', { token: adminToken });
    const byTitle = await api('GET', '/api/notices?sort=title', { token: adminToken });
    record('EXP 8 GET /api/notices?sort=priority works', byPriority.status === 200 && Array.isArray(byPriority.json?.data), `count=${byPriority.json?.data?.length}`);
    record('EXP 8 GET /api/notices?sort=title works', byTitle.status === 200 && Array.isArray(byTitle.json?.data), `count=${byTitle.json?.data?.length}`);
  } finally {
    for (const s of sockets) {
      if (s && s.connected) s.disconnect();
    }
    for (const id of createdIds) {
      if (id) await mongoose.model('Notice').findByIdAndDelete(id).catch(() => null);
    }
    await User.deleteMany({ email: { $in: [adminEmail, cseEmail, eceEmail] } }).catch(() => null);
    await closeSocketServer();
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nREALTIME WS SUMMARY: ${passed} passed, ${failed} failed (total ${results.length})`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('WS verification failed:', err);
  process.exit(1);
});

import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';

let io = null;
const connectedClients = new Map();

function getAudienceRoom(department) {
  return department === 'All Departments' ? 'dept:All Departments' : `dept:${department}`;
}

function isNoticeCurrentlyActive(notice) {
  if (!notice || notice.status !== 'Published') return false;
  const now = new Date();
  const pub = notice.publishAt ? new Date(notice.publishAt) : null;
  const exp = notice.expiresAt ? new Date(notice.expiresAt) : null;
  if (!pub || !exp || Number.isNaN(pub.getTime()) || Number.isNaN(exp.getTime())) return false;
  return pub <= now && exp > now;
}

function computeLifecycleState(notice) {
  if (!notice || notice.status === 'Draft') return 'Draft';
  const now = new Date();
  if (new Date(notice.publishAt) > now) return 'Scheduled';
  if (new Date(notice.expiresAt) <= now) return 'Expired';
  return 'Active';
}

function buildPayload(action, notice, actor, extra = {}) {
  const plain = typeof notice?.toJSON === 'function' ? notice.toJSON() : { ...notice };
  const stamp =
    action === 'deleted'
      ? Date.now()
      : new Date(plain.updatedAt || plain.createdAt || Date.now()).getTime();
  const eventId = `${plain._id}:${action}:${stamp}${extra.reason ? `:${extra.reason}` : ''}`;

  return {
    eventId,
    action,
    noticeId: String(plain._id),
    title: plain.title,
    description: plain.description,
    category: plain.category,
    department: plain.department,
    priority: plain.priority,
    status: plain.status,
    lifecycleState: plain.lifecycleState || computeLifecycleState(plain),
    pinned: Boolean(plain.pinned),
    publishAt: plain.publishAt,
    expiresAt: plain.expiresAt,
    actorId: actor?._id ? String(actor._id) : null,
    actorName: actor?.name || 'Campus Administration',
    timestamp: new Date().toISOString(),
    notice: plain,
    ...extra,
  };
}

function getPresenceCounts() {
  const uniqueUsers = new Map();
  for (const client of connectedClients.values()) {
    uniqueUsers.set(client.userId, client.role);
  }
  let admins = 0;
  let students = 0;
  for (const role of uniqueUsers.values()) {
    if (role === 'admin') admins += 1;
    else students += 1;
  }
  return {
    connections: connectedClients.size,
    onlineUsers: uniqueUsers.size,
    activeAdmins: admins,
    activeStudents: students,
  };
}

function broadcastPresence() {
  if (!io) return;
  io.to('role:admin').emit('presence:update', getPresenceCounts());
}

export function initSocketServer(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  // Secure JWT authentication middleware on every Socket.IO handshake
  io.use(async (socket, next) => {
    try {
      if (!env.jwtSecret) {
        return next(new Error('SERVER_AUTH_UNAVAILABLE'));
      }

      const authHeader = socket.handshake.headers?.authorization || '';
      const headerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
      const token = socket.handshake.auth?.token || headerToken;

      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);

      if (!isDatabaseConnected()) {
        return next(new Error('DB_DISCONNECTED'));
      }

      const user = await User.findById(decoded.sub).select('name email role department registerNumber');
      if (!user) {
        return next(new Error('UNAUTHORIZED'));
      }

      socket.user = {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        registerNumber: user.registerNumber || '',
      };
      next();
    } catch (err) {
      if (err?.name === 'TokenExpiredError') {
        return next(new Error('TOKEN_EXPIRED'));
      }
      return next(new Error('INVALID_TOKEN'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    const joinedRooms = [`user:${user._id}`, `role:${user.role}`, 'dept:All Departments'];
    if (user.role === 'student' && user.department && user.department !== 'All Departments') {
      joinedRooms.push(`dept:${user.department}`);
    }

    for (const room of joinedRooms) {
      socket.join(room);
    }

    connectedClients.set(socket.id, {
      userId: user._id,
      name: user.name,
      role: user.role,
      department: user.department,
      connectedAt: new Date().toISOString(),
    });

    socket.emit('socket:ready', {
      socketId: socket.id,
      userId: user._id,
      role: user.role,
      department: user.department,
      rooms: joinedRooms.filter((r) => !r.startsWith('user:')),
      connectedAt: new Date().toISOString(),
      presence: user.role === 'admin' ? getPresenceCounts() : undefined,
    });

    broadcastPresence();

    socket.on('presence:request', () => {
      if (socket.user?.role === 'admin') {
        socket.emit('presence:update', getPresenceCounts());
      }
    });

    socket.on('disconnect', () => {
      connectedClients.delete(socket.id);
      broadcastPresence();
    });
  });

  return io;
}

export function getSocketStatus() {
  return {
    initialized: Boolean(io),
    ...getPresenceCounts(),
  };
}

export async function syncUserDepartmentRooms(userId, newDepartment) {
  if (!io) return;
  const uid = String(userId);
  const sockets = await io.in(`user:${uid}`).fetchSockets();
  for (const s of sockets) {
    if (s.user) {
      for (const room of s.rooms) {
        if (room.startsWith('dept:') && room !== 'dept:All Departments') {
          s.leave(room);
        }
      }
      s.user.department = newDepartment;
      if (s.user.role === 'student' && newDepartment && newDepartment !== 'All Departments') {
        s.join(`dept:${newDepartment}`);
      }
      const entry = connectedClients.get(s.id);
      if (entry) entry.department = newDepartment;
      s.emit('socket:ready', {
        socketId: s.id,
        userId: s.user._id,
        role: s.user.role,
        department: newDepartment,
        rooms: Array.from(s.rooms).filter((r) => r !== s.id && !r.startsWith('user:')),
        connectedAt: entry?.connectedAt || new Date().toISOString(),
        presence: s.user.role === 'admin' ? getPresenceCounts() : undefined,
      });
    }
  }
}

export function emitNoticeCreated(notice, actor) {
  if (!io || !notice) return;
  const payload = buildPayload('created', notice, actor);

  // Admins receive every created notice (Active, Scheduled, Draft)
  io.to('role:admin').emit('notice:created', payload);

  // Students only receive currently active notices matching campus-wide or their department
  if (isNoticeCurrentlyActive(notice)) {
    const targetRoom = getAudienceRoom(notice.department);
    io.to(targetRoom).except('role:admin').emit('notice:created', payload);
  }
}

export function emitNoticeUpdated(previousNotice, updatedNotice, actor) {
  if (!io || !updatedNotice) return;

  const adminPayload = buildPayload('updated', updatedNotice, actor);
  io.to('role:admin').emit('notice:updated', adminPayload);

  const wasActive = isNoticeCurrentlyActive(previousNotice);
  const isNowActive = isNoticeCurrentlyActive(updatedNotice);
  const oldRoom = previousNotice ? getAudienceRoom(previousNotice.department) : null;
  const newRoom = getAudienceRoom(updatedNotice.department);

  if (wasActive && !isNowActive && oldRoom) {
    // Previously visible to students, now Draft/Scheduled/Expired -> remove immediately
    const removePayload = buildPayload('deleted', updatedNotice, actor, { reason: 'unpublished' });
    io.to(oldRoom).except('role:admin').emit('notice:deleted', removePayload);
    return;
  }

  if (!wasActive && isNowActive) {
    // Newly active for students -> announce as created!
    const createdPayload = buildPayload('created', updatedNotice, actor, { reason: 'published' });
    io.to(newRoom).except('role:admin').emit('notice:created', createdPayload);
    return;
  }

  if (wasActive && isNowActive) {
    if (oldRoom === newRoom) {
      io.to(newRoom).except('role:admin').emit('notice:updated', adminPayload);
    } else {
      // Department target changed: remove from old audience (except overlapping CSE/All sockets)
      if (oldRoom) {
        const removePayload = buildPayload('deleted', updatedNotice, actor, { reason: 'retargeted' });
        io.to(oldRoom).except(newRoom).except('role:admin').emit('notice:deleted', removePayload);
      }
      const createdPayload = buildPayload('created', updatedNotice, actor, { reason: 'retargeted' });
      io.to(newRoom).except('role:admin').emit('notice:created', createdPayload);
    }
  }
}

export function emitNoticeDeleted(deletedNotice, actor) {
  if (!io || !deletedNotice) return;
  const payload = buildPayload('deleted', deletedNotice, actor, { reason: 'deleted' });

  io.to('role:admin').emit('notice:deleted', payload);

  if (isNoticeCurrentlyActive(deletedNotice)) {
    const targetRoom = getAudienceRoom(deletedNotice.department);
    io.to(targetRoom).except('role:admin').emit('notice:deleted', payload);
  }
}

export function closeSocketServer() {
  return new Promise((resolve) => {
    if (!io) return resolve();
    connectedClients.clear();
    io.close(() => {
      io = null;
      resolve();
    });
  });
}

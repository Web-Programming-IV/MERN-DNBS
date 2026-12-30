import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { DEPARTMENTS } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorMiddleware.js';

const BCRYPT_SALT_ROUNDS = 12;

function signToken(user) {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 503);
  }
  return jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function registerStudent({ name, email, password, department, registerNumber }) {
  const existing = await User.findOne({ email }).select('_id');
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, {
      code: 'DUPLICATE_EMAIL',
      errors: { email: 'Email is already registered.' },
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  // Public registration always creates a student account (never privilege-escalates to admin)
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'student',
    department,
    registerNumber: registerNumber || '',
  });

  const token = signToken(user);
  return { token, user: user.toJSON() };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, { code: 'INVALID_CREDENTIALS' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, { code: 'INVALID_CREDENTIALS' });
  }

  const token = signToken(user);
  return { token, user: user.toJSON() };
}

export async function updateUserProfile(user, body) {
  const updates = {};
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400, {
        code: 'VALIDATION_ERROR',
        errors: { name: 'Name must be at least 2 characters.' },
      });
    }
    updates.name = name;
  }
  if (body.department !== undefined) {
    const dept = String(body.department).trim();
    if (!DEPARTMENTS.includes(dept)) {
      throw new AppError('Choose a valid department.', 400, {
        code: 'VALIDATION_ERROR',
        errors: { department: 'Choose a valid department.' },
      });
    }
    updates.department = dept;
  }
  if (body.registerNumber !== undefined) {
    updates.registerNumber = String(body.registerNumber).trim().toUpperCase().slice(0, 30);
  }
  if (body.bio !== undefined) {
    updates.bio = String(body.bio).trim().slice(0, 300);
  }

  const updated = await User.findByIdAndUpdate(
    user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!updated) throw new AppError('User account not found.', 404);
  return updated.toJSON();
}

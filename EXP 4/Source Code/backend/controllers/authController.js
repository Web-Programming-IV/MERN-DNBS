import { asyncHandler } from '../middleware/asyncHandler.js';
import { loginUser, registerStudent, updateUserProfile } from '../services/authService.js';
import { syncUserDepartmentRooms } from '../socket/socketServer.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerStudent(req.validated);
  res.status(201).json({
    success: true,
    message: 'Student account created successfully.',
    ...result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.validated);
  res.json({
    success: true,
    message: `Welcome back, ${result.user.name}.`,
    ...result,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user, req.body);
  await syncUserDepartmentRooms(user._id, user.department);
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user,
  });
});

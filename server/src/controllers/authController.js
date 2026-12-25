import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export const getAuthConfig = asyncHandler(async (_req, res) => {
  const userCount = await User.estimatedDocumentCount();
  res.json({
    registrationEnabled: config.allowRegistration,
    hasUsers: userCount > 0,
  });
});

export const register = asyncHandler(async (req, res) => {
  if (!config.allowRegistration) {
    throw new AppError('Public user registration is disabled.', 403);
  }

  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const userCount = await User.estimatedDocumentCount();
  // First account bootstrapped on a fresh database becomes admin
  const role = userCount === 0 ? 'admin' : 'staff';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
  });

  const token = signToken(user);

  res.status(201).json({
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);

  res.json({
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toJSON() });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ items: users });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user._id.toString() === id && req.body.isActive === false) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }
  if (req.user._id.toString() === id && req.body.role && req.body.role !== 'admin') {
    throw new AppError('You cannot remove your own admin role.', 400);
  }

  const user = await User.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  res.json({ user });
});

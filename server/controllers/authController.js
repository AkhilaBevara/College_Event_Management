const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function getCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie('token', token, {
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// POST /api/auth/register (Student self-registration)
const register = asyncHandler(async (req, res) => {
  const { name, email, password, department, studentId, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'student',
    department: department || '',
    studentId: studentId || '',
    phone: phone || '',
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Student account registered successfully',
    data: { user: user.toSafeJSON(), token },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact an administrator.');
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  return sendSuccess(res, {
    message: 'Logged in successfully',
    data: { user: user.toSafeJSON(), token },
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('token', getCookieOptions());
  return sendSuccess(res, { message: 'Logged out successfully' });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Current user fetched',
    data: { user: req.user.toSafeJSON() },
  });
});

// POST /api/auth/users (Admin creates organizer/admin/student account)
const createUserByAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, studentId, clubName, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    department: department || '',
    studentId: studentId || '',
    clubName: clubName || '',
    phone: phone || '',
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: `${role} account created successfully`,
    data: { user: user.toSafeJSON() },
  });
});

// GET /api/auth/users (Admin lists users)
const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};

  if (req.query.role && ['student', 'organizer', 'admin'].includes(req.query.role)) {
    filter.role = req.query.role;
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { clubName: regex }, { studentId: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Users fetched',
    data: users.map((u) => u.toSafeJSON()),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  createUserByAdmin,
  listUsers,
};

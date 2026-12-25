const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

function generateToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.title,
    company: user.company,
    bio: user.bio,
    skills: user.skills,
    hourlyRate: user.hourlyRate,
    location: user.location,
    avatar: user.avatar,
    portfolio: user.portfolio,
    isVerified: user.isVerified,
    verificationStatus: user.verificationStatus,
    isSuspended: user.isSuspended,
    rating: user.rating,
    reviewCount: user.reviewCount,
    completedProjects: user.completedProjects,
    totalEarnings: user.totalEarnings,
    totalSpent: user.totalSpent,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, title, company, skills, bio, location, hourlyRate } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const allowedRoles = ['client', 'freelancer'];
    const assignedRole = allowedRoles.includes(role) ? role : 'freelancer';

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const parsedSkills = Array.isArray(skills)
      ? skills
      : typeof skills === 'string' && skills.trim()
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      title: title || (assignedRole === 'client' ? 'Project Client' : 'Freelance Specialist'),
      company: company || '',
      bio: bio || '',
      skills: parsedSkills,
      location: location || 'Remote',
      hourlyRate: Number(hourlyRate) || 30,
      isVerified: false,
      verificationStatus: 'pending',
    });

    logger.info(`New user registered: ${user.email} (${user.role})`);

    const token = generateToken(user);
    res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: `Account suspended${user.suspensionReason ? `: ${user.suspensionReason}` : ''}`,
      });
    }

    const token = generateToken(user);
    res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

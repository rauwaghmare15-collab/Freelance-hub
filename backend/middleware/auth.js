const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect routes by verifying JWT token and ensuring user account is active.
 */
const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized, token missing' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found for token' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: `Account suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '. Contact admin.'}`,
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized, invalid or expired token' });
  }
};

/**
 * Role-based route protection (Client, Freelancer, Admin).
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: requires role [${roles.join(', ')}]`,
      });
    }
    next();
  };
};

/**
 * Enforce verified onboarding for protected workflow actions if needed.
 */
const requireVerified = (req, res, next) => {
  if (!req.user.isVerified && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Account verification required. Please wait for admin verification or complete onboarding.',
    });
  }
  next();
};

module.exports = { protect, authorize, requireVerified };

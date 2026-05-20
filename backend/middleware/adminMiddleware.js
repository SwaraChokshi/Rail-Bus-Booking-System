/**
 * Admin role guard — must run after authMiddleware.
 * Ensures only users with role 'admin' can access admin routes.
 */
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
  }
  next();
};

module.exports = adminMiddleware;

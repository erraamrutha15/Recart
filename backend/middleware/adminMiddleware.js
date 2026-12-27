export const requireAdmin = (
  req,
  res,
  next
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.isActive !== true) {
    return res.status(403).json({
      success: false,
      message: "Your account is suspended",
    });
  }

  if (
    !Array.isArray(req.user.roles) ||
    !req.user.roles.includes("admin")
  ) {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
};
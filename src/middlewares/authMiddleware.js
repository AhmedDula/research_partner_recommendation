// Auth guards: protect (must be logged in) and restrictTo (role check)
const Users = require("../modules/users/user.model");
const ApiError = require("../utils/ApiError");
const { verifyAccessToken } = require("../utils/token");

const getAccessToken = (req) => {
  if (req.cookies?.accessToken) return req.cookies.accessToken;
  const header = req.headers.authorization;
  return header && header.startsWith("Bearer ") ? header.split(" ")[1] : undefined;
};

exports.protect = async (req, res, next) => {
  try {
    const token = getAccessToken(req);
    if (!token) throw ApiError.unauthorized("Not authenticated");

    const payload = verifyAccessToken(token);
    if (!payload) throw ApiError.unauthorized("Invalid or expired access token");

    const user = await Users.findById(payload.id);
    if (!user) throw ApiError.unauthorized("User no longer exists");
    if (!user.isActive) throw ApiError.forbidden("Account is deactivated");

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

exports.restrictTo = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden("You do not have permission for this action"));
  }
  return next();
};
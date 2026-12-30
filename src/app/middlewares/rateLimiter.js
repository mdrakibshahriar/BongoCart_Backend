const { rateLimit } = require("express-rate-limit");

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  ipv6Subnet: 56,

  message: {
    success: false,
    message: "Too many request at a time",
  },
});

const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  limit: 5,

  message: {
    success: false,
    message: "Too many attempt at a time",
  },
});

module.exports = { limiter, loginLimiter };

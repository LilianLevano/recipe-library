import { rateLimit } from "express-rate-limit";

// Every /api route: stops one client from flooding the server
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      status: 429,
      message: "Too many requests, please try again later",
    },
  },
});

// Register and login: slows down password guessing and mass sign ups
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      status: 429,
      message: "Too many login or register attempts, please try again later",
    },
  },
});

// Generating a PDF is expensive: plugged in later with the PDF route
export const pdfLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      status: 429,
      message: "Too many PDF requests, please try again later",
    },
  },
});

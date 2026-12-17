import type { TokenPayload } from "../business/tokenService";

// Declaration merging: Express declared an empty global Express.Request interface
// on purpose, so apps can add ther own properties to req
// requireAuth fills req.user; on routes without requireAuth it stays undefined
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

import type { AccessTokenPayload } from "../modules/auth/token.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AccessTokenPayload;
    }
  }
}

export {};

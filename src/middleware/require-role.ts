import type { RequestHandler } from "express";
import { AppError } from "../errors/app-error.js";
import type { AccessTokenPayload } from "../modules/auth/lib/token.js"

type UserRole = AccessTokenPayload["role"];

export const requireRole = (...allowedRoles: UserRole[]): RequestHandler => {
    return (req, _res, next) => {
        if(!req.auth){
            throw new AppError(401, "Authentication required");
        }

        if(!allowedRoles.includes(req.auth.role)){
            throw new AppError(403, "Insufficient permissions");
        }

        next();
    };
};
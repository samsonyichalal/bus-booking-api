import { env } from "../../../config/env.js";
import type { UserRole } from "../../../generated/prisma/enums.js";
import { errors, SignJWT, jwtVerify } from "jose";
import * as z from "zod";
import { AppError } from "../../../errors/app-error.js";


export const signAccessToken = (userId: string, role: UserRole): Promise<string> => {
    return new SignJWT({ role })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(userId)
        .setIssuedAt()
        .setExpirationTime("1hr")
        .sign(env.jwtSecret)
};

export const accessTokenPayloadSchema = z.object({
    sub: z.uuid(),
    role: z.enum(["customer", "admin"]),
});

export type AccessTokenPayload = z.infer< typeof accessTokenPayloadSchema >;

export const verifyAccessToken = async (token: string): Promise<AccessTokenPayload> => {

    const { payload } = await jwtVerify( token, env.jwtSecret, { 
        algorithms: ["HS256"],
        requiredClaims: ["sub", "iat", "exp"],
    }).catch((error: unknown) => {
    if (error instanceof errors.JOSEError) {
      throw new AppError(401, "Invalid or expired access token");
    }

    throw error;
  });
    const result = await accessTokenPayloadSchema.safeParse(payload);

    if(!result.success) {
        throw new AppError(401, "Invalid access token payload");
    }

    return result.data; 
};

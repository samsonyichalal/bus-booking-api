import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { register, login, getMe } from "./auth.controller.js";
import { registerSchema, loginSchema } from "./auth.schemas.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { requireRole } from "../../middleware/require-role.js";

const authRouter = Router();

authRouter.post("/register", validate({ body: registerSchema }), register);
authRouter.post("/login", validate({ body: loginSchema}), login);
authRouter.get("/me", requireAuth, getMe);

export { authRouter };
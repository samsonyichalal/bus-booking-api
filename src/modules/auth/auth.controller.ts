import type { Request, Response } from "express";
import type { RegisterBody } from "./auth.schemas.js";
import { registerUser } from "./auth.service.js";

export const register = async (req: Request<unknown, unknown, RegisterBody>,res: Response): Promise<void> => {
  const user = await registerUser(req.body);

  res.status(201).json(user);
};
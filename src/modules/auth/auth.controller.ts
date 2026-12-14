import type { Request, Response } from "express";
import type { RegisterBody, LoginBody } from "./auth.schemas.js";
import { AppError } from "../../errors/app-error.js";
import { registerUser, loginUser, getCurrentUser } from "./auth.service.js";

export const register = async (req: Request<unknown, unknown, RegisterBody>,res: Response): Promise<void> => {
  const user = await registerUser(req.body);

  res.status(201).json(user);
};

export const login = async (req: Request<unknown, unknown, LoginBody>, res:Response): Promise<void> => {
  const result = await loginUser(req.body);

  res.status(200).json(result);
}

export const getMe = async (req: Request, res: Response): Promise<void> => {
  if(!req.auth) {
    throw new AppError(401, "Authentication required");
  }
  const result = await getCurrentUser(req.auth.sub);

  res.status(200).json(result);
};
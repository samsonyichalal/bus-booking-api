import type { Request, Response } from "express";
import type { RegisterBody, LoginBody } from "./auth.schemas.js";
import { registerUser, loginUser } from "./auth.service.js";

export const register = async (req: Request<unknown, unknown, RegisterBody>,res: Response): Promise<void> => {
  const user = await registerUser(req.body);

  res.status(201).json(user);
};

export const login = async (req: Request<unknown, unknown, LoginBody>, res:Response): Promise<void> => {
  const result = await loginUser(req.body);

  res.status(200).json(result);
}
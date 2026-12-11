import { prisma } from "../../db/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { hashPassword } from "./password.js";
import type { RegisterBody } from "./auth.schemas.js";

export const registerUser = async (input: RegisterBody) => {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(409, "Email already registered");
    }

    throw error;
  }
};
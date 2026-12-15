import { prisma } from '../../db/prisma.js';
import { AppError } from '../../errors/app-error.js';
import { hashPassword, verifyPassword } from './lib/password.js';
import type { RegisterBody, LoginBody } from './auth.schemas.js';
import { signAccessToken } from './lib/token.js';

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
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'Email already registered');
    }

    throw error;
  }
};

export const loginUser = async (input: LoginBody) => {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
      email: true,
      role: true,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isPasswordValid = await verifyPassword(
    user.passwordHash,
    input.password
  );

  if (!isPasswordValid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const accessToken = await signAccessToken(user.id, user.role);

  return {
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
  };
};

export const getCurrentUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError(401, 'Invalid or expired token');
  }

  return user;
};

import { type User } from "../generated/prisma/client";
import { prisma } from "./prisma";

// What the DB needs to create a user
// No role on purpose: new accounts always get the default role from schema.prisma
export type NewUser = {
  email: string;
  passwordHash: string;
};

// Returns the user with this email, or null if there is none
export async function findUserByEmail(email: string): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { email } });

  return user;
}

// Returns the user with this id, or null if there is none
export async function findUserById(id: number): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { id } });

  return user;
}

// Inserts a new user and returns it
export async function createUser(data: NewUser): Promise<User> {
  const user = await prisma.user.create({ data });

  return user;
}

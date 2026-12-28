import { Prisma } from "@prisma/client";

/** Unique violado (`P2002`). */
export function esErrorUnicoPrisma(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

import { prisma } from "../../database/prisma";
import { User } from "../../generated/prisma/client";

export class UserService {
  public static async getUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  public static async createOrUpdateDevUser(data: {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string;
  }): Promise<User> {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existingByEmail = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });

    if (existingByEmail) {
      return prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          name: data.name,
          avatarUrl: data.avatarUrl ?? existingByEmail.avatarUrl,
        },
      });
    }

    return prisma.user.upsert({
      where: { id: data.id },
      create: {
        id: data.id,
        email: normalizedEmail,
        name: data.name,
        avatarUrl: data.avatarUrl,
      },
      update: {
        email: normalizedEmail,
        name: data.name,
        avatarUrl: data.avatarUrl,
      },
    });
  }
}

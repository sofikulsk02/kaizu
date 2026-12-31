import { Request, Response, NextFunction } from "express";
import { prisma } from "../database/prisma";
import { AuthFailureError, ForbiddenError } from "../core/ApiError";
import { AuthService, PERSONAL_ACCESS_DENIED_MESSAGE } from "../modules/users/auth.service";
import { CacheService } from "../core/cache.service";
import { allowedOwnerEmail } from "../config";

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let userId: string | null = null;

    // Strictly require a signed Bearer JWT Token
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      if (token && token !== "null" && token !== "undefined") {
        const decoded = AuthService.verifyJwtToken(token);
        userId = decoded.userId;
      }
    }

    if (!userId) {
      throw new AuthFailureError("Authentication required. Please sign in with Google.");
    }

    const cacheKey = `kaizu:user:${userId}:profile`;
    const user = await CacheService.fetchOrSet<any>(
      cacheKey,
      async () => {
        return prisma.user.findUnique({
          where: { id: userId },
        });
      },
      600 // 10 minutes cache
    );

    if (!user) {
      throw new AuthFailureError("Session user not found. Please sign in again.");
    }

    if ((user.email || "").trim().toLowerCase() !== allowedOwnerEmail) {
      throw new ForbiddenError(PERSONAL_ACCESS_DENIED_MESSAGE);
    }

    req.user = user;
    next();
  } catch (err: any) {
    if (err instanceof AuthFailureError || err instanceof ForbiddenError) {
      next(err);
      return;
    }
    next(new AuthFailureError("Authentication failed"));
  }
}

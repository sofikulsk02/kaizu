import { Router } from "express";
import { prisma } from "../database/prisma";
import { CacheService } from "../core/cache.service";
import userRoutes from "../modules/users/user.routes";
import subjectRoutes from "../modules/subjects";
import chapterRoutes from "../modules/chapters";
import topicRoutes from "../modules/topics";
import goalRoutes from "../modules/goals";
import { projectRoutes } from "../modules/projects";
import assistantRoutes from "../modules/assistant";
import thoughtRoutes from "../modules/thoughts";
import dailyTaskRoutes from "../modules/dailyTasks";
import securityRoutes from "../modules/security";
import budgetRoutes from "../modules/budget";
import bucketListRoutes from "../modules/bucketList";

const router = Router();

// Health check endpoint (for Render & Neon DB keep-alive pings & Redis status verification)
router.get(["/health", "/api/health"], async (_req, res) => {
  try {
    // Lightweight DB query to prevent Neon serverless Postgres cold starts
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ok",
      service: "Kaizu API",
      database: "connected",
      cache: CacheService.isConnected() ? "redis_connected" : "bypass",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Health check ping failed:", error);
    res.status(500).json({
      status: "error",
      message: error?.message || "Health check failed",
      timestamp: new Date().toISOString(),
    });
  }
});

// Domain API routes
router.use("/api/auth", userRoutes);
router.use("/api/subjects", subjectRoutes);
router.use("/api/chapters", chapterRoutes);
router.use("/api/topics", topicRoutes);
router.use("/api/goals", goalRoutes);
router.use("/api/projects", projectRoutes);
router.use("/api/assistant", assistantRoutes);
router.use("/api/thoughts", thoughtRoutes);
router.use("/api/daily-tasks", dailyTaskRoutes);
router.use("/api/security", securityRoutes);
router.use("/api/budget", budgetRoutes);
router.use("/api/bucket-list", bucketListRoutes);

export default router;


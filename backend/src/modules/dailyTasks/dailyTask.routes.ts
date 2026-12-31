import { Router } from "express";
import { DailyTaskController } from "./dailyTask.controller";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { authMiddleware } from "../../middlewares/auth";

const router = Router();

router.use(authMiddleware);

router.get("/dates", asyncHandler(DailyTaskController.getDateSummaries));
router.put("/reorder", asyncHandler(DailyTaskController.reorderTasks));
router.get("/", asyncHandler(DailyTaskController.getTasks));
router.post("/", asyncHandler(DailyTaskController.createTask));
router.patch("/:id", asyncHandler(DailyTaskController.updateTask));
router.delete("/:id", asyncHandler(DailyTaskController.deleteTask));

export default router;

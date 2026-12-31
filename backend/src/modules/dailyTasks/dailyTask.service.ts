import { prisma } from "../../database/prisma";
import { NotFoundError } from "../../core/ApiError";
import { CacheService } from "../../core/cache.service";
import { CreateDailyTaskDto, UpdateDailyTaskDto } from "./dailyTask.schema";

export class DailyTaskService {
  /**
   * Create a daily task for a specific calendar date (YYYY-MM-DD), appending to the end of that day's list.
   */
  public static async createTask(userId: string, dto: CreateDailyTaskDto) {
    const lastTask = await prisma.dailyTask.findFirst({
      where: { userId, taskDate: dto.taskDate },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    const nextSortOrder = (lastTask?.sortOrder ?? -1) + 1;

    const created = await prisma.dailyTask.create({
      data: {
        userId,
        title: dto.title,
        notes: dto.notes ?? null,
        taskDate: dto.taskDate,
        sortOrder: nextSortOrder,
      },
    });
    await CacheService.invalidateUserDailyTasks(userId);
    return created;
  }

  /**
   * Get tasks for a specific date (or all tasks if date is omitted), ordered by sortOrder then creation time.
   */
  public static async getTasks(userId: string, taskDate?: string) {
    const cacheKey = `kaizu:user:${userId}:dailyTasks:list:${taskDate || "all"}`;
    return CacheService.fetchOrSet(
      cacheKey,
      async () => {
        const where: any = { userId };
        if (taskDate) {
          where.taskDate = taskDate;
        }

        return prisma.dailyTask.findMany({
          where,
          orderBy: [
            { taskDate: "desc" },
            { sortOrder: "asc" },
            { createdAt: "asc" },
          ],
        });
      },
      300
    );
  }

  /**
   * Get date summaries (dates that have tasks along with total and completed counts).
   */
  public static async getDateSummaries(userId: string) {
    const cacheKey = `kaizu:user:${userId}:dailyTasks:dates`;
    return CacheService.fetchOrSet(
      cacheKey,
      async () => {
        const tasks = await prisma.dailyTask.findMany({
          where: { userId },
          select: {
            taskDate: true,
            isCompleted: true,
          },
          orderBy: { taskDate: "desc" },
        });

        const summaryMap = new Map<string, { taskDate: string; totalCount: number; completedCount: number }>();

        for (const t of tasks) {
          let entry = summaryMap.get(t.taskDate);
          if (!entry) {
            entry = { taskDate: t.taskDate, totalCount: 0, completedCount: 0 };
            summaryMap.set(t.taskDate, entry);
          }
          entry.totalCount += 1;
          if (t.isCompleted) {
            entry.completedCount += 1;
          }
        }

        return Array.from(summaryMap.values()).sort((a, b) => b.taskDate.localeCompare(a.taskDate));
      },
      300
    );
  }

  /**
   * Update a daily task (title, notes, completion status, or move to a different date).
   */
  public static async updateTask(userId: string, id: string, dto: UpdateDailyTaskDto) {
    const existing = await prisma.dailyTask.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundError("Daily task not found");
    }

    const dataToUpdate: any = {};
    if (dto.title !== undefined) dataToUpdate.title = dto.title;
    if (dto.notes !== undefined) dataToUpdate.notes = dto.notes;

    if (dto.taskDate !== undefined && dto.taskDate !== existing.taskDate) {
      const lastOnTarget = await prisma.dailyTask.findFirst({
        where: { userId, taskDate: dto.taskDate },
        orderBy: { sortOrder: "desc" },
        select: { sortOrder: true },
      });
      dataToUpdate.taskDate = dto.taskDate;
      dataToUpdate.sortOrder = (lastOnTarget?.sortOrder ?? -1) + 1;
    }

    if (dto.isCompleted !== undefined) {
      dataToUpdate.isCompleted = dto.isCompleted;
      dataToUpdate.completedAt = dto.isCompleted ? new Date() : null;
    }

    const updated = await prisma.dailyTask.update({
      where: { id },
      data: dataToUpdate,
    });
    await CacheService.invalidateUserDailyTasks(userId);
    return updated;
  }

  /**
   * Persist drag-and-drop order for tasks on a given date.
   */
  public static async reorderTasks(userId: string, taskDate: string, orderedIds: string[]) {
    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.dailyTask.updateMany({
          where: { id, userId, taskDate },
          data: { sortOrder: index },
        })
      )
    );

    await CacheService.invalidateUserDailyTasks(userId);
    return { success: true };
  }

  /**
   * Delete a daily task with ownership verification.
   */
  public static async deleteTask(userId: string, id: string) {
    const existing = await prisma.dailyTask.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundError("Daily task not found");
    }

    await prisma.dailyTask.delete({
      where: { id },
    });

    await CacheService.invalidateUserDailyTasks(userId);
    return true;
  }
}

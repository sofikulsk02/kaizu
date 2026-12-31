import { Request, Response } from "express";
import { SuccessResponse, SuccessMsgResponse } from "../../core/ApiResponse";
import { DailyTaskService } from "./dailyTask.service";
import {
  validateCreateDailyTask,
  validateUpdateDailyTask,
  validateReorderDailyTasks,
  validateDateString,
} from "./dailyTask.schema";

export class DailyTaskController {
  public static async createTask(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateCreateDailyTask(req.body);
    const task = await DailyTaskService.createTask(userId, dto);
    return new SuccessResponse("Daily task created successfully", task).send(res);
  }

  public static async getTasks(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const rawDate = req.query.date as string | undefined;
    const taskDate = rawDate ? validateDateString(rawDate, "date") : undefined;
    const tasks = await DailyTaskService.getTasks(userId, taskDate);
    return new SuccessResponse("Daily tasks fetched successfully", tasks).send(res);
  }

  public static async getDateSummaries(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const summaries = await DailyTaskService.getDateSummaries(userId);
    return new SuccessResponse("Daily task date summaries fetched successfully", summaries).send(res);
  }

  public static async updateTask(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const dto = validateUpdateDailyTask(req.body);
    const task = await DailyTaskService.updateTask(userId, id, dto);
    return new SuccessResponse("Daily task updated successfully", task).send(res);
  }

  public static async reorderTasks(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const { taskDate, orderedIds } = validateReorderDailyTasks(req.body);
    const result = await DailyTaskService.reorderTasks(userId, taskDate, orderedIds);
    return new SuccessResponse("Daily tasks reordered successfully", result).send(res);
  }

  public static async deleteTask(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    await DailyTaskService.deleteTask(userId, id);
    return new SuccessMsgResponse("Daily task deleted successfully").send(res);
  }
}

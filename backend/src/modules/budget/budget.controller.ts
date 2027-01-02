import { Request, Response } from "express";
import { SuccessResponse, SuccessMsgResponse } from "../../core/ApiResponse";
import { BudgetService } from "./budget.service";
import {
  validateMonthString,
  validateUpdateBudgetProfile,
  validateCreateBudgetGoal,
  validateUpdateBudgetGoal,
  validateContributeGoal,
  validateCreateTransaction,
  validateUpdateTransaction,
  validateAdjustVault,
  validateTransferVault,
} from "./budget.schema";

export class BudgetController {
  public static async getOverview(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const rawMonth = req.query.month as string | undefined;
    const month = rawMonth ? validateMonthString(rawMonth) : undefined;
    const overview = await BudgetService.getOverview(userId, month);
    return new SuccessResponse("Budget overview fetched successfully", overview).send(res);
  }

  public static async updateProfile(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateUpdateBudgetProfile(req.body);
    const profile = await BudgetService.updateProfile(userId, dto);
    return new SuccessResponse("Budget settings updated successfully", profile).send(res);
  }

  public static async createGoal(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateCreateBudgetGoal(req.body);
    const goal = await BudgetService.createGoal(userId, dto);
    return new SuccessResponse("Budget savings goal created successfully", goal).send(res);
  }

  public static async updateGoal(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const dto = validateUpdateBudgetGoal(req.body);
    const goal = await BudgetService.updateGoal(userId, id, dto);
    return new SuccessResponse("Budget savings goal updated successfully", goal).send(res);
  }

  public static async contributeGoal(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const dto = validateContributeGoal(req.body);
    const goal = await BudgetService.contributeGoal(userId, id, dto);
    return new SuccessResponse("Savings updated successfully", goal).send(res);
  }

  public static async deleteGoal(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    await BudgetService.deleteGoal(userId, id);
    return new SuccessMsgResponse("Budget savings goal deleted successfully").send(res);
  }

  public static async createTransaction(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateCreateTransaction(req.body);
    const transaction = await BudgetService.createTransaction(userId, dto);
    return new SuccessResponse("Transaction recorded successfully", transaction).send(res);
  }

  public static async updateTransaction(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const dto = validateUpdateTransaction(req.body);
    const transaction = await BudgetService.updateTransaction(userId, id, dto);
    return new SuccessResponse("Transaction updated successfully", transaction).send(res);
  }

  public static async deleteTransaction(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    await BudgetService.deleteTransaction(userId, id);
    return new SuccessMsgResponse("Transaction deleted successfully").send(res);
  }

  public static async adjustVault(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateAdjustVault(req.body);
    const result = await BudgetService.adjustVault(userId, dto);
    return new SuccessResponse("Vault balance updated successfully", result).send(res);
  }

  public static async transferVault(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateTransferVault(req.body);
    const result = await BudgetService.transferVault(userId, dto);
    return new SuccessResponse("Vault transfer completed successfully", result).send(res);
  }

  public static async deleteVaultEntry(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    await BudgetService.deleteVaultEntry(userId, id);
    return new SuccessMsgResponse("Vault entry deleted successfully").send(res);
  }
}

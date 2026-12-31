import { prisma } from "../../database/prisma";
import { BadRequestError, NotFoundError } from "../../core/ApiError";
import { CacheService } from "../../core/cache.service";
import { getCurrentMonthString } from "./budget.schema";

export class BudgetService {
  /**
   * Fetch complete budget overview for a user and calendar month (YYYY-MM).
   */
  public static async getOverview(userId: string, month?: string) {
    const targetMonth = month || getCurrentMonthString();
    const cacheKey = `kaizu:user:${userId}:budget:overview:${targetMonth}`;

    return CacheService.fetchOrSet(
      cacheKey,
      async () => {
        const [existingProfile, goals, transactions] = await Promise.all([
          prisma.budgetProfile.findUnique({ where: { userId } }),
          prisma.budgetGoal.findMany({
            where: { userId },
            orderBy: [{ isCompleted: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
          }),
          prisma.budgetTransaction.findMany({
            where: {
              userId,
              entryDate: { startsWith: `${targetMonth}-` },
            },
            include: {
              budgetGoal: {
                select: { id: true, title: true },
              },
            },
            orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
          }),
        ]);

        const profile = existingProfile || {
          id: null,
          userId,
          currency: "₹",
          monthlyBudget: 0,
          monthlyIncome: 0,
        };

        let totalTargetAmount = 0;
        let totalSavedAmount = 0;
        for (const g of goals) {
          totalTargetAmount += g.targetAmount;
          totalSavedAmount += g.savedAmount;
        }

        let monthlySpent = 0;
        let monthlySaved = 0;
        let monthlyIncomeActual = 0;
        const categoryMap = new Map<string, number>();

        for (const tx of transactions) {
          if (tx.type === "EXPENSE") {
            monthlySpent += tx.amount;
            categoryMap.set(tx.category, (categoryMap.get(tx.category) ?? 0) + tx.amount);
          } else if (tx.type === "SAVING") {
            monthlySaved += tx.amount;
          } else if (tx.type === "INCOME") {
            monthlyIncomeActual += tx.amount;
          }
        }

        const categoryBreakdown = Array.from(categoryMap.entries())
          .map(([category, amount]) => ({
            category,
            amount: Math.round(amount * 100) / 100,
            percentage: monthlySpent > 0 ? Math.round((amount / monthlySpent) * 100) : 0,
          }))
          .sort((a, b) => b.amount - a.amount);

        const remainingBudget =
          profile.monthlyBudget > 0
            ? Math.round((profile.monthlyBudget - monthlySpent) * 100) / 100
            : null;

        return {
          month: targetMonth,
          profile,
          goals,
          transactions,
          summary: {
            totalTargetAmount: Math.round(totalTargetAmount * 100) / 100,
            totalSavedAmount: Math.round(totalSavedAmount * 100) / 100,
            monthlySpent: Math.round(monthlySpent * 100) / 100,
            monthlySaved: Math.round(monthlySaved * 100) / 100,
            monthlyIncomeActual: Math.round(monthlyIncomeActual * 100) / 100,
            remainingBudget,
            categoryBreakdown,
          },
        };
      },
      300
    );
  }

  public static async updateProfile(
    userId: string,
    dto: { currency?: string; monthlyBudget?: number; monthlyIncome?: number }
  ) {
    const updated = await prisma.budgetProfile.upsert({
      where: { userId },
      update: dto,
      create: {
        userId,
        currency: dto.currency ?? "₹",
        monthlyBudget: dto.monthlyBudget ?? 0,
        monthlyIncome: dto.monthlyIncome ?? 0,
      },
    });
    await CacheService.invalidateUserBudget(userId);
    return updated;
  }

  public static async createGoal(userId: string, dto: any) {
    const lastGoal = await prisma.budgetGoal.findFirst({
      where: { userId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    const created = await prisma.budgetGoal.create({
      data: {
        userId,
        title: dto.title,
        category: dto.category,
        targetAmount: dto.targetAmount,
        savedAmount: dto.savedAmount,
        monthlyTarget: dto.monthlyTarget,
        targetDate: dto.targetDate,
        notes: dto.notes,
        isCompleted: dto.savedAmount >= dto.targetAmount,
        sortOrder: (lastGoal?.sortOrder ?? -1) + 1,
      },
    });
    await CacheService.invalidateUserBudget(userId);
    return created;
  }

  public static async updateGoal(userId: string, id: string, dto: Record<string, any>) {
    const existing = await prisma.budgetGoal.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Budget goal not found");

    const nextTarget = dto.targetAmount ?? existing.targetAmount;
    const nextSaved = dto.savedAmount ?? existing.savedAmount;

    if (dto.isCompleted === undefined && (dto.savedAmount !== undefined || dto.targetAmount !== undefined)) {
      dto.isCompleted = nextSaved >= nextTarget;
    }

    const updated = await prisma.budgetGoal.update({
      where: { id },
      data: dto,
    });
    await CacheService.invalidateUserBudget(userId);
    return updated;
  }

  public static async contributeGoal(
    userId: string,
    id: string,
    dto: { amount: number; entryDate: string; note: string | null; logTransaction: boolean }
  ) {
    const existing = await prisma.budgetGoal.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Budget goal not found");

    const nextSaved = Math.max(0, Math.round((existing.savedAmount + dto.amount) * 100) / 100);
    const isCompleted = nextSaved >= existing.targetAmount;

    const updated = await prisma.$transaction(async (tx) => {
      const goal = await tx.budgetGoal.update({
        where: { id },
        data: { savedAmount: nextSaved, isCompleted },
      });

      if (dto.logTransaction && dto.amount > 0) {
        await tx.budgetTransaction.create({
          data: {
            userId,
            budgetGoalId: id,
            type: "SAVING",
            title: dto.note ? `${existing.title} — ${dto.note}` : `Saved for ${existing.title}`,
            category: existing.category || "Savings",
            amount: dto.amount,
            entryDate: dto.entryDate,
            notes: dto.note,
          },
        });
      }
      return goal;
    });

    await CacheService.invalidateUserBudget(userId);
    return updated;
  }

  public static async deleteGoal(userId: string, id: string) {
    const existing = await prisma.budgetGoal.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Budget goal not found");

    await prisma.budgetGoal.delete({ where: { id } });
    await CacheService.invalidateUserBudget(userId);
  }

  public static async createTransaction(userId: string, dto: any) {
    if (dto.budgetGoalId) {
      const goal = await prisma.budgetGoal.findFirst({
        where: { id: dto.budgetGoalId, userId },
      });
      if (!goal) {
        throw new BadRequestError("Linked savings goal not found");
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const transaction = await tx.budgetTransaction.create({
        data: {
          userId,
          budgetGoalId: dto.budgetGoalId,
          type: dto.type,
          title: dto.title,
          category: dto.category,
          amount: dto.amount,
          entryDate: dto.entryDate,
          notes: dto.notes,
        },
        include: {
          budgetGoal: { select: { id: true, title: true } },
        },
      });

      if (dto.type === "SAVING" && dto.budgetGoalId) {
        const goal = await tx.budgetGoal.findUnique({ where: { id: dto.budgetGoalId } });
        if (goal) {
          const nextSaved = Math.round((goal.savedAmount + dto.amount) * 100) / 100;
          await tx.budgetGoal.update({
            where: { id: goal.id },
            data: {
              savedAmount: nextSaved,
              isCompleted: nextSaved >= goal.targetAmount,
            },
          });
        }
      }

      return transaction;
    });

    await CacheService.invalidateUserBudget(userId);
    return created;
  }

  public static async updateTransaction(userId: string, id: string, dto: Record<string, any>) {
    const existing = await prisma.budgetTransaction.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Budget transaction not found");

    const updated = await prisma.budgetTransaction.update({
      where: { id },
      data: dto,
      include: {
        budgetGoal: { select: { id: true, title: true } },
      },
    });
    await CacheService.invalidateUserBudget(userId);
    return updated;
  }

  public static async deleteTransaction(userId: string, id: string) {
    const existing = await prisma.budgetTransaction.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Budget transaction not found");

    await prisma.$transaction(async (tx) => {
      if (existing.type === "SAVING" && existing.budgetGoalId) {
        const goal = await tx.budgetGoal.findUnique({ where: { id: existing.budgetGoalId } });
        if (goal) {
          const nextSaved = Math.max(
            0,
            Math.round((goal.savedAmount - existing.amount) * 100) / 100
          );
          await tx.budgetGoal.update({
            where: { id: goal.id },
            data: {
              savedAmount: nextSaved,
              isCompleted: nextSaved >= goal.targetAmount,
            },
          });
        }
      }

      await tx.budgetTransaction.delete({ where: { id } });
    });

    await CacheService.invalidateUserBudget(userId);
  }
}

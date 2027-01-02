import { prisma } from "../../database/prisma";
import { BadRequestError, NotFoundError } from "../../core/ApiError";
import { CacheService } from "../../core/cache.service";
import { getCurrentMonthString, BudgetVaultType, BudgetVaultAction } from "./budget.schema";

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
        const [existingProfile, goals, transactions, vaultEntries] = await Promise.all([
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
          prisma.budgetVaultEntry.findMany({
            where: { userId },
            orderBy: [{ createdAt: "desc" }],
            take: 30,
          }),
        ]);

        const profile = existingProfile || {
          id: null,
          userId,
          currency: "₹",
          monthlyBudget: 0,
          monthlyIncome: 0,
          emergencyBalance: 0,
          liquidBalance: 0,
          emergencyTarget: 0,
          liquidTarget: 0,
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
          vaultEntries,
          summary: {
            totalTargetAmount: Math.round(totalTargetAmount * 100) / 100,
            totalSavedAmount: Math.round(totalSavedAmount * 100) / 100,
            totalVaultReserve:
              Math.round(((profile.liquidBalance ?? 0) + (profile.emergencyBalance ?? 0)) * 100) /
              100,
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
    dto: {
      currency?: string;
      monthlyBudget?: number;
      monthlyIncome?: number;
      emergencyBalance?: number;
      liquidBalance?: number;
      emergencyTarget?: number;
      liquidTarget?: number;
    }
  ) {
    const updated = await prisma.budgetProfile.upsert({
      where: { userId },
      update: dto,
      create: {
        userId,
        currency: dto.currency ?? "₹",
        monthlyBudget: dto.monthlyBudget ?? 0,
        monthlyIncome: dto.monthlyIncome ?? 0,
        emergencyBalance: dto.emergencyBalance ?? 0,
        liquidBalance: dto.liquidBalance ?? 0,
        emergencyTarget: dto.emergencyTarget ?? 0,
        liquidTarget: dto.liquidTarget ?? 0,
      },
    });
    await CacheService.invalidateUserBudget(userId);
    return updated;
  }

  public static async adjustVault(
    userId: string,
    dto: {
      vaultType: BudgetVaultType;
      action: BudgetVaultAction;
      amount: number;
      entryDate: string;
      note: string | null;
      logTransaction: boolean;
    }
  ) {
    const result = await prisma.$transaction(async (tx) => {
      const profile =
        (await tx.budgetProfile.findUnique({ where: { userId } })) ??
        (await tx.budgetProfile.create({ data: { userId } }));

      const currentBalance =
        dto.vaultType === "EMERGENCY" ? profile.emergencyBalance : profile.liquidBalance;

      if (dto.action === "DEDUCT" && dto.amount > currentBalance) {
        throw new BadRequestError(
          `Cannot deduct more than available balance in ${
            dto.vaultType === "EMERGENCY" ? "Emergency Fund" : "Liquid Vault"
          }`
        );
      }

      const nextBalance =
        dto.action === "ADD"
          ? Math.round((currentBalance + dto.amount) * 100) / 100
          : Math.max(0, Math.round((currentBalance - dto.amount) * 100) / 100);

      const updatedProfile = await tx.budgetProfile.update({
        where: { userId },
        data:
          dto.vaultType === "EMERGENCY"
            ? { emergencyBalance: nextBalance }
            : { liquidBalance: nextBalance },
      });

      const entry = await tx.budgetVaultEntry.create({
        data: {
          userId,
          vaultType: dto.vaultType,
          action: dto.action,
          amount: dto.amount,
          entryDate: dto.entryDate,
          note: dto.note,
        },
      });

      if (dto.logTransaction) {
        const vaultLabel = dto.vaultType === "EMERGENCY" ? "Emergency Fund" : "Liquid Vault";
        await tx.budgetTransaction.create({
          data: {
            userId,
            type: dto.action === "ADD" ? "SAVING" : "EXPENSE",
            title: dto.note
              ? `${vaultLabel} — ${dto.note}`
              : dto.action === "ADD"
              ? `Added to ${vaultLabel}`
              : `Used from ${vaultLabel}`,
            category: dto.vaultType === "EMERGENCY" ? "Emergency" : "Vault",
            amount: dto.amount,
            entryDate: dto.entryDate,
            notes: dto.note,
          },
        });
      }

      return { profile: updatedProfile, entry };
    });

    await CacheService.invalidateUserBudget(userId);
    return result;
  }

  public static async transferVault(
    userId: string,
    dto: {
      fromVault: BudgetVaultType;
      toVault: BudgetVaultType;
      amount: number;
      entryDate: string;
      note: string | null;
    }
  ) {
    const result = await prisma.$transaction(async (tx) => {
      const profile =
        (await tx.budgetProfile.findUnique({ where: { userId } })) ??
        (await tx.budgetProfile.create({ data: { userId } }));

      const fromBalance =
        dto.fromVault === "EMERGENCY" ? profile.emergencyBalance : profile.liquidBalance;
      const toBalance =
        dto.toVault === "EMERGENCY" ? profile.emergencyBalance : profile.liquidBalance;

      if (dto.amount > fromBalance) {
        throw new BadRequestError(
          `Insufficient balance in ${
            dto.fromVault === "EMERGENCY" ? "Emergency Fund" : "Liquid Vault"
          }`
        );
      }

      const nextFrom = Math.max(0, Math.round((fromBalance - dto.amount) * 100) / 100);
      const nextTo = Math.round((toBalance + dto.amount) * 100) / 100;

      const updatedProfile = await tx.budgetProfile.update({
        where: { userId },
        data:
          dto.fromVault === "EMERGENCY"
            ? { emergencyBalance: nextFrom, liquidBalance: nextTo }
            : { liquidBalance: nextFrom, emergencyBalance: nextTo },
      });

      const fromLabel = dto.fromVault === "EMERGENCY" ? "Emergency Fund" : "Liquid Vault";
      const toLabel = dto.toVault === "EMERGENCY" ? "Emergency Fund" : "Liquid Vault";
      const suffix = dto.note ? ` (${dto.note})` : "";

      await tx.budgetVaultEntry.createMany({
        data: [
          {
            userId,
            vaultType: dto.fromVault,
            action: "DEDUCT",
            amount: dto.amount,
            entryDate: dto.entryDate,
            note: `Transferred to ${toLabel}${suffix}`.slice(0, 500),
          },
          {
            userId,
            vaultType: dto.toVault,
            action: "ADD",
            amount: dto.amount,
            entryDate: dto.entryDate,
            note: `Transferred from ${fromLabel}${suffix}`.slice(0, 500),
          },
        ],
      });

      return { profile: updatedProfile };
    });

    await CacheService.invalidateUserBudget(userId);
    return result;
  }

  public static async deleteVaultEntry(userId: string, id: string) {
    const existing = await prisma.budgetVaultEntry.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Vault entry not found");

    await prisma.$transaction(async (tx) => {
      const profile = await tx.budgetProfile.findUnique({ where: { userId } });
      if (profile) {
        const current =
          existing.vaultType === "EMERGENCY" ? profile.emergencyBalance : profile.liquidBalance;
        const reverted =
          existing.action === "ADD"
            ? Math.max(0, Math.round((current - existing.amount) * 100) / 100)
            : Math.round((current + existing.amount) * 100) / 100;

        await tx.budgetProfile.update({
          where: { userId },
          data:
            existing.vaultType === "EMERGENCY"
              ? { emergencyBalance: reverted }
              : { liquidBalance: reverted },
        });
      }
      await tx.budgetVaultEntry.delete({ where: { id } });
    });

    await CacheService.invalidateUserBudget(userId);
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

import { BadRequestError } from "../../core/ApiError";

export type BudgetEntryType = "EXPENSE" | "SAVING" | "INCOME";
export type BudgetVaultType = "LIQUID" | "EMERGENCY";
export type BudgetVaultAction = "ADD" | "DEDUCT";

const ALLOWED_CURRENCIES = new Set(["₹", "$", "€", "£", "¥"]);

export function getCurrentMonthString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function validateMonthString(monthStr: unknown): string {
  if (typeof monthStr !== "string" || !/^\d{4}-\d{2}$/.test(monthStr.trim())) {
    throw new BadRequestError("month must be in YYYY-MM format");
  }
  const [y, m] = monthStr.trim().split("-").map(Number);
  if (y < 2000 || y > 2100 || m < 1 || m > 12) {
    throw new BadRequestError("month is out of valid range");
  }
  return monthStr.trim();
}

export function validateEntryDate(dateStr: unknown): string {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    throw new BadRequestError("entryDate must be in YYYY-MM-DD format");
  }
  const trimmed = dateStr.trim();
  const [year, month, day] = trimmed.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new BadRequestError("entryDate is not a valid calendar date");
  }
  return trimmed;
}

function validateNonNegativeNumber(val: unknown, fieldName: string): number {
  const num = typeof val === "string" ? Number(val) : val;
  if (typeof num !== "number" || !Number.isFinite(num) || num < 0) {
    throw new BadRequestError(`${fieldName} must be a valid non-negative number`);
  }
  return Math.round(num * 100) / 100;
}

function validatePositiveNumber(val: unknown, fieldName: string): number {
  const num = validateNonNegativeNumber(val, fieldName);
  if (num <= 0) {
    throw new BadRequestError(`${fieldName} must be greater than zero`);
  }
  return num;
}

export function validateUpdateBudgetProfile(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  const dto: {
    currency?: string;
    monthlyBudget?: number;
    monthlyIncome?: number;
    emergencyBalance?: number;
    liquidBalance?: number;
    emergencyTarget?: number;
    liquidTarget?: number;
  } = {};

  if (body.currency !== undefined) {
    if (typeof body.currency !== "string" || !ALLOWED_CURRENCIES.has(body.currency.trim())) {
      throw new BadRequestError("currency must be one of ₹, $, €, £, ¥");
    }
    dto.currency = body.currency.trim();
  }
  if (body.monthlyBudget !== undefined) {
    dto.monthlyBudget = validateNonNegativeNumber(body.monthlyBudget, "monthlyBudget");
  }
  if (body.monthlyIncome !== undefined) {
    dto.monthlyIncome = validateNonNegativeNumber(body.monthlyIncome, "monthlyIncome");
  }
  if (body.emergencyBalance !== undefined) {
    dto.emergencyBalance = validateNonNegativeNumber(body.emergencyBalance, "emergencyBalance");
  }
  if (body.liquidBalance !== undefined) {
    dto.liquidBalance = validateNonNegativeNumber(body.liquidBalance, "liquidBalance");
  }
  if (body.emergencyTarget !== undefined) {
    dto.emergencyTarget = validateNonNegativeNumber(body.emergencyTarget, "emergencyTarget");
  }
  if (body.liquidTarget !== undefined) {
    dto.liquidTarget = validateNonNegativeNumber(body.liquidTarget, "liquidTarget");
  }

  return dto;
}

export function validateAdjustVault(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  if (body.vaultType !== "LIQUID" && body.vaultType !== "EMERGENCY") {
    throw new BadRequestError("vaultType must be LIQUID or EMERGENCY");
  }
  if (body.action !== "ADD" && body.action !== "DEDUCT") {
    throw new BadRequestError("action must be ADD or DEDUCT");
  }
  const amount = validatePositiveNumber(body.amount, "amount");
  const entryDate =
    body.entryDate && typeof body.entryDate === "string"
      ? validateEntryDate(body.entryDate)
      : getTodayDateString();
  const note =
    typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 500) : null;
  const logTransaction = body.logTransaction === true;

  return {
    vaultType: body.vaultType as BudgetVaultType,
    action: body.action as BudgetVaultAction,
    amount,
    entryDate,
    note,
    logTransaction,
  };
}

export function validateTransferVault(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  if (body.fromVault !== "LIQUID" && body.fromVault !== "EMERGENCY") {
    throw new BadRequestError("fromVault must be LIQUID or EMERGENCY");
  }
  if (body.toVault !== "LIQUID" && body.toVault !== "EMERGENCY") {
    throw new BadRequestError("toVault must be LIQUID or EMERGENCY");
  }
  if (body.fromVault === body.toVault) {
    throw new BadRequestError("Source and destination vaults must be different");
  }
  const amount = validatePositiveNumber(body.amount, "amount");
  const entryDate =
    body.entryDate && typeof body.entryDate === "string"
      ? validateEntryDate(body.entryDate)
      : getTodayDateString();
  const note =
    typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 500) : null;

  return {
    fromVault: body.fromVault as BudgetVaultType,
    toVault: body.toVault as BudgetVaultType,
    amount,
    entryDate,
    note,
  };
}

export function validateCreateBudgetGoal(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  if (typeof body.title !== "string" || !body.title.trim()) {
    throw new BadRequestError("Goal title is required");
  }
  const title = body.title.trim();
  if (title.length > 255) {
    throw new BadRequestError("Goal title cannot exceed 255 characters");
  }

  const targetAmount = validatePositiveNumber(body.targetAmount, "targetAmount");
  const savedAmount =
    body.savedAmount !== undefined && body.savedAmount !== ""
      ? validateNonNegativeNumber(body.savedAmount, "savedAmount")
      : 0;

  let monthlyTarget: number | null = null;
  if (body.monthlyTarget !== undefined && body.monthlyTarget !== null && body.monthlyTarget !== "") {
    monthlyTarget = validateNonNegativeNumber(body.monthlyTarget, "monthlyTarget");
  }

  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim().slice(0, 100)
      : "General";

  let targetDate: Date | null = null;
  if (typeof body.targetDate === "string" && body.targetDate.trim()) {
    const d = new Date(body.targetDate);
    if (Number.isNaN(d.getTime())) {
      throw new BadRequestError("Invalid targetDate");
    }
    targetDate = d;
  }

  const notes =
    typeof body.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 5000) : null;

  return {
    title,
    category,
    targetAmount,
    savedAmount,
    monthlyTarget,
    targetDate,
    notes,
  };
}

export function validateUpdateBudgetGoal(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  const dto: Record<string, any> = {};

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      throw new BadRequestError("Goal title cannot be empty");
    }
    dto.title = body.title.trim().slice(0, 255);
  }
  if (body.category !== undefined) {
    dto.category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 100)
        : "General";
  }
  if (body.targetAmount !== undefined) {
    dto.targetAmount = validatePositiveNumber(body.targetAmount, "targetAmount");
  }
  if (body.savedAmount !== undefined) {
    dto.savedAmount = validateNonNegativeNumber(body.savedAmount, "savedAmount");
  }
  if (body.monthlyTarget !== undefined) {
    dto.monthlyTarget =
      body.monthlyTarget === null || body.monthlyTarget === ""
        ? null
        : validateNonNegativeNumber(body.monthlyTarget, "monthlyTarget");
  }
  if (body.targetDate !== undefined) {
    if (!body.targetDate) {
      dto.targetDate = null;
    } else {
      const d = new Date(body.targetDate);
      if (Number.isNaN(d.getTime())) {
        throw new BadRequestError("Invalid targetDate");
      }
      dto.targetDate = d;
    }
  }
  if (body.notes !== undefined) {
    dto.notes =
      typeof body.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 5000) : null;
  }
  if (body.isCompleted !== undefined) {
    dto.isCompleted = Boolean(body.isCompleted);
  }

  return dto;
}

export function validateContributeGoal(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  const raw = typeof body.amount === "string" ? Number(body.amount) : body.amount;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw === 0) {
    throw new BadRequestError("amount must be a non-zero number");
  }
  const amount = Math.round(raw * 100) / 100;
  const entryDate =
    body.entryDate && typeof body.entryDate === "string"
      ? validateEntryDate(body.entryDate)
      : getTodayDateString();
  const note =
    typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 500) : null;
  const logTransaction = body.logTransaction !== false;

  return { amount, entryDate, note, logTransaction };
}

export function validateCreateTransaction(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  const type: BudgetEntryType =
    body.type === "SAVING" || body.type === "INCOME" || body.type === "EXPENSE"
      ? body.type
      : "EXPENSE";

  if (typeof body.title !== "string" || !body.title.trim()) {
    throw new BadRequestError("Title is required");
  }
  const title = body.title.trim().slice(0, 255);
  const amount = validatePositiveNumber(body.amount, "amount");
  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim().slice(0, 100)
      : type === "SAVING"
      ? "Savings"
      : type === "INCOME"
      ? "Income"
      : "General";

  const entryDate =
    body.entryDate && typeof body.entryDate === "string"
      ? validateEntryDate(body.entryDate)
      : getTodayDateString();

  const budgetGoalId =
    typeof body.budgetGoalId === "string" && body.budgetGoalId.trim()
      ? body.budgetGoalId.trim()
      : null;

  const notes =
    typeof body.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 2000) : null;

  return {
    type,
    title,
    category,
    amount,
    entryDate,
    budgetGoalId,
    notes,
  };
}

export function validateUpdateTransaction(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  const dto: Record<string, any> = {};

  if (body.type !== undefined) {
    if (body.type !== "EXPENSE" && body.type !== "SAVING" && body.type !== "INCOME") {
      throw new BadRequestError("Invalid transaction type");
    }
    dto.type = body.type;
  }
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      throw new BadRequestError("Title cannot be empty");
    }
    dto.title = body.title.trim().slice(0, 255);
  }
  if (body.category !== undefined) {
    dto.category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 100)
        : "General";
  }
  if (body.amount !== undefined) {
    dto.amount = validatePositiveNumber(body.amount, "amount");
  }
  if (body.entryDate !== undefined) {
    dto.entryDate = validateEntryDate(body.entryDate);
  }
  if (body.notes !== undefined) {
    dto.notes =
      typeof body.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 2000) : null;
  }

  return dto;
}

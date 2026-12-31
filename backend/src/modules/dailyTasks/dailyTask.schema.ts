import { BadRequestError } from "../../core/ApiError";

export interface CreateDailyTaskDto {
  title: string;
  notes?: string | null;
  taskDate: string;
}

export interface UpdateDailyTaskDto {
  title?: string;
  notes?: string | null;
  taskDate?: string;
  isCompleted?: boolean;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function validateDateString(dateStr: unknown, fieldName = "taskDate"): string {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    throw new BadRequestError(`${fieldName} must be in YYYY-MM-DD format`);
  }

  const trimmed = dateStr.trim();
  const [year, month, day] = trimmed.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new BadRequestError(`${fieldName} is not a valid calendar date`);
  }

  return trimmed;
}

export function validateCreateDailyTask(body: any): CreateDailyTaskDto {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const { title, notes, taskDate } = body;

  if (typeof title !== "string" || !title.trim()) {
    throw new BadRequestError("Task title is required");
  }

  const trimmedTitle = title.trim();
  if (trimmedTitle.length > 500) {
    throw new BadRequestError("Task title cannot exceed 500 characters");
  }

  let sanitizedNotes: string | null = null;
  if (typeof notes === "string") {
    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 5000) {
      throw new BadRequestError("Task notes cannot exceed 5,000 characters");
    }
    sanitizedNotes = trimmedNotes.length > 0 ? trimmedNotes : null;
  }

  const resolvedDate =
    taskDate !== undefined && taskDate !== null && taskDate !== ""
      ? validateDateString(taskDate, "taskDate")
      : getTodayDateString();

  return {
    title: trimmedTitle,
    notes: sanitizedNotes,
    taskDate: resolvedDate,
  };
}

export function validateUpdateDailyTask(body: any): UpdateDailyTaskDto {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const { title, notes, taskDate, isCompleted } = body;
  const dto: UpdateDailyTaskDto = {};

  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      throw new BadRequestError("Task title cannot be empty");
    }
    const trimmed = title.trim();
    if (trimmed.length > 500) {
      throw new BadRequestError("Task title cannot exceed 500 characters");
    }
    dto.title = trimmed;
  }

  if (notes !== undefined) {
    if (notes === null) {
      dto.notes = null;
    } else if (typeof notes === "string") {
      const trimmed = notes.trim();
      if (trimmed.length > 5000) {
        throw new BadRequestError("Task notes cannot exceed 5,000 characters");
      }
      dto.notes = trimmed.length > 0 ? trimmed : null;
    } else {
      throw new BadRequestError("Invalid notes format");
    }
  }

  if (taskDate !== undefined) {
    dto.taskDate = validateDateString(taskDate, "taskDate");
  }

  if (isCompleted !== undefined) {
    if (typeof isCompleted !== "boolean") {
      throw new BadRequestError("isCompleted must be a boolean");
    }
    dto.isCompleted = isCompleted;
  }

  if (
    dto.title === undefined &&
    dto.notes === undefined &&
    dto.taskDate === undefined &&
    dto.isCompleted === undefined
  ) {
    throw new BadRequestError("At least one field must be provided for update");
  }

  return dto;
}

export function validateReorderDailyTasks(body: any): { taskDate: string; orderedIds: string[] } {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const { taskDate, orderedIds } = body;
  const validDate = validateDateString(taskDate, "taskDate");

  if (!Array.isArray(orderedIds) || orderedIds.some((id) => typeof id !== "string" || !id.trim())) {
    throw new BadRequestError("orderedIds must be an array of task IDs");
  }

  return {
    taskDate: validDate,
    orderedIds,
  };
}

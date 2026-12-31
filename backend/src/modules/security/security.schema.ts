import { BadRequestError } from "../../core/ApiError";

export interface CredentialFieldItem {
  label: string;
  value: string;
  isSecret?: boolean;
}

export interface CreateSecurityCredentialDto {
  title: string;
  category: string;
  account?: string | null;
  password?: string | null;
  url?: string | null;
  fields?: CredentialFieldItem[];
  notes?: string | null;
  isPinned?: boolean;
}

export interface UpdateSecurityCredentialDto {
  title?: string;
  category?: string;
  account?: string | null;
  password?: string | null;
  url?: string | null;
  fields?: CredentialFieldItem[];
  notes?: string | null;
  isPinned?: boolean;
}

function sanitizeOptionalString(
  val: unknown,
  fieldName: string,
  maxLen: number
): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val !== "string") {
    throw new BadRequestError(`${fieldName} must be a string`);
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    throw new BadRequestError(`${fieldName} cannot exceed ${maxLen} characters`);
  }
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeFields(fields: unknown): CredentialFieldItem[] | undefined {
  if (fields === undefined) return undefined;
  if (!Array.isArray(fields)) {
    throw new BadRequestError("fields must be an array");
  }
  if (fields.length > 30) {
    throw new BadRequestError("Cannot exceed 30 custom fields per credential card");
  }

  const sanitized: CredentialFieldItem[] = [];
  for (const item of fields) {
    if (!item || typeof item !== "object") {
      throw new BadRequestError("Each custom field must be an object");
    }
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const value = typeof item.value === "string" ? item.value.trim() : "";
    if (!label && !value) continue;
    if (!label) {
      throw new BadRequestError("Each custom field requires a label");
    }
    if (label.length > 100 || value.length > 5000) {
      throw new BadRequestError("Custom field label or value is too long");
    }
    sanitized.push({
      label,
      value,
      isSecret: Boolean(item.isSecret),
    });
  }
  return sanitized;
}

export function validateCreateCredential(body: any): CreateSecurityCredentialDto {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  if (typeof body.title !== "string" || !body.title.trim()) {
    throw new BadRequestError("Credential card title is required");
  }

  const title = body.title.trim();
  if (title.length > 255) {
    throw new BadRequestError("Title cannot exceed 255 characters");
  }

  let category = "General";
  if (typeof body.category === "string" && body.category.trim()) {
    category = body.category.trim().slice(0, 100);
  }

  return {
    title,
    category,
    account: sanitizeOptionalString(body.account, "account", 1000) ?? null,
    password: sanitizeOptionalString(body.password, "password", 5000) ?? null,
    url: sanitizeOptionalString(body.url, "url", 2000) ?? null,
    fields: sanitizeFields(body.fields) ?? [],
    notes: sanitizeOptionalString(body.notes, "notes", 20000) ?? null,
    isPinned: typeof body.isPinned === "boolean" ? body.isPinned : false,
  };
}

export function validateUpdateCredential(body: any): UpdateSecurityCredentialDto {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const dto: UpdateSecurityCredentialDto = {};

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      throw new BadRequestError("Title cannot be empty");
    }
    const trimmed = body.title.trim();
    if (trimmed.length > 255) {
      throw new BadRequestError("Title cannot exceed 255 characters");
    }
    dto.title = trimmed;
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      dto.category = "General";
    } else {
      dto.category = body.category.trim().slice(0, 100);
    }
  }

  const account = sanitizeOptionalString(body.account, "account", 1000);
  if (account !== undefined) dto.account = account;

  const password = sanitizeOptionalString(body.password, "password", 5000);
  if (password !== undefined) dto.password = password;

  const url = sanitizeOptionalString(body.url, "url", 2000);
  if (url !== undefined) dto.url = url;

  const fields = sanitizeFields(body.fields);
  if (fields !== undefined) dto.fields = fields;

  const notes = sanitizeOptionalString(body.notes, "notes", 20000);
  if (notes !== undefined) dto.notes = notes;

  if (body.isPinned !== undefined) {
    if (typeof body.isPinned !== "boolean") {
      throw new BadRequestError("isPinned must be a boolean");
    }
    dto.isPinned = body.isPinned;
  }

  if (Object.keys(dto).length === 0) {
    throw new BadRequestError("At least one field must be provided for update");
  }

  return dto;
}

import { prisma } from "../../database/prisma";
import { NotFoundError } from "../../core/ApiError";
import { CacheService } from "../../core/cache.service";
import { CryptoService } from "../../core/crypto.service";
import {
  CreateSecurityCredentialDto,
  CredentialFieldItem,
  UpdateSecurityCredentialDto,
} from "./security.schema";

export interface DecryptedSecurityCredential {
  id: string;
  userId: string;
  title: string;
  category: string;
  account: string | null;
  password: string | null;
  url: string | null;
  fields: CredentialFieldItem[];
  notes: string | null;
  isPinned: boolean;
  decryptionFailed?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function parseDecryptedFields(encryptedFields: string | null): CredentialFieldItem[] {
  const decrypted = CryptoService.decrypt(encryptedFields);
  if (!decrypted) return [];
  try {
    const parsed = JSON.parse(decrypted);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toDecryptedRecord(record: {
  id: string;
  userId: string;
  title: string;
  category: string;
  account: string | null;
  password: string | null;
  url: string | null;
  fields: string | null;
  notes: string | null;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}): DecryptedSecurityCredential {
  const account = CryptoService.decrypt(record.account);
  const password = CryptoService.decrypt(record.password);
  const url = CryptoService.decrypt(record.url);
  const notes = CryptoService.decrypt(record.notes);
  const decryptedFieldsRaw = CryptoService.decrypt(record.fields);

  const decryptionFailed =
    (Boolean(record.account) && account === null) ||
    (Boolean(record.password) && password === null) ||
    (Boolean(record.url) && url === null) ||
    (Boolean(record.notes) && notes === null) ||
    (Boolean(record.fields) && decryptedFieldsRaw === null);

  return {
    id: record.id,
    userId: record.userId,
    title: record.title,
    category: record.category,
    account,
    password,
    url,
    fields: parseDecryptedFields(record.fields),
    notes,
    isPinned: record.isPinned,
    decryptionFailed,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export class SecurityService {
  /**
   * Create a new encrypted credential card scoped to the authenticated owner.
   */
  public static async createCredential(
    userId: string,
    dto: CreateSecurityCredentialDto
  ): Promise<DecryptedSecurityCredential> {
    const serializedFields =
      dto.fields && dto.fields.length > 0 ? JSON.stringify(dto.fields) : null;

    const created = await prisma.securityCredential.create({
      data: {
        userId,
        title: dto.title,
        category: dto.category,
        account: CryptoService.encrypt(dto.account),
        password: CryptoService.encrypt(dto.password),
        url: CryptoService.encrypt(dto.url),
        fields: CryptoService.encrypt(serializedFields),
        notes: CryptoService.encrypt(dto.notes),
        isPinned: dto.isPinned ?? false,
      },
    });

    await CacheService.invalidateUserSecurity(userId);
    return toDecryptedRecord(created);
  }

  /**
   * List all credential cards for the owner, decrypting fields and optionally filtering by search/category.
   */
  public static async getCredentials(
    userId: string,
    search?: string,
    category?: string
  ): Promise<DecryptedSecurityCredential[]> {
    const allDecrypted = await CacheService.fetchOrSetLocal(
      `kaizu:user:${userId}:security:all`,
      async () => {
        const records = await prisma.securityCredential.findMany({
          where: { userId },
          orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
        });
        return records.map(toDecryptedRecord);
      },
      300
    );

    const byCategory =
      category && category !== "ALL"
        ? allDecrypted.filter((c) => c.category === category)
        : allDecrypted;

    const trimmedSearch = search?.trim().toLowerCase();
    if (!trimmedSearch) {
      return byCategory;
    }

    return byCategory.filter((card) => {
      const haystacks = [
        card.title,
        card.category,
        card.account || "",
        card.url || "",
        card.notes || "",
        ...card.fields.flatMap((f) => [f.label, f.isSecret ? "" : f.value]),
      ];
      return haystacks.some((h) => h.toLowerCase().includes(trimmedSearch));
    });
  }

  /**
   * Update an existing credential card with ownership verification.
   */
  public static async updateCredential(
    userId: string,
    id: string,
    dto: UpdateSecurityCredentialDto
  ): Promise<DecryptedSecurityCredential> {
    const existing = await prisma.securityCredential.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundError("Credential card not found");
    }

    const dataToUpdate: any = {};
    if (dto.title !== undefined) dataToUpdate.title = dto.title;
    if (dto.category !== undefined) dataToUpdate.category = dto.category;
    if (dto.account !== undefined) dataToUpdate.account = CryptoService.encrypt(dto.account);
    if (dto.password !== undefined) dataToUpdate.password = CryptoService.encrypt(dto.password);
    if (dto.url !== undefined) dataToUpdate.url = CryptoService.encrypt(dto.url);
    if (dto.fields !== undefined) {
      const serialized = dto.fields.length > 0 ? JSON.stringify(dto.fields) : null;
      dataToUpdate.fields = CryptoService.encrypt(serialized);
    }
    if (dto.notes !== undefined) dataToUpdate.notes = CryptoService.encrypt(dto.notes);
    if (dto.isPinned !== undefined) dataToUpdate.isPinned = dto.isPinned;

    const updated = await prisma.securityCredential.update({
      where: { id },
      data: dataToUpdate,
    });

    await CacheService.invalidateUserSecurity(userId);
    return toDecryptedRecord(updated);
  }

  /**
   * Delete a credential card with ownership verification.
   */
  public static async deleteCredential(userId: string, id: string): Promise<boolean> {
    const existing = await prisma.securityCredential.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundError("Credential card not found");
    }

    await prisma.securityCredential.delete({
      where: { id },
    });

    await CacheService.invalidateUserSecurity(userId);
    return true;
  }
}

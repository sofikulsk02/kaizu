import { prisma } from "../../database/prisma";
import { NotFoundError } from "../../core/ApiError";
import { CacheService } from "../../core/cache.service";
import {
  BOOK_READING_STATUSES,
  BOOK_TAG_GROUPS,
  BookReadingStatusValue,
  findPredefinedBookTag,
  isBooksCategory,
  toBookTagSlug,
} from "./bookTags.catalog";

const BUCKET_ITEM_INCLUDE = {
  comments: {
    orderBy: { createdAt: "asc" as const },
  },
  bookTags: {
    include: {
      bookTag: true,
    },
    orderBy: { assignedAt: "asc" as const },
  },
};

function formatBucketItem(record: any) {
  const { bookTags, ...rest } = record;
  const isBooks = isBooksCategory(record.category);
  const readingStatus: BookReadingStatusValue | null = isBooks
    ? record.readingStatus || (record.isCompleted ? "COMPLETED" : "WANT_TO_READ")
    : null;

  return {
    ...rest,
    readingStatus,
    tags: Array.isArray(bookTags) ? bookTags.map((bt: any) => bt.bookTag) : [],
  };
}

async function resolveTagIds(tx: any, userId: string, tagNames: string[]): Promise<string[]> {
  const tagIds: string[] = [];
  const seenSlugs = new Set<string>();

  for (const rawName of tagNames) {
    const slug = toBookTagSlug(rawName);
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const predefined = findPredefinedBookTag(rawName);
    const canonicalName = predefined ? predefined.name : rawName.trim().slice(0, 80);
    const groupName = predefined ? predefined.groupName : "Custom";
    const isCustom = !predefined;

    const tag = await tx.bookTag.upsert({
      where: {
        userId_slug: { userId, slug },
      },
      update: {
        ...(predefined ? { name: canonicalName, groupName, isCustom: false } : {}),
      },
      create: {
        userId,
        name: canonicalName,
        slug,
        groupName,
        isCustom,
      },
    });

    tagIds.push(tag.id);
  }

  return tagIds;
}

export class BucketListService {
  public static async listItems(userId: string) {
    const cacheKey = `kaizu:user:${userId}:bucketList:all`;

    return CacheService.fetchOrSet(
      cacheKey,
      async () => {
        const rows = await prisma.bucketItem.findMany({
          where: { userId },
          include: BUCKET_ITEM_INCLUDE,
          orderBy: [{ createdAt: "desc" }],
        });
        return rows.map(formatBucketItem);
      },
      300
    );
  }

  public static async getBookTagMetadata(userId: string) {
    const cacheKey = `kaizu:user:${userId}:bucketList:bookTags`;

    return CacheService.fetchOrSet(
      cacheKey,
      async () => {
        const customTags = await prisma.bookTag.findMany({
          where: { userId, isCustom: true },
          orderBy: [{ name: "asc" }],
        });

        return {
          groups: BOOK_TAG_GROUPS,
          customTags,
          statuses: BOOK_READING_STATUSES,
        };
      },
      300
    );
  }

  public static async createCustomBookTag(userId: string, name: string) {
    const predefined = findPredefinedBookTag(name);
    const slug = predefined ? predefined.slug : toBookTagSlug(name);
    const canonicalName = predefined ? predefined.name : name.trim().slice(0, 80);
    const groupName = predefined ? predefined.groupName : "Custom";
    const isCustom = !predefined;

    const tag = await prisma.bookTag.upsert({
      where: {
        userId_slug: { userId, slug },
      },
      update: {},
      create: {
        userId,
        name: canonicalName,
        slug,
        groupName,
        isCustom,
      },
    });

    await CacheService.invalidateUserBucketList(userId);
    return tag;
  }

  public static async createItem(
    userId: string,
    dto: {
      category: string;
      title: string | null;
      link: string | null;
      description: string | null;
      isCompleted: boolean;
      readingStatus: BookReadingStatusValue | null;
      tags: string[];
      comment: string | null;
    }
  ) {
    const created = await prisma.$transaction(async (tx) => {
      const tagIds =
        isBooksCategory(dto.category) && dto.tags.length > 0
          ? await resolveTagIds(tx, userId, dto.tags)
          : [];

      const item = await tx.bucketItem.create({
        data: {
          userId,
          category: dto.category,
          title: dto.title,
          link: dto.link,
          description: dto.description,
          isCompleted: dto.isCompleted,
          completedAt: dto.isCompleted ? new Date() : null,
          readingStatus: dto.readingStatus,
          ...(dto.comment
            ? {
                comments: {
                  create: { content: dto.comment },
                },
              }
            : {}),
          ...(tagIds.length > 0
            ? {
                bookTags: {
                  create: tagIds.map((bookTagId) => ({ bookTagId })),
                },
              }
            : {}),
        },
        include: BUCKET_ITEM_INCLUDE,
      });

      return formatBucketItem(item);
    });

    await CacheService.invalidateUserBucketList(userId);
    return created;
  }

  public static async updateItem(
    userId: string,
    id: string,
    dto: {
      category?: string;
      title?: string | null;
      link?: string | null;
      description?: string | null;
      isCompleted?: boolean;
      readingStatus?: BookReadingStatusValue | null;
      tags?: string[];
    }
  ) {
    const existing = await prisma.bucketItem.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Bucket list item not found");

    const effectiveCategory = dto.category ?? existing.category;
    const isBooks = isBooksCategory(effectiveCategory);

    const data: Record<string, any> = {};
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.link !== undefined) data.link = dto.link;
    if (dto.description !== undefined) data.description = dto.description;

    if (isBooks) {
      let nextCompleted = dto.isCompleted !== undefined ? dto.isCompleted : existing.isCompleted;
      let nextStatus: BookReadingStatusValue =
        dto.readingStatus ?? existing.readingStatus ?? (nextCompleted ? "COMPLETED" : "WANT_TO_READ");

      if (dto.readingStatus !== undefined && dto.isCompleted === undefined) {
        nextCompleted = dto.readingStatus === "COMPLETED";
      } else if (dto.isCompleted !== undefined && dto.readingStatus === undefined) {
        nextStatus = dto.isCompleted
          ? "COMPLETED"
          : existing.readingStatus && existing.readingStatus !== "COMPLETED"
          ? existing.readingStatus
          : "WANT_TO_READ";
      } else if (dto.isCompleted !== undefined && dto.readingStatus !== undefined) {
        if (dto.isCompleted) {
          nextStatus = "COMPLETED";
        } else if (nextStatus === "COMPLETED") {
          nextCompleted = true;
        }
      }

      data.isCompleted = nextCompleted;
      data.readingStatus = nextStatus;
      if (nextCompleted !== existing.isCompleted) {
        data.completedAt = nextCompleted ? new Date() : null;
      }
    } else {
      if (dto.isCompleted !== undefined) {
        data.isCompleted = dto.isCompleted;
        data.completedAt = dto.isCompleted ? new Date() : null;
      }
      data.readingStatus = null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (!isBooks) {
        await tx.bucketItemTag.deleteMany({ where: { bucketItemId: id } });
      } else if (dto.tags !== undefined) {
        await tx.bucketItemTag.deleteMany({ where: { bucketItemId: id } });
        if (dto.tags.length > 0) {
          const tagIds = await resolveTagIds(tx, userId, dto.tags);
          await tx.bucketItemTag.createMany({
            data: tagIds.map((bookTagId) => ({ bucketItemId: id, bookTagId })),
            skipDuplicates: true,
          });
        }
      }

      const item = await tx.bucketItem.update({
        where: { id },
        data,
        include: BUCKET_ITEM_INCLUDE,
      });

      return formatBucketItem(item);
    });

    await CacheService.invalidateUserBucketList(userId);
    return updated;
  }

  public static async addComment(userId: string, itemId: string, content: string) {
    const existing = await prisma.bucketItem.findFirst({ where: { id: itemId, userId } });
    if (!existing) throw new NotFoundError("Bucket list item not found");

    const comment = await prisma.bucketItemComment.create({
      data: {
        bucketItemId: itemId,
        content,
      },
    });

    await CacheService.invalidateUserBucketList(userId);
    return comment;
  }

  public static async deleteComment(userId: string, itemId: string, commentId: string) {
    const existing = await prisma.bucketItem.findFirst({ where: { id: itemId, userId } });
    if (!existing) throw new NotFoundError("Bucket list item not found");

    const comment = await prisma.bucketItemComment.findFirst({
      where: { id: commentId, bucketItemId: itemId },
    });
    if (!comment) throw new NotFoundError("Comment not found");

    await prisma.bucketItemComment.delete({ where: { id: commentId } });
    await CacheService.invalidateUserBucketList(userId);
  }

  public static async deleteItem(userId: string, id: string) {
    const existing = await prisma.bucketItem.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Bucket list item not found");

    await prisma.bucketItem.delete({ where: { id } });
    await CacheService.invalidateUserBucketList(userId);
  }
}

import { prisma } from "../../database/prisma";
import { NotFoundError } from "../../core/ApiError";
import { CacheService } from "../../core/cache.service";

export class BucketListService {
  public static async listItems(userId: string) {
    const cacheKey = `kaizu:user:${userId}:bucketList:all`;

    return CacheService.fetchOrSet(
      cacheKey,
      async () => {
        return prisma.bucketItem.findMany({
          where: { userId },
          include: {
            comments: {
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: [{ createdAt: "desc" }],
        });
      },
      300
    );
  }

  public static async createItem(
    userId: string,
    dto: {
      category: string;
      title: string | null;
      link: string | null;
      description: string | null;
      isCompleted: boolean;
      comment: string | null;
    }
  ) {
    const created = await prisma.bucketItem.create({
      data: {
        userId,
        category: dto.category,
        title: dto.title,
        link: dto.link,
        description: dto.description,
        isCompleted: dto.isCompleted,
        completedAt: dto.isCompleted ? new Date() : null,
        ...(dto.comment
          ? {
              comments: {
                create: { content: dto.comment },
              },
            }
          : {}),
      },
      include: {
        comments: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    await CacheService.invalidateUserBucketList(userId);
    return created;
  }

  public static async updateItem(userId: string, id: string, dto: Record<string, any>) {
    const existing = await prisma.bucketItem.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundError("Bucket list item not found");

    const updated = await prisma.bucketItem.update({
      where: { id },
      data: dto,
      include: {
        comments: {
          orderBy: { createdAt: "asc" },
        },
      },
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

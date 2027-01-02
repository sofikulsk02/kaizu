import { BadRequestError } from "../../core/ApiError";

export function validateCreateBucketItem(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim().slice(0, 80)
      : "Movies";

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 255)
      : null;

  const link =
    typeof body.link === "string" && body.link.trim()
      ? body.link.trim().slice(0, 2000)
      : null;

  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim().slice(0, 5000)
      : null;

  const comment =
    typeof body.comment === "string" && body.comment.trim()
      ? body.comment.trim().slice(0, 2000)
      : null;

  if (!title && !link && !description && !comment) {
    throw new BadRequestError("Provide at least a name, link, description, or comment");
  }

  const isCompleted = body.isCompleted === true;

  return {
    category,
    title,
    link,
    description,
    isCompleted,
    comment,
  };
}

export function validateUpdateBucketItem(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const dto: Record<string, any> = {};

  if (body.category !== undefined) {
    dto.category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 80)
        : "Movies";
  }

  if (body.title !== undefined) {
    dto.title =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 255)
        : null;
  }

  if (body.link !== undefined) {
    dto.link =
      typeof body.link === "string" && body.link.trim()
        ? body.link.trim().slice(0, 2000)
        : null;
  }

  if (body.description !== undefined) {
    dto.description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 5000)
        : null;
  }

  if (body.isCompleted !== undefined) {
    dto.isCompleted = Boolean(body.isCompleted);
    dto.completedAt = dto.isCompleted ? new Date() : null;
  }

  return dto;
}

export function validateAddComment(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }
  if (typeof body.content !== "string" || !body.content.trim()) {
    throw new BadRequestError("Comment text is required");
  }
  return {
    content: body.content.trim().slice(0, 2000),
  };
}

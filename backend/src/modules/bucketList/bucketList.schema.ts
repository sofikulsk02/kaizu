import { BadRequestError } from "../../core/ApiError";
import {
  ALLOWED_BOOK_READING_STATUSES,
  BookReadingStatusValue,
  isBooksCategory,
  toBookTagSlug,
} from "./bookTags.catalog";

function validateTagList(rawTags: unknown): string[] {
  if (rawTags === undefined || rawTags === null) return [];
  if (!Array.isArray(rawTags)) {
    throw new BadRequestError("tags must be an array of strings");
  }

  const seenSlugs = new Set<string>();
  const cleaned: string[] = [];

  for (const item of rawTags) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, 80);
    const slug = toBookTagSlug(trimmed);
    if (!trimmed || !slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    cleaned.push(trimmed);
    if (cleaned.length >= 25) break;
  }

  return cleaned;
}

function validateReadingStatus(raw: unknown): BookReadingStatusValue {
  if (typeof raw !== "string" || !ALLOWED_BOOK_READING_STATUSES.has(raw.trim())) {
    throw new BadRequestError(
      "readingStatus must be one of WANT_TO_READ, CURRENTLY_READING, COMPLETED, PAUSED, DROPPED"
    );
  }
  return raw.trim() as BookReadingStatusValue;
}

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

  const isBooks = isBooksCategory(category);
  const tags = isBooks ? validateTagList(body.tags) : [];

  if (!title && !link && !description && !comment && tags.length === 0) {
    throw new BadRequestError("Provide at least a name, link, description, or comment");
  }

  let isCompleted = body.isCompleted === true;
  let readingStatus: BookReadingStatusValue | null = null;

  if (isBooks) {
    if (body.readingStatus !== undefined && body.readingStatus !== null) {
      readingStatus = validateReadingStatus(body.readingStatus);
    } else {
      readingStatus = isCompleted ? "COMPLETED" : "WANT_TO_READ";
    }

    if (isCompleted) {
      readingStatus = "COMPLETED";
    } else if (readingStatus === "COMPLETED") {
      isCompleted = true;
    }
  }

  return {
    category,
    title,
    link,
    description,
    isCompleted,
    readingStatus,
    tags,
    comment,
  };
}

export function validateUpdateBucketItem(body: any) {
  if (!body || typeof body !== "object") {
    throw new BadRequestError("Invalid request body");
  }

  const dto: {
    category?: string;
    title?: string | null;
    link?: string | null;
    description?: string | null;
    isCompleted?: boolean;
    readingStatus?: BookReadingStatusValue | null;
    tags?: string[];
  } = {};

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
  }

  if (body.readingStatus !== undefined) {
    dto.readingStatus =
      body.readingStatus === null ? null : validateReadingStatus(body.readingStatus);
  }

  if (body.tags !== undefined) {
    dto.tags = validateTagList(body.tags);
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

export function validateCreateBookTag(body: any) {
  if (!body || typeof body !== "object" || typeof body.name !== "string") {
    throw new BadRequestError("Tag name is required");
  }
  const name = body.name.trim().slice(0, 80);
  const slug = toBookTagSlug(name);
  if (!name || !slug) {
    throw new BadRequestError("Tag name must contain letters or numbers");
  }
  return { name, slug };
}

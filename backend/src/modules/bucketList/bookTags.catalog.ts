export type BookReadingStatusValue =
  | "WANT_TO_READ"
  | "CURRENTLY_READING"
  | "COMPLETED"
  | "PAUSED"
  | "DROPPED";

export interface BookTagGroupCatalog {
  key: string;
  label: string;
  tags: readonly string[];
}

export interface BookReadingStatusOption {
  value: BookReadingStatusValue;
  label: string;
}

export const BOOK_READING_STATUSES: readonly BookReadingStatusOption[] = [
  { value: "WANT_TO_READ", label: "Want to Read" },
  { value: "CURRENTLY_READING", label: "Currently Reading" },
  { value: "COMPLETED", label: "Completed" },
  { value: "PAUSED", label: "Paused" },
  { value: "DROPPED", label: "Dropped" },
] as const;

export const ALLOWED_BOOK_READING_STATUSES = new Set<string>(
  BOOK_READING_STATUSES.map((s) => s.value)
);

export const BOOK_TAG_GROUPS: readonly BookTagGroupCatalog[] = [
  {
    key: "technology",
    label: "Technology & Computing",
    tags: [
      "Technology",
      "Computer Science",
      "Software Engineering",
      "Systems & Infrastructure",
      "Artificial Intelligence",
      "Data Science",
    ],
  },
  {
    key: "academic",
    label: "Academic & Research",
    tags: [
      "Research Papers",
      "Academic Books",
      "Scientific Papers",
      "Mathematics",
      "Science",
    ],
  },
  {
    key: "fiction",
    label: "Fiction",
    tags: [
      "Fiction",
      "Literary Fiction",
      "Science Fiction",
      "Fantasy",
      "Mystery & Thriller",
      "Romance",
      "Historical Fiction",
      "Classics",
    ],
  },
  {
    key: "non-fiction",
    label: "Non-Fiction",
    tags: [
      "Non-Fiction",
      "Psychology",
      "Philosophy",
      "History",
      "Biography & Memoir",
      "Personal Development",
      "Business & Economics",
      "Productivity",
      "Science & Nature",
    ],
  },
  {
    key: "other",
    label: "Other",
    tags: [
      "Essays",
      "Poetry",
      "Politics & Society",
      "Travel & Geography",
      "Art & Culture",
    ],
  },
] as const;

export function toBookTagSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const PREDEFINED_BY_SLUG = new Map<
  string,
  { name: string; slug: string; groupName: string }
>();

for (const group of BOOK_TAG_GROUPS) {
  for (const tagName of group.tags) {
    const slug = toBookTagSlug(tagName);
    PREDEFINED_BY_SLUG.set(slug, {
      name: tagName,
      slug,
      groupName: group.label,
    });
  }
}

export function findPredefinedBookTag(input: string) {
  const slug = toBookTagSlug(input);
  if (!slug) return null;
  return PREDEFINED_BY_SLUG.get(slug) || null;
}

export function isBooksCategory(category: unknown): boolean {
  return typeof category === "string" && category.trim().toLowerCase() === "books";
}

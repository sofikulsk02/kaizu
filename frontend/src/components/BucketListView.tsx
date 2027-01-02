"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Api,
  BookReadingStatus,
  BookTagMetadata,
  BucketItem,
} from "../lib/api";
import {
  Film,
  Flame,
  PlayCircle,
  BookOpen,
  MapPin,
  Tv,
  Headphones,
  FileText,
  LayoutGrid,
  Bookmark,
  Plus,
  Check,
  ExternalLink,
  MessageCircle,
  Pencil,
  Trash2,
  Search,
  X,
  Send,
  BookmarkCheck,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { Portal } from "./Portal";
import { BookTagSelector } from "./BookTagSelector";

const READING_STATUS_META: Record<
  BookReadingStatus,
  { label: string; bg: string; text: string }
> = {
  WANT_TO_READ: {
    label: "Want to Read",
    bg: "bg-slate-500/12",
    text: "text-slate-700 dark:text-slate-300",
  },
  CURRENTLY_READING: {
    label: "Currently Reading",
    bg: "bg-sky-500/15",
    text: "text-sky-700 dark:text-sky-300",
  },
  COMPLETED: {
    label: "Completed",
    bg: "bg-emerald-500/15",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  PAUSED: {
    label: "Paused",
    bg: "bg-amber-500/16",
    text: "text-amber-800 dark:text-amber-300",
  },
  DROPPED: {
    label: "Dropped",
    bg: "bg-rose-500/14",
    text: "text-rose-700 dark:text-rose-300",
  },
};

function isBooksCategoryName(category: string): boolean {
  return category.trim().toLowerCase() === "books";
}

const ANIMAL_ASSETS = [
  "/assets/rooster.png",
  "/assets/rabbit-carrot.png",
  "/assets/panda-bamboo.png",
  "/assets/panda-boat.png",
  "/assets/goat-leaf.png",
  "/assets/donkey-flowers.png",
] as const;

interface CategoryTheme {
  color: string;
  secondary: string;
  assetIndex: number;
  Icon: React.FC<{ className?: string }>;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Movies: { color: "#C85A32", secondary: "#F4A261", assetIndex: 0, Icon: Film },
  Anime: { color: "#7C3AED", secondary: "#A78BFA", assetIndex: 3, Icon: Flame },
  YouTube: { color: "#D6455D", secondary: "#FB7185", assetIndex: 1, Icon: PlayCircle },
  Books: { color: "#C97A16", secondary: "#F59E0B", assetIndex: 2, Icon: BookOpen },
  Places: { color: "#0284C7", secondary: "#38BDF8", assetIndex: 3, Icon: MapPin },
  Shows: { color: "#4F46E5", secondary: "#818CF8", assetIndex: 4, Icon: Tv },
  Podcasts: { color: "#0D9488", secondary: "#2DD4BF", assetIndex: 5, Icon: Headphones },
  Articles: { color: "#2563EB", secondary: "#60A5FA", assetIndex: 2, Icon: FileText },
  Other: { color: "#B5852A", secondary: "#E9C46A", assetIndex: 5, Icon: Bookmark },
};

const FALLBACK_COLORS = [
  { color: "#C85A32", secondary: "#F4A261" },
  { color: "#0284C7", secondary: "#38BDF8" },
  { color: "#7C3AED", secondary: "#A78BFA" },
  { color: "#C97A16", secondary: "#F59E0B" },
  { color: "#0D9488", secondary: "#2DD4BF" },
  { color: "#D6455D", secondary: "#FB7185" },
];

const PRESET_CATEGORIES = Object.keys(CATEGORY_THEMES);

function getCategoryTheme(category: string): CategoryTheme {
  const matched = Object.keys(CATEGORY_THEMES).find(
    (k) => k.toLowerCase() === category.trim().toLowerCase()
  );
  if (matched) return CATEGORY_THEMES[matched];

  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
  }
  const palette = FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
  return { ...palette, assetIndex: hash % ANIMAL_ASSETS.length, Icon: Bookmark };
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getLinkHostLabel(raw: string): string {
  try {
    const url = new URL(normalizeUrl(raw));
    return url.hostname.replace(/^www\./, "");
  } catch {
    return raw.slice(0, 28);
  }
}

let bucketSessionCache: BucketItem[] | null = null;
let bookTagMetaCache: BookTagMetadata | null = null;

export const BucketListView: React.FC = () => {
  const [items, setItems] = useState<BucketItem[]>(() => bucketSessionCache || []);
  const [bookMeta, setBookMeta] = useState<BookTagMetadata | null>(() => bookTagMetaCache);
  const [loading, setLoading] = useState<boolean>(() => bucketSessionCache === null);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "DONE">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Books-specific Filters
  const [bookStatusFilter, setBookStatusFilter] = useState<"ALL" | BookReadingStatus>("ALL");
  const [bookTagFilter, setBookTagFilter] = useState<string[]>([]);
  const [bookTagMatchMode, setBookTagMatchMode] = useState<"ANY" | "ALL">("ANY");
  const [openStatusMenuId, setOpenStatusMenuId] = useState<string | null>(null);

  // Add / Edit Item Modal
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<BucketItem | null>(null);
  const [formCategory, setFormCategory] = useState("Movies");
  const [customCategory, setCustomCategory] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formLink, setFormLink] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formComment, setFormComment] = useState("");
  const [formCompleted, setFormCompleted] = useState(false);
  const [formReadingStatus, setFormReadingStatus] = useState<BookReadingStatus>("WANT_TO_READ");
  const [formTags, setFormTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Inline comment composer per card
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [postingCommentId, setPostingCommentId] = useState<string | null>(null);

  const loadItems = useCallback(async (background = false) => {
    if (!background && bucketSessionCache === null) {
      setLoading(true);
    }
    setError(null);
    try {
      const [data, meta] = await Promise.all([
        Api.getBucketList(),
        Api.getBookTagMetadata(),
      ]);
      bucketSessionCache = data;
      bookTagMetaCache = meta;
      setItems(data);
      setBookMeta(meta);
    } catch (err: any) {
      setError(err.message || "Failed to load bucket list");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (bucketSessionCache !== null) {
      loadItems(true);
    } else {
      loadItems(false);
    }
  }, [loadItems]);

  // Collect all categories present + counts
  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const cat = item.category || "Other";
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    // Keep preset order first, then any custom categories sorted alphabetically
    const ordered: { category: string; count: number }[] = [];
    for (const preset of PRESET_CATEGORIES) {
      if (counts.has(preset)) {
        ordered.push({ category: preset, count: counts.get(preset)! });
        counts.delete(preset);
      }
    }
    for (const [cat, count] of Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    )) {
      ordered.push({ category: cat, count });
    }
    return ordered;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) return false;
      if (statusFilter === "PENDING" && item.isCompleted) return false;
      if (statusFilter === "DONE" && !item.isCompleted) return false;
      if (!q) return true;
      return (
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.link && item.link.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q) ||
        (item.tags && item.tags.some((t) => t.name.toLowerCase().includes(q))) ||
        item.comments.some((c) => c.content.toLowerCase().includes(q))
      );
    });
  }, [items, selectedCategory, statusFilter, searchQuery]);

  // All tags actually attached to saved Books (for clean, relevant Books tag filtering)
  const bookTagFilterOptions = useMemo(() => {
    const counts = new Map<string, { slug: string; name: string; count: number }>();
    for (const item of items) {
      if (!isBooksCategoryName(item.category)) continue;
      for (const tag of item.tags || []) {
        const prev = counts.get(tag.slug);
        if (prev) {
          prev.count += 1;
        } else {
          counts.set(tag.slug, { slug: tag.slug, name: tag.name, count: 1 });
        }
      }
    }
    return Array.from(counts.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [items]);

  const hasBookFiltersActive =
    bookStatusFilter !== "ALL" || bookTagFilter.length > 0;

  // Group visible items by category so user sees e.g. Movies section, then Books section
  const groupedSections = useMemo(() => {
    const groups = new Map<string, BucketItem[]>();
    for (const item of filteredItems) {
      const cat = item.category || "Other";
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(item);
    }

    // Apply Books-only reading status & tag filters inside Books section
    const booksKey = Array.from(groups.keys()).find((k) => isBooksCategoryName(k));
    if (booksKey) {
      const allBooksInSection = groups.get(booksKey)!;
      const filteredBooks = allBooksInSection.filter((book) => {
        const effectiveStatus: BookReadingStatus =
          book.readingStatus || (book.isCompleted ? "COMPLETED" : "WANT_TO_READ");
        if (bookStatusFilter !== "ALL" && effectiveStatus !== bookStatusFilter) {
          return false;
        }
        if (bookTagFilter.length > 0) {
          const bookSlugs = new Set((book.tags || []).map((t) => t.slug));
          const matches =
            bookTagMatchMode === "ALL"
              ? bookTagFilter.every((slug) => bookSlugs.has(slug))
              : bookTagFilter.some((slug) => bookSlugs.has(slug));
          if (!matches) return false;
        }
        return true;
      });
      groups.set(booksKey, filteredBooks);
    }

    const result: { category: string; items: BucketItem[] }[] = [];
    for (const preset of PRESET_CATEGORIES) {
      if (groups.has(preset)) {
        result.push({ category: preset, items: groups.get(preset)! });
        groups.delete(preset);
      }
    }
    for (const [cat, list] of Array.from(groups.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    )) {
      result.push({ category: cat, items: list });
    }
    return result;
  }, [filteredItems, bookStatusFilter, bookTagFilter, bookTagMatchMode]);

  const totalCount = items.length;
  const doneCount = useMemo(() => items.filter((i) => i.isCompleted).length, [items]);
  const pendingCount = totalCount - doneCount;

  // --- Handlers ---
  const openCreateModal = (defaultCat?: string) => {
    const chosenCat =
      defaultCat && defaultCat !== "ALL"
        ? defaultCat
        : selectedCategory !== "ALL"
        ? selectedCategory
        : "Movies";
    const isPreset = PRESET_CATEGORIES.includes(chosenCat);
    setEditingItem(null);
    setFormCategory(isPreset ? chosenCat : "__CUSTOM__");
    setCustomCategory(isPreset ? "" : chosenCat);
    setFormTitle("");
    setFormLink("");
    setFormDescription("");
    setFormComment("");
    setFormCompleted(false);
    setFormReadingStatus("WANT_TO_READ");
    setFormTags([]);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (item: BucketItem) => {
    const isPreset = PRESET_CATEGORIES.includes(item.category);
    setEditingItem(item);
    setFormCategory(isPreset ? item.category : "__CUSTOM__");
    setCustomCategory(isPreset ? "" : item.category);
    setFormTitle(item.title || "");
    setFormLink(item.link || "");
    setFormDescription(item.description || "");
    setFormComment("");
    setFormCompleted(item.isCompleted);
    setFormReadingStatus(
      item.readingStatus || (item.isCompleted ? "COMPLETED" : "WANT_TO_READ")
    );
    setFormTags((item.tags || []).map((t) => t.name));
    setFormError(null);
    setShowModal(true);
  };

  const handleToggleModalTag = (tagName: string) => {
    const key = tagName.trim().toLowerCase();
    setFormTags((prev) => {
      const exists = prev.some((t) => t.trim().toLowerCase() === key);
      if (exists) {
        return prev.filter((t) => t.trim().toLowerCase() !== key);
      }
      return [...prev, tagName.trim()];
    });
  };

  const handleAddCustomModalTag = async (rawName: string) => {
    const createdTag = await Api.createBookTag(rawName);
    setBookMeta((prev) => {
      if (!prev) return prev;
      if (!createdTag.isCustom) return prev;
      const exists = prev.customTags.some((t) => t.slug === createdTag.slug);
      if (exists) return prev;
      const updated: BookTagMetadata = {
        ...prev,
        customTags: [...prev.customTags, createdTag].sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
      };
      bookTagMetaCache = updated;
      return updated;
    });
    setFormTags((prev) => {
      const exists = prev.some(
        (t) => t.trim().toLowerCase() === createdTag.name.toLowerCase()
      );
      return exists ? prev : [...prev, createdTag.name];
    });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategory =
      formCategory === "__CUSTOM__" ? customCategory.trim() || "Other" : formCategory;
    const isBooks = isBooksCategoryName(resolvedCategory);

    if (
      !formTitle.trim() &&
      !formLink.trim() &&
      !formDescription.trim() &&
      (!formComment.trim() || editingItem) &&
      (!isBooks || formTags.length === 0)
    ) {
      setFormError("Fill in at least a name, link, description, or comment.");
      return;
    }

    const effectiveCompleted = isBooks
      ? formCompleted || formReadingStatus === "COMPLETED"
      : formCompleted;
    const effectiveReadingStatus: BookReadingStatus | null = isBooks
      ? effectiveCompleted
        ? "COMPLETED"
        : formReadingStatus
      : null;

    setSaving(true);
    setFormError(null);
    try {
      if (editingItem) {
        const updated = await Api.updateBucketItem(editingItem.id, {
          category: resolvedCategory,
          title: formTitle.trim() || null,
          link: formLink.trim() || null,
          description: formDescription.trim() || null,
          isCompleted: effectiveCompleted,
          ...(isBooks
            ? { readingStatus: effectiveReadingStatus, tags: formTags }
            : { readingStatus: null, tags: [] }),
        });
        setItems((prev) => {
          const next = prev.map((it) => (it.id === updated.id ? updated : it));
          bucketSessionCache = next;
          return next;
        });
      } else {
        const created = await Api.createBucketItem({
          category: resolvedCategory,
          title: formTitle.trim() || null,
          link: formLink.trim() || null,
          description: formDescription.trim() || null,
          isCompleted: effectiveCompleted,
          ...(isBooks
            ? { readingStatus: effectiveReadingStatus, tags: formTags }
            : {}),
          comment: formComment.trim() || null,
        });
        setItems((prev) => {
          const next = [created, ...prev];
          bucketSessionCache = next;
          return next;
        });
      }
      if (isBooks) {
        Api.getBookTagMetadata()
          .then((meta) => {
            bookTagMetaCache = meta;
            setBookMeta(meta);
          })
          .catch(() => {});
      }
      setShowModal(false);
    } catch (err: any) {
      setFormError(err.message || "Failed to save item");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (item: BucketItem) => {
    const nextDone = !item.isCompleted;
    const isBooks = isBooksCategoryName(item.category);
    const nextReadingStatus: BookReadingStatus | null = isBooks
      ? nextDone
        ? "COMPLETED"
        : "WANT_TO_READ"
      : item.readingStatus;

    // Optimistic update (card stays visible in place)
    setItems((prev) => {
      const next = prev.map((it) =>
        it.id === item.id
          ? { ...it, isCompleted: nextDone, readingStatus: nextReadingStatus }
          : it
      );
      bucketSessionCache = next;
      return next;
    });
    try {
      const updated = await Api.updateBucketItem(item.id, {
        isCompleted: nextDone,
        ...(isBooks ? { readingStatus: nextReadingStatus } : {}),
      });
      setItems((prev) => {
        const next = prev.map((it) => (it.id === updated.id ? updated : it));
        bucketSessionCache = next;
        return next;
      });
    } catch (err: any) {
      setError(err.message || "Failed to update status");
      await loadItems(true);
    }
  };

  const handleChangeBookStatus = async (item: BucketItem, status: BookReadingStatus) => {
    setOpenStatusMenuId(null);
    const nextDone = status === "COMPLETED";
    setItems((prev) => {
      const next = prev.map((it) =>
        it.id === item.id
          ? { ...it, readingStatus: status, isCompleted: nextDone }
          : it
      );
      bucketSessionCache = next;
      return next;
    });
    try {
      const updated = await Api.updateBucketItem(item.id, {
        readingStatus: status,
        isCompleted: nextDone,
      });
      setItems((prev) => {
        const next = prev.map((it) => (it.id === updated.id ? updated : it));
        bucketSessionCache = next;
        return next;
      });
    } catch (err: any) {
      setError(err.message || "Failed to update reading status");
      await loadItems(true);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm("Remove this item from your bucket list?")) return;
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      bucketSessionCache = next;
      return next;
    });
    try {
      await Api.deleteBucketItem(id);
    } catch (err: any) {
      setError(err.message || "Failed to delete item");
      await loadItems(true);
    }
  };

  const handleAddComment = async (itemId: string, e: React.FormEvent) => {
    e.preventDefault();
    const draft = (commentDrafts[itemId] || "").trim();
    if (!draft) return;

    setPostingCommentId(itemId);
    try {
      const created = await Api.addBucketComment(itemId, draft);
      setItems((prev) => {
        const next = prev.map((it) =>
          it.id === itemId ? { ...it, comments: [...it.comments, created] } : it
        );
        bucketSessionCache = next;
        return next;
      });
      setCommentDrafts((prev) => ({ ...prev, [itemId]: "" }));
    } catch (err: any) {
      setError(err.message || "Failed to add comment");
    } finally {
      setPostingCommentId(null);
    }
  };

  const handleDeleteComment = async (itemId: string, commentId: string) => {
    setItems((prev) => {
      const next = prev.map((it) =>
        it.id === itemId
          ? { ...it, comments: it.comments.filter((c) => c.id !== commentId) }
          : it
      );
      bucketSessionCache = next;
      return next;
    });
    try {
      await Api.deleteBucketComment(itemId, commentId);
    } catch (err: any) {
      setError(err.message || "Failed to delete comment");
      await loadItems(true);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-heading)] flex items-center gap-2">
              <BookmarkCheck className="h-5 w-5 sm:h-6 sm:w-6 text-[#C85A32]" />
              <span>Bucket List</span>
            </h1>
            <p className="hidden sm:block text-xs text-[var(--text-muted)]">
              Movies, Anime, YouTube videos, books, places to visit, and recommendations worth remembering.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="sm:hidden rounded-full px-4 py-2 text-xs font-bold bg-[#2B3440] text-white shadow-sm active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="hidden sm:inline-flex rounded-full px-5 py-2.5 text-xs font-bold bg-[#2B3440] text-white shadow-sm hover:bg-[#1E252E] active:scale-95 transition-all items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Recommendation</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#E46458]/12 px-4 py-3 text-xs font-semibold text-[#B83227] dark:text-[#F59B92] flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search + Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder="Search movies, books, links, or comments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="paper-input w-full rounded-full pl-9 pr-4 py-2 text-xs bg-[var(--surface-primary)]/90"
          />
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
          {[
            { key: "ALL", label: `All (${totalCount})`, color: "#2B3440" },
            { key: "PENDING", label: `Explore (${pendingCount})`, color: "#C97A16" },
            { key: "DONE", label: `Done (${doneCount})`, color: "#10B981" },
          ].map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key as any)}
                style={active ? { backgroundColor: pill.color, color: "#FFFFFF" } : undefined}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-all text-center ${
                  active
                    ? "shadow-2xs"
                    : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Warm Horizontal Category Filter Pills */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setSelectedCategory("ALL")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all shrink-0 inline-flex items-center gap-1.5 ${
            selectedCategory === "ALL"
              ? "bg-[#2B3440] text-white shadow-2xs"
              : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>All Categories</span>
        </button>

        {categoryStats.map(({ category, count }) => {
          const theme = getCategoryTheme(category);
          const CatIcon = theme.Icon;
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(active ? "ALL" : category)}
              style={
                active
                  ? {
                      backgroundColor: theme.color,
                      color: "#FFFFFF",
                    }
                  : undefined
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all shrink-0 inline-flex items-center gap-1.5 ${
                active
                  ? "shadow-xs"
                  : "bg-[var(--surface-primary)]/85 text-[var(--text-heading)] hover:bg-[var(--surface-primary)]"
              }`}
            >
              <span style={!active ? { color: theme.color } : undefined}>
                <CatIcon className="h-3.5 w-3.5" />
              </span>
              <span>{category}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                  active ? "bg-white/25 text-white" : "bg-black/5 dark:bg-white/10 text-[var(--text-muted)]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      {loading && items.length === 0 ? (
        <div className="rounded-3xl bg-[var(--surface-primary)]/70 p-8 text-center text-xs text-[var(--text-muted)] animate-pulse">
          Loading your bucket list...
        </div>
      ) : groupedSections.length === 0 ? (
        <div
          className="rounded-3xl p-7 sm:p-10 text-center space-y-3"
          style={{
            backgroundColor: "color-mix(in srgb, var(--surface-primary) 91%, #F4A261 9%)",
          }}
        >
          <div className="flex justify-center items-end gap-2.5">
            <img
              src="/assets/rooster.png"
              alt=""
              className="h-9 w-9 object-contain drop-shadow-xs -rotate-6"
            />
            <img
              src="/assets/panda-boat.png"
              alt=""
              className="h-12 w-12 object-contain drop-shadow-xs"
            />
            <img
              src="/assets/rabbit-carrot.png"
              alt=""
              className="h-9 w-9 object-contain drop-shadow-xs rotate-6"
            />
          </div>
          <div className="font-extrabold text-sm sm:text-base text-[var(--text-heading)]">
            {items.length === 0 ? "Your Bucket List is empty" : "Nothing matched this filter"}
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {items.length === 0
              ? "Save movies to watch, YouTube links, books to read, and places to visit—with quick comments and checkmarks."
              : "Try clearing the search or choosing another category."}
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-2">
            {["Movies", "Anime", "YouTube", "Books", "Places"].map((preset) => {
              const t = getCategoryTheme(preset);
              const Icon = t.Icon;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => openCreateModal(preset)}
                  style={{
                    backgroundColor: t.color,
                  }}
                  className="rounded-full px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5 shadow-2xs hover:opacity-95"
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>+ {preset}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {groupedSections.map(({ category, items: catItems }, secIdx) => {
            const theme = getCategoryTheme(category);
            const CatIcon = theme.Icon;
            const catDone = catItems.filter((i) => i.isCompleted).length;

            return (
              <section
                key={category}
                className={
                  secIdx > 0
                    ? "pt-6 border-t border-[var(--border-subtle)]/90 space-y-4"
                    : "space-y-4"
                }
              >
                {/* Category Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-7 w-7 sm:h-8 sm:w-8 rounded-xl flex items-center justify-center text-white shadow-2xs shrink-0"
                      style={{
                        backgroundColor: theme.color,
                      }}
                    >
                      <CatIcon className="h-4 w-4" />
                    </span>
                    <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)] truncate">
                      {category}
                    </h2>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0"
                      style={{
                        backgroundColor: `${theme.color}18`,
                        color: theme.color,
                      }}
                    >
                      {catDone > 0 ? `${catDone}/${catItems.length} completed` : `${catItems.length}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCreateModal(category)}
                    className="rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition-all hover:opacity-90 shrink-0"
                    style={{
                      backgroundColor: `${theme.color}16`,
                      color: theme.color,
                    }}
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add</span>
                  </button>
                </div>

                {/* Books-only Reading Status & Tag Filter Strip */}
                {isBooksCategoryName(category) && (
                  <div className="rounded-2xl bg-[var(--surface-primary)]/70 p-3 space-y-2.5 border border-[var(--border-subtle)]/70">
                    {/* Reading Status Filter Row */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                        {(
                          [
                            { key: "ALL", label: "All Books" },
                            { key: "WANT_TO_READ", label: "Want to Read" },
                            { key: "CURRENTLY_READING", label: "Currently Reading" },
                            { key: "COMPLETED", label: "Completed" },
                            { key: "PAUSED", label: "Paused" },
                            { key: "DROPPED", label: "Dropped" },
                          ] as const
                        ).map((st) => {
                          const active = bookStatusFilter === st.key;
                          return (
                            <button
                              key={st.key}
                              type="button"
                              onClick={() => setBookStatusFilter(st.key)}
                              style={
                                active
                                  ? { backgroundColor: "#2B3440", color: "#FFFFFF" }
                                  : undefined
                              }
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all shrink-0 ${
                                active
                                  ? "shadow-2xs"
                                  : "bg-[var(--surface-primary)]/85 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                              }`}
                            >
                              {st.label}
                            </button>
                          );
                        })}
                      </div>

                      {hasBookFiltersActive && (
                        <button
                          type="button"
                          onClick={() => {
                            setBookStatusFilter("ALL");
                            setBookTagFilter([]);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E46458]/12 text-[#B83227] dark:text-[#F59B92] hover:bg-[#E46458]/20 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset filters</span>
                        </button>
                      )}
                    </div>

                    {/* Book Tag Filter Pills */}
                    {bookTagFilterOptions.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-black/5 dark:border-white/10">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mr-1">
                          Tags:
                        </span>
                        {bookTagFilterOptions.map((tagOpt) => {
                          const active = bookTagFilter.includes(tagOpt.slug);
                          return (
                            <button
                              key={tagOpt.slug}
                              type="button"
                              onClick={() =>
                                setBookTagFilter((prev) =>
                                  prev.includes(tagOpt.slug)
                                    ? prev.filter((s) => s !== tagOpt.slug)
                                    : [...prev, tagOpt.slug]
                                )
                              }
                              style={
                                active
                                  ? { backgroundColor: theme.color, color: "#FFFFFF" }
                                  : undefined
                              }
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-all inline-flex items-center gap-1 ${
                                active
                                  ? "shadow-2xs"
                                  : "bg-[var(--surface-primary)]/90 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                              }`}
                            >
                              <span>{tagOpt.name}</span>
                              <span className={`text-[10px] ${active ? "opacity-85" : "text-[var(--text-muted)]"}`}>
                                {tagOpt.count}
                              </span>
                            </button>
                          );
                        })}

                        {bookTagFilter.length >= 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setBookTagMatchMode((m) => (m === "ANY" ? "ALL" : "ANY"))
                            }
                            className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer border border-[var(--border-subtle)]"
                            title="Switch between matching any selected tag or all selected tags"
                          >
                            Match: {bookTagMatchMode === "ANY" ? "Any tag" : "All tags"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Cards inside Category */}
                {catItems.length === 0 && isBooksCategoryName(category) ? (
                  <div
                    className="rounded-2xl p-6 text-center space-y-2"
                    style={{
                      backgroundColor: `color-mix(in srgb, var(--surface-primary) 92%, ${theme.secondary} 8%)`,
                    }}
                  >
                    <p className="text-xs font-bold text-[var(--text-heading)]">
                      No books match the selected filters
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setBookStatusFilter("ALL");
                        setBookTagFilter([]);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#2B3440] text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset book filters</span>
                    </button>
                  </div>
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-4 sm:gap-5 pt-1">
                  {catItems.map((item, cardIdx) => {
                    const cardAsset =
                      ANIMAL_ASSETS[(theme.assetIndex + cardIdx) % ANIMAL_ASSETS.length];
                    const displayTitle =
                      item.title ||
                      (item.link ? getLinkHostLabel(item.link) : null) ||
                      (item.description ? item.description.slice(0, 60) : "Saved recommendation");
                    const isBook = isBooksCategoryName(item.category);
                    const bookStatus: BookReadingStatus =
                      item.readingStatus || (item.isCompleted ? "COMPLETED" : "WANT_TO_READ");
                    const statusBadge = READING_STATUS_META[bookStatus];

                    return (
                      <div
                        key={item.id}
                        className="group relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all shadow-2xs hover:shadow-md"
                        style={{
                          backgroundColor: `color-mix(in srgb, var(--surface-primary) 90%, ${theme.secondary} 10%)`,
                        }}
                      >
                        {/* Floating Completed Tag + Glowing Top-Right Checkmark */}
                        <div className="absolute -top-2.5 right-3 z-20 flex items-center gap-1.5">
                          {item.isCompleted && (
                            <button
                              type="button"
                              onClick={() => handleToggleCompleted(item)}
                              title="Completed — tap to undo"
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide bg-white dark:bg-[#1B2420] text-[#059669] dark:text-[#34D399] shadow-[0_2px_10px_rgba(16,185,129,0.28)] ring-1 ring-[#10B981]/35 cursor-pointer transition-transform hover:scale-105"
                            >
                              Completed
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleCompleted(item)}
                            aria-label={item.isCompleted ? "Mark as not done" : "Mark as completed"}
                            title={item.isCompleted ? "Completed — tap to undo" : "Mark as completed"}
                            className={`h-7 w-7 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                              item.isCompleted
                                ? "bg-[#10B981] text-white ring-2 ring-white dark:ring-[#121A17] shadow-[0_0_16px_rgba(16,185,129,0.8)]"
                                : "bg-[var(--surface-primary)] border-2 text-transparent hover:text-[var(--text-muted)] shadow-xs"
                            }`}
                            style={!item.isCompleted ? { borderColor: `${theme.color}70` } : undefined}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </button>
                        </div>

                        <div className="space-y-2.5 pt-0.5">
                          {/* Card Title */}
                          <div className="pr-10 space-y-1.5">
                            <h3 className="text-sm sm:text-base font-extrabold leading-snug break-words text-[var(--text-heading)]">
                              {displayTitle}
                            </h3>

                            {/* Books-only Reading Status Quick Selector */}
                            {isBook && (
                              <div className="relative inline-block">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenStatusMenuId((prev) =>
                                      prev === item.id ? null : item.id
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold cursor-pointer transition-opacity hover:opacity-85 ${statusBadge.bg} ${statusBadge.text}`}
                                >
                                  <span>{statusBadge.label}</span>
                                  <ChevronDown className="h-2.5 w-2.5" />
                                </button>

                                {openStatusMenuId === item.id && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="absolute left-0 mt-1 z-30 w-40 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl py-1"
                                  >
                                    {(Object.keys(READING_STATUS_META) as BookReadingStatus[]).map(
                                      (statusKey) => {
                                        const meta = READING_STATUS_META[statusKey];
                                        const active = bookStatus === statusKey;
                                        return (
                                          <button
                                            key={statusKey}
                                            type="button"
                                            onClick={() => handleChangeBookStatus(item, statusKey)}
                                            className={`w-full px-3 py-1.5 text-left text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer ${
                                              active
                                                ? "bg-[#C97A16]/12 text-[#9A5D12] dark:text-[#F5C57A]"
                                                : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                                            }`}
                                          >
                                            <span>{meta.label}</span>
                                            {active && <Check className="h-3 w-3" />}
                                          </button>
                                        );
                                      }
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Card Body + Cute Character Artwork */}
                          <div className="flex items-end justify-between gap-2.5">
                            <div className="min-w-0 flex-1 space-y-2">
                              {item.description && (
                                <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words">
                                  {item.description}
                                </p>
                              )}

                              {/* Books-only Tags */}
                              {isBook && item.tags && item.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {item.tags.map((tag) => {
                                    const isFiltered = bookTagFilter.includes(tag.slug);
                                    return (
                                      <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() =>
                                          setBookTagFilter((prev) =>
                                            prev.includes(tag.slug)
                                              ? prev.filter((s) => s !== tag.slug)
                                              : [...prev, tag.slug]
                                          )
                                        }
                                        title={
                                          isFiltered
                                            ? `Remove "${tag.name}" filter`
                                            : `Filter books by "${tag.name}"`
                                        }
                                        style={
                                          isFiltered
                                            ? { backgroundColor: theme.color, color: "#FFFFFF" }
                                            : undefined
                                        }
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                                          isFiltered
                                            ? "shadow-2xs"
                                            : "bg-[var(--surface-primary)]/85 text-[#9A5D12] dark:text-[#F5C57A] hover:bg-[var(--surface-primary)]"
                                        }`}
                                      >
                                        {tag.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {item.link && (
                                <div>
                                  <a
                                    href={normalizeUrl(item.link)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--surface-primary)]/90 hover:bg-[var(--surface-primary)] shadow-2xs transition-all max-w-full"
                                    style={{ color: theme.color }}
                                  >
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{getLinkHostLabel(item.link)}</span>
                                  </a>
                                </div>
                              )}
                            </div>

                            <img
                              src={cardAsset}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="pointer-events-none select-none h-10 w-10 sm:h-11 sm:w-11 object-contain shrink-0 drop-shadow-2xs group-hover:scale-105 transition-transform"
                            />
                          </div>
                        </div>

                        {/* Comments Footer + Subtle Edit/Delete Controls */}
                        <div className="pt-2 border-t border-black/5 dark:border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCommentsId((prev) =>
                                    prev === item.id ? null : item.id
                                  )
                                }
                                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-heading)] cursor-pointer"
                              >
                                <MessageCircle className="h-3.5 w-3.5" style={{ color: theme.color }} />
                                <span>
                                  {item.comments.length > 0
                                    ? `${item.comments.length} comment${item.comments.length > 1 ? "s" : ""}`
                                    : "Add comment"}
                                </span>
                              </button>

                              {item.comments.length > 0 && expandedCommentsId !== item.id && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedCommentsId(item.id)}
                                  className="text-[11px] font-bold cursor-pointer hover:underline"
                                  style={{ color: theme.color }}
                                >
                                  + Reply
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/80 cursor-pointer transition-colors"
                                title="Edit item"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id)}
                                className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[#E46458] hover:bg-[#E46458]/10 cursor-pointer transition-colors"
                                title="Delete item"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {item.comments.length > 0 && (
                            <div className="space-y-1.5">
                              {item.comments.map((comment) => (
                                <div
                                  key={comment.id}
                                  className="group/c flex items-start justify-between gap-2 rounded-xl bg-[var(--surface-primary)]/75 px-2.5 py-1.5 text-xs"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[var(--text-heading)] leading-snug break-words">
                                      {comment.content}
                                    </p>
                                    <span className="text-[10px] text-[var(--text-muted)]">
                                      {new Date(comment.createdAt).toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(item.id, comment.id)}
                                    className="p-1 rounded-full text-[var(--text-muted)] hover:text-[#E46458] cursor-pointer sm:opacity-60 group-hover/c:opacity-100 shrink-0"
                                    title="Delete comment"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {expandedCommentsId === item.id && (
                            <form
                              onSubmit={(e) => handleAddComment(item.id, e)}
                              className="flex items-center gap-1.5 pt-0.5"
                            >
                              <input
                                type="text"
                                placeholder="Write a comment or note..."
                                value={commentDrafts[item.id] || ""}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                className="paper-input flex-1 rounded-full px-3 py-1.5 text-xs bg-[var(--surface-primary)]/95 min-w-0"
                              />
                              <button
                                type="submit"
                                disabled={
                                  postingCommentId === item.id ||
                                  !(commentDrafts[item.id] || "").trim()
                                }
                                style={{ backgroundColor: theme.color }}
                                className="h-8 w-8 rounded-full flex items-center justify-center text-white shadow-2xs disabled:opacity-45 cursor-pointer shrink-0 transition-opacity"
                                title="Post comment"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* MODAL: ADD / EDIT BUCKET ITEM (All fields optional) */}
      {showModal && (() => {
        const activeThemeCat =
          formCategory === "__CUSTOM__" ? customCategory || "Other" : formCategory;
        const theme = getCategoryTheme(activeThemeCat);

        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-3 sm:p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowModal(false);
              }}
            >
              <div
                className="flex min-h-full items-center justify-center pt-6 pb-6"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowModal(false);
                }}
              >
                <div
                  className="paper-modal w-full max-w-md p-5 sm:p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl my-auto"
                  style={{
                    backgroundColor: `color-mix(in srgb, var(--surface-primary) 92%, ${theme.secondary} 8%)`,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-[var(--text-heading)]">
                        {editingItem ? "Edit Bucket Item" : "Add to Bucket List"}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Name, link, description, and comments are all optional
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {formError && (
                    <div className="rounded-2xl bg-[#E46458]/14 px-3.5 py-2.5 text-xs font-semibold text-[#B83227] dark:text-[#F59B92]">
                      {formError}
                    </div>
                  )}

                  <form onSubmit={handleSaveItem} className="space-y-3.5">
                    {/* Category Picker */}
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Category
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_CATEGORIES.map((cat) => {
                          const t = getCategoryTheme(cat);
                          const CatIcon = t.Icon;
                          const active = formCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setFormCategory(cat)}
                              style={
                                active
                                  ? {
                                      backgroundColor: t.color,
                                      color: "#FFFFFF",
                                      borderColor: t.color,
                                    }
                                  : undefined
                              }
                              className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer border transition-all inline-flex items-center gap-1 ${
                                active
                                  ? "shadow-2xs"
                                  : "bg-[var(--surface-primary)]/85 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                              }`}
                            >
                              <span style={!active ? { color: t.color } : undefined}>
                                <CatIcon className="h-3 w-3" />
                              </span>
                              <span>{cat}</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setFormCategory("__CUSTOM__")}
                          className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                            formCategory === "__CUSTOM__"
                              ? "bg-[#2B3440] border-[#2B3440] text-white"
                              : "bg-[var(--surface-primary)]/85 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                          }`}
                        >
                          + Custom
                        </button>
                      </div>

                      {formCategory === "__CUSTOM__" && (
                        <input
                          type="text"
                          placeholder="e.g. Games, Food, Courses..."
                          value={customCategory}
                          onChange={(e) => setCustomCategory(e.target.value)}
                          className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90 mt-2"
                        />
                      )}
                    </div>

                    {/* Optional Name */}
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                        Name (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Interstellar, Atomic Habits, Kyoto..."
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                        autoFocus
                      />
                    </div>

                    {/* Optional Link */}
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                        Link (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="https://youtube.com/... or any URL"
                        value={formLink}
                        onChange={(e) => setFormLink(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    {/* Optional Description */}
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                        Description (Optional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Why you saved it or what it's about..."
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90 resize-none"
                      />
                    </div>

                    {/* Optional Initial Comment */}
                    {!editingItem && (
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1">
                          Comment (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Recommended by friend / Must visit in winter"
                          value={formComment}
                          onChange={(e) => setFormComment(e.target.value)}
                          className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                        />
                      </div>
                    )}

                    {/* Book-only Reading Status & Tagging Interface */}
                    {isBooksCategoryName(activeThemeCat) && bookMeta && (
                      <BookTagSelector
                        groups={bookMeta.groups}
                        customTags={bookMeta.customTags}
                        statuses={bookMeta.statuses}
                        selectedTags={formTags}
                        onToggleTag={handleToggleModalTag}
                        onClearTags={() => setFormTags([])}
                        onAddCustomTag={handleAddCustomModalTag}
                        readingStatus={formReadingStatus}
                        onChangeReadingStatus={(status) => {
                          setFormReadingStatus(status);
                          setFormCompleted(status === "COMPLETED");
                        }}
                        accentColor={theme.color}
                      />
                    )}

                    {/* Completion Checkmark Toggle */}
                    <label className="flex items-center gap-2.5 text-xs font-bold text-[var(--text-heading)] cursor-pointer select-none pt-0.5">
                      <input
                        type="checkbox"
                        checked={formCompleted}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormCompleted(checked);
                          if (isBooksCategoryName(activeThemeCat)) {
                            setFormReadingStatus(
                              checked
                                ? "COMPLETED"
                                : formReadingStatus === "COMPLETED"
                                ? "WANT_TO_READ"
                                : formReadingStatus
                            );
                          }
                        }}
                        className="h-4 w-4 rounded accent-[#1B8A6B]"
                      />
                      <span>
                        {isBooksCategoryName(activeThemeCat)
                          ? "Already read"
                          : "Already done / watched / visited"}
                      </span>
                    </label>

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowModal(false)}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        style={{
                          backgroundColor: theme.color,
                        }}
                        className="rounded-full px-5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer hover:opacity-95"
                      >
                        {saving ? "Saving..." : editingItem ? "Save Changes" : "Save Item"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Portal>
        );
      })()}
    </div>
  );
};

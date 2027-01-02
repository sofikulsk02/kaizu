"use client";

import React, { useState, useMemo } from "react";
import {
  BookReadingStatus,
  BookTagGroup,
  BookTagItem,
} from "../lib/api";
import { Check, Plus, Search, Tag, X } from "lucide-react";

interface BookTagSelectorProps {
  groups: BookTagGroup[];
  customTags: BookTagItem[];
  statuses: { value: BookReadingStatus; label: string }[];
  selectedTags: string[];
  onToggleTag: (tagName: string) => void;
  onClearTags: () => void;
  onAddCustomTag: (name: string) => Promise<void>;
  readingStatus: BookReadingStatus;
  onChangeReadingStatus: (status: BookReadingStatus) => void;
  accentColor?: string;
}

function normalizeTagKey(name: string): string {
  return name.trim().toLowerCase();
}

export const BookTagSelector: React.FC<BookTagSelectorProps> = ({
  groups,
  customTags,
  statuses,
  selectedTags,
  onToggleTag,
  onClearTags,
  onAddCustomTag,
  readingStatus,
  onChangeReadingStatus,
  accentColor = "#C97A16",
}) => {
  const [tagSearch, setTagSearch] = useState("");
  const [customTagInput, setCustomTagInput] = useState("");
  const [addingCustom, setAddingCustom] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const selectedKeys = useMemo(
    () => new Set(selectedTags.map(normalizeTagKey)),
    [selectedTags]
  );

  const filteredGroups = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    return groups
      .map((g) => ({
        ...g,
        tags: q ? g.tags.filter((t) => t.toLowerCase().includes(q)) : g.tags,
      }))
      .filter((g) => g.tags.length > 0);
  }, [groups, tagSearch]);

  const filteredCustomTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    const predefinedSet = new Set(
      groups.flatMap((g) => g.tags.map(normalizeTagKey))
    );
    const merged = new Map<string, string>();

    for (const ct of customTags) {
      if (!predefinedSet.has(normalizeTagKey(ct.name))) {
        merged.set(normalizeTagKey(ct.name), ct.name);
      }
    }
    for (const st of selectedTags) {
      if (!predefinedSet.has(normalizeTagKey(st))) {
        merged.set(normalizeTagKey(st), st);
      }
    }

    const list = Array.from(merged.values()).sort((a, b) => a.localeCompare(b));
    return q ? list.filter((t) => t.toLowerCase().includes(q)) : list;
  }, [customTags, selectedTags, groups, tagSearch]);

  const handleCreateCustom = async () => {
    const trimmed = customTagInput.trim();
    if (!trimmed) return;
    setAddingCustom(true);
    setCustomError(null);
    try {
      await onAddCustomTag(trimmed);
      setCustomTagInput("");
    } catch (err: any) {
      setCustomError(err?.message || "Could not add tag");
    } finally {
      setAddingCustom(false);
    }
  };

  return (
    <div className="space-y-3.5 rounded-2xl bg-[var(--surface-primary)]/65 p-3.5 border border-[var(--border-subtle)]/70">
      {/* Reading Status */}
      <div>
        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
          Reading Status
        </label>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((st) => {
            const active = readingStatus === st.value;
            return (
              <button
                key={st.value}
                type="button"
                onClick={() => onChangeReadingStatus(st.value)}
                style={
                  active
                    ? { backgroundColor: "#2B3440", borderColor: "#2B3440", color: "#FFFFFF" }
                    : undefined
                }
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition-all ${
                  active
                    ? "shadow-2xs"
                    : "bg-[var(--surface-primary)]/90 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-heading)]"
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Book Tags Header + Search */}
      <div className="space-y-2 pt-1 border-t border-black/5 dark:border-white/10">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            <Tag className="h-3 w-3" style={{ color: accentColor }} />
            <span>Book Tags ({selectedTags.length} selected)</span>
          </span>
          {selectedTags.length > 0 && (
            <button
              type="button"
              onClick={onClearTags}
              className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-heading)] inline-flex items-center gap-0.5 cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Tag Search + Add Custom Tag */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search tags..."
              value={tagSearch}
              onChange={(e) => setTagSearch(e.target.value)}
              className="paper-input w-full rounded-full pl-8 pr-3 py-1.5 text-xs bg-[var(--surface-primary)]/95"
            />
          </div>

          <div className="flex items-center gap-1">
            <input
              type="text"
              placeholder="New custom tag..."
              value={customTagInput}
              onChange={(e) => {
                setCustomTagInput(e.target.value);
                if (customError) setCustomError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateCustom();
                }
              }}
              className="paper-input flex-1 min-w-0 rounded-full px-3 py-1.5 text-xs bg-[var(--surface-primary)]/95"
            />
            <button
              type="button"
              onClick={handleCreateCustom}
              disabled={addingCustom || !customTagInput.trim()}
              style={{ backgroundColor: accentColor }}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-bold text-white inline-flex items-center gap-0.5 shrink-0 disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {customError && (
          <p className="text-[11px] font-semibold text-[#B83227] dark:text-[#F59B92]">
            {customError}
          </p>
        )}

        {/* Grouped Tag Pills */}
        <div className="max-h-52 overflow-y-auto space-y-2.5 pr-1 pt-0.5">
          {filteredCustomTags.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                Custom
              </div>
              <div className="flex flex-wrap gap-1.5">
                {filteredCustomTags.map((tagName) => {
                  const isSelected = selectedKeys.has(normalizeTagKey(tagName));
                  return (
                    <button
                      key={tagName}
                      type="button"
                      onClick={() => onToggleTag(tagName)}
                      style={
                        isSelected
                          ? { backgroundColor: accentColor, borderColor: accentColor, color: "#FFFFFF" }
                          : undefined
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition-all inline-flex items-center gap-1 ${
                        isSelected
                          ? "shadow-2xs"
                          : "bg-[var(--surface-primary)]/90 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-heading)]"
                      }`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      <span>{tagName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredGroups.map((group) => (
            <div key={group.key} className="space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {group.label}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.tags.map((tagName) => {
                  const isSelected = selectedKeys.has(normalizeTagKey(tagName));
                  return (
                    <button
                      key={tagName}
                      type="button"
                      onClick={() => onToggleTag(tagName)}
                      style={
                        isSelected
                          ? { backgroundColor: accentColor, borderColor: accentColor, color: "#FFFFFF" }
                          : undefined
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition-all inline-flex items-center gap-1 ${
                        isSelected
                          ? "shadow-2xs"
                          : "bg-[var(--surface-primary)]/90 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-heading)]"
                      }`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      <span>{tagName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredGroups.length === 0 && filteredCustomTags.length === 0 && (
            <p className="text-xs text-[var(--text-muted)] py-2 text-center">
              No tags match &quot;{tagSearch}&quot; — add it above as a custom tag.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

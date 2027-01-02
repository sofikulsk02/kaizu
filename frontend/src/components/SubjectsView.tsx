"use client";

import React, { useState, useRef } from "react";
import { Subject } from "../lib/api";
import { BookOpen, Plus, Search, ArrowRight, Layers, GripVertical } from "lucide-react";

const SUBJECT_BIRDS = [
  "/assets/bird-parrot.png",
  "/assets/bird-toucan-watercolor.png",
  "/assets/bird-heron.png",
  "/assets/bird-pelican.png",
  "/assets/bird-flamingo.png",
  "/assets/bird-dance.png",
  "/assets/bird-ostrich.png",
  "/assets/bird-crow.png",
] as const;

const SUBJECT_CARD_THEMES = [
  {
    avatarBg: "bg-[#225447]",
    cardStyle: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 0%, color-mix(in srgb, var(--surface-primary) 78%, #69998A 22%) 100%)",
    },
    pillClass: "bg-[#225447]/12 text-[var(--forest-green)] border-[#225447]/20",
    btnClass: "bg-[#225447]/12 text-[var(--forest-green)] group-hover:bg-[#225447] group-hover:text-white",
    tree: "/trees/trees-trio.png",
  },
  {
    avatarBg: "bg-[#E46458]",
    cardStyle: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #E46458 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, #E46458 18%) 100%)",
    },
    pillClass: "bg-[#E46458]/14 text-[#C24136] border-[#E46458]/25",
    btnClass: "bg-[#E46458]/14 text-[#C24136] group-hover:bg-[#E46458] group-hover:text-white",
    tree: "/trees/tree-oak.png",
  },
  {
    avatarBg: "bg-[#2C6E7E]",
    cardStyle: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 0%, color-mix(in srgb, var(--surface-primary) 80%, #5BA2B3 20%) 100%)",
    },
    pillClass: "bg-[#2C6E7E]/14 text-[#235D6B] border-[#2C6E7E]/25",
    btnClass: "bg-[#2C6E7E]/14 text-[#235D6B] group-hover:bg-[#2C6E7E] group-hover:text-white",
    tree: "/trees/trees-moon-hill.png",
  },
  {
    avatarBg: "bg-[#C87638]",
    cardStyle: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #C87638 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, #E09B63 18%) 100%)",
    },
    pillClass: "bg-[#C87638]/14 text-[#9C5722] border-[#C87638]/25",
    btnClass: "bg-[#C87638]/14 text-[#9C5722] group-hover:bg-[#C87638] group-hover:text-white",
    tree: "/trees/trees-forest-line.png",
  },
  {
    avatarBg: "bg-[#4A7C51]",
    cardStyle: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 89%, #4A7C51 11%) 0%, color-mix(in srgb, var(--surface-primary) 80%, #7CB383 20%) 100%)",
    },
    pillClass: "bg-[#4A7C51]/14 text-[#34613B] border-[#4A7C51]/25",
    btnClass: "bg-[#4A7C51]/14 text-[#34613B] group-hover:bg-[#4A7C51] group-hover:text-white",
    tree: "/trees/trees-trio.png",
  },
];

interface SubjectsViewProps {
  subjects: Subject[];
  onSelectSubject: (subject: Subject) => void;
  onOpenCreateSubject: () => void;
  loadingSubjectId?: string | null;
  onReorderSubjects?: (subjects: Subject[]) => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  onSelectSubject,
  onOpenCreateSubject,
  loadingSubjectId,
  onReorderSubjects,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [localLoadingId, setLocalLoadingId] = useState<string | null>(null);

  // Drag and drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const touchDragIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  const activeLoadingId = loadingSubjectId || localLoadingId;
  const isSearchActive = !!searchTerm.trim();

  const handleCardClick = (subject: Subject) => {
    // Prevent click if user just dragged
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      return;
    }
    if (activeLoadingId) return;
    setLocalLoadingId(subject.id);
    onSelectSubject(subject);
  };

  // Drag & drop handlers (HTML5 Desktop)
  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (isSearchActive) return;
    isDraggingRef.current = true;
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    if (isSearchActive || !draggedId || draggedId === id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverId !== id) {
      setDragOverId(id);
    }
  };

  const handleDragLeave = (id: string) => {
    if (dragOverId === id) {
      setDragOverId(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    setDraggedId(null);
    setDragOverId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);

    if (!sourceId || sourceId === targetId || isSearchActive) return;

    const sourceIndex = subjects.findIndex((s) => s.id === sourceId);
    const targetIndex = subjects.findIndex((s) => s.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...subjects];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);

    if (onReorderSubjects) {
      onReorderSubjects(next);
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);
  };

  // Touch Drag Handlers (Mobile)
  const handleTouchStart = (id: string) => {
    if (isSearchActive) return;
    touchDragIdRef.current = id;
    setDraggedId(id);
    isDraggingRef.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchDragIdRef.current || isSearchActive) return;
    const touch = e.touches[0];
    const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
    const cardEl = targetEl?.closest("[data-reorder-id]");
    if (cardEl) {
      const overId = cardEl.getAttribute("data-reorder-id");
      if (overId && overId !== touchDragIdRef.current) {
        setDragOverId(overId);
      }
    }
  };

  const handleTouchEnd = () => {
    const sourceId = touchDragIdRef.current;
    const targetId = dragOverId;
    touchDragIdRef.current = null;
    setDraggedId(null);
    setDragOverId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);

    if (!sourceId || !targetId || sourceId === targetId || isSearchActive) return;

    const sourceIndex = subjects.findIndex((s) => s.id === sourceId);
    const targetIndex = subjects.findIndex((s) => s.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...subjects];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);

    if (onReorderSubjects) {
      onReorderSubjects(next);
    }
  };

  const filteredSubjects = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-[var(--text-heading)] sm:text-2xl truncate">Subjects</h1>
            {!isSearchActive && subjects.length > 1 && (
              <span className="text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded-full border border-[var(--border-subtle)] hidden sm:inline-flex items-center gap-1">
                <GripVertical className="h-2.5 w-2.5" />
                <span>Drag cards to reorder</span>
              </span>
            )}
          </div>
        </div>

        <button
          onClick={onOpenCreateSubject}
          className="paper-btn-primary inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold shrink-0 cursor-pointer active:scale-95 transition-all shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Create Subject</span>
        </button>
      </div>

      {/* Paper Search Bar with Icon */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)] pointer-events-none" />
        <input
          type="text"
          placeholder="Search subjects by name or description..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="paper-input w-full pl-10 pr-4 py-2 text-sm placeholder-[var(--text-muted)]"
        />
      </div>

      {/* Subjects Grid */}
      {filteredSubjects.length === 0 ? (
        <div className="paper-card p-6 sm:p-8 text-center space-y-3">
          <div className="flex justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--pale-sage)] text-[var(--forest-green)] shadow-xs">
              <BookOpen className="h-6 w-6" strokeWidth={1.8} />
            </span>
          </div>
          <div className="text-base font-bold text-[var(--text-heading)]">
            {searchTerm ? "No matching subjects found" : "Nothing here yet."}
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {searchTerm
              ? `No subjects match "${searchTerm}". Try another search query.`
              : "Create a subject to begin tracking your learning areas, chapters, and topics."}
          </p>
          {!searchTerm && (
            <button
              onClick={onOpenCreateSubject}
              className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Subject</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3.5">
          {filteredSubjects.map((subject, idx) => {
            const isLoading = activeLoadingId === subject.id;
            const isOtherLoading = activeLoadingId !== null && !isLoading;
            const isBeingDragged = draggedId === subject.id;
            const isDropTarget = dragOverId === subject.id;
            const theme = SUBJECT_CARD_THEMES[idx % SUBJECT_CARD_THEMES.length];

            return (
              <div
                key={subject.id}
                data-reorder-id={subject.id}
                draggable={!isSearchActive && !isLoading}
                onDragStart={(e) => handleDragStart(e, subject.id)}
                onDragOver={(e) => handleDragOver(e, subject.id)}
                onDragLeave={() => handleDragLeave(subject.id)}
                onDrop={(e) => handleDrop(e, subject.id)}
                onDragEnd={handleDragEnd}
                onClick={() => handleCardClick(subject)}
                style={theme.cardStyle}
                className={`group paper-card-interactive p-3 sm:p-4 flex flex-col justify-between space-y-2.5 sm:space-y-3 transition-all relative overflow-hidden select-none ${
                  isBeingDragged
                    ? "opacity-35 scale-95 border-dashed border-[var(--forest-green)] shadow-none cursor-grabbing"
                    : isDropTarget
                    ? "ring-2 ring-[var(--forest-green)]/60 scale-[1.02] shadow-md"
                    : isLoading
                    ? "ring-2 ring-[var(--forest-green)]/40 shadow-md scale-[1.01]"
                    : isOtherLoading
                    ? "opacity-50 pointer-events-none"
                    : "hover:-translate-y-0.5 cursor-grab active:cursor-grabbing"
                }`}
              >
                {/* Top Shimmer Loading Line when this card is opening */}
                {isLoading && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--surface-inset)] overflow-hidden z-10">
                    <div className="h-full bg-gradient-to-r from-[var(--forest-green)] via-[var(--crimson)] to-[var(--forest-green)] wave-shimmer-anim w-full" />
                  </div>
                )}

                <img
                  src={theme.tree}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none hidden sm:block absolute right-2 bottom-9 h-20 w-auto object-contain opacity-45 group-hover:opacity-65 transition-opacity [mask-image:radial-gradient(circle_at_bottom_right,black_45%,transparent_95%)]"
                />

                <div className="relative z-10 space-y-2 sm:space-y-2.5 sm:pr-12">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-center space-x-2">
                      <div className={`flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl ${theme.avatarBg} text-white font-extrabold text-xs sm:text-base shadow-xs shrink-0`}>
                        {subject.name.charAt(0).toUpperCase()}
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border ${theme.pillClass}`}>
                        <Layers className="h-2.5 w-2.5 sm:h-3 sm:w-3 opacity-80" />
                        <span>{subject.chapterCount || 0} ch</span>
                      </span>
                    </div>
                    <img
                      src={SUBJECT_BIRDS[idx % SUBJECT_BIRDS.length]}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0 opacity-90 group-hover:scale-105 transition-transform"
                    />
                  </div>

                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-heading)] transition-colors line-clamp-1">
                      {subject.name}
                    </h2>
                    {subject.description ? (
                      <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)] line-clamp-2">{subject.description}</p>
                    ) : (
                      <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-muted)] italic">No description</p>
                    )}
                  </div>
                </div>

                <div className="relative z-10 pt-2 border-t border-[var(--border-subtle)]/55 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[10px] sm:text-[11px]">{subject.topicCount || 0} topics</span>
                  {isLoading ? (
                    <span className="inline-flex items-center gap-1 font-bold text-[11px] text-[var(--crimson)] animate-pulse">
                      <div className="h-2.5 w-2.5 rounded-full border-2 border-[var(--crimson)] border-t-transparent animate-spin" />
                      <span>...</span>
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${theme.btnClass}`}>
                      <span>View</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

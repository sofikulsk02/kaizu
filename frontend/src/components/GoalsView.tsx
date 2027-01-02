"use client";

import React, { useState, useRef } from "react";
import { Goal, Api } from "../lib/api";
import { Target, Plus, ArrowRight, Trash2, GripVertical, Search } from "lucide-react";

const GOAL_BIRDS = [
  "/assets/bird-flamingo.png",
  "/assets/bird-dance.png",
  "/assets/bird-toucan-watercolor.png",
  "/assets/bird-heron.png",
  "/assets/bird-parrot.png",
  "/assets/bird-pelican.png",
  "/assets/bird-ostrich.png",
  "/assets/bird-crow.png",
] as const;

const GOAL_CARD_ACCENTS = [
  {
    style: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 0%, color-mix(in srgb, var(--surface-primary) 80%, #69998A 20%) 100%)",
    },
    tree: "/trees/tree-oak.png",
  },
  {
    style: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #E46458 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, #E46458 18%) 100%)",
    },
    tree: "/trees/trees-trio.png",
  },
  {
    style: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 0%, color-mix(in srgb, var(--surface-primary) 80%, #5BA2B3 20%) 100%)",
    },
    tree: "/trees/trees-moon-hill.png",
  },
  {
    style: {
      background:
        "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #C87638 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, #E09B63 18%) 100%)",
    },
    tree: "/trees/trees-forest-line.png",
  },
];

interface GoalsViewProps {
  goals: Goal[];
  onSelectGoal: (goal: Goal) => void;
  onOpenCreateGoal: () => void;
  onRefresh: () => void;
  loadingGoalId?: string | null;
  onReorderGoals?: (goals: Goal[]) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  onSelectGoal,
  onOpenCreateGoal,
  onRefresh,
  loadingGoalId,
  onReorderGoals,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [localLoadingId, setLocalLoadingId] = useState<string | null>(null);

  // Drag and drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const touchDragIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  const activeLoadingId = loadingGoalId || localLoadingId;
  const isFilterActive = statusFilter !== "ALL" || !!searchTerm.trim();

  const handleCardClick = (goal: Goal) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      return;
    }
    if (activeLoadingId) return;
    setLocalLoadingId(goal.id);
    onSelectGoal(goal);
  };

  const handleDeleteGoal = async (e: React.MouseEvent, goal: Goal) => {
    e.stopPropagation();
    if (!confirm(`Are you sure you want to delete goal "${goal.title}"?`)) return;
    try {
      await Api.deleteGoal(goal.id);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete goal");
    }
  };

  // Drag & drop handlers (HTML5 Desktop)
  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (isFilterActive) return;
    isDraggingRef.current = true;
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    if (isFilterActive || !draggedId || draggedId === id) return;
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

    if (!sourceId || sourceId === targetId || isFilterActive) return;

    const sourceIndex = goals.findIndex((g) => g.id === sourceId);
    const targetIndex = goals.findIndex((g) => g.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...goals];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);

    if (onReorderGoals) {
      onReorderGoals(next);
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
    if (isFilterActive) return;
    touchDragIdRef.current = id;
    setDraggedId(id);
    isDraggingRef.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchDragIdRef.current || isFilterActive) return;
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

    if (!sourceId || !targetId || sourceId === targetId || isFilterActive) return;

    const sourceIndex = goals.findIndex((g) => g.id === sourceId);
    const targetIndex = goals.findIndex((g) => g.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...goals];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);

    if (onReorderGoals) {
      onReorderGoals(next);
    }
  };

  const filteredGoals = goals.filter((g) => {
    if (statusFilter !== "ALL" && g.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchTitle = g.title.toLowerCase().includes(q);
      const matchDesc = g.description ? g.description.toLowerCase().includes(q) : false;
      const matchCat = g.category ? g.category.toLowerCase().includes(q) : false;
      return matchTitle || matchDesc || matchCat;
    }
    return true;
  });

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Top Header: Clean, matching Subjects */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-[var(--text-heading)] sm:text-2xl truncate">Goals</h1>
            {!isFilterActive && goals.length > 1 && (
              <span className="text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded-full border border-[var(--border-subtle)] hidden sm:inline-flex items-center gap-1">
                <GripVertical className="h-2.5 w-2.5" />
                <span>Drag cards to reorder</span>
              </span>
            )}
          </div>
        </div>

        <button
          onClick={onOpenCreateGoal}
          className="paper-btn-primary inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold shrink-0 cursor-pointer active:scale-95 transition-all shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Create Goal</span>
        </button>
      </div>

      {/* Paper Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)] pointer-events-none" />
        <input
          type="text"
          placeholder="Search goals by title, category, or description..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="paper-input w-full pl-10 pr-4 py-2 text-sm placeholder-[var(--text-muted)]"
        />
      </div>

      {/* Blended Status Filter Pills (no full-width box) */}
      <div className="flex items-center gap-2 overflow-x-auto py-0.5 no-scrollbar">
        {[
          { key: "ALL", label: "All", color: "#225447" },
          { key: "ACTIVE", label: "Active", color: "#2C6E7E" },
          { key: "COMPLETED", label: "Completed", color: "#4A7C51" },
          { key: "PAUSED", label: "Paused", color: "#C87638" },
          { key: "STOPPED", label: "Stopped", color: "#E46458" },
        ].map((item) => {
          const isSelected = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              style={
                isSelected
                  ? { backgroundColor: item.color, color: "#FFFFFF" }
                  : undefined
              }
              className={`px-3.5 py-1.5 text-xs font-bold transition-all rounded-full cursor-pointer shrink-0 ${
                isSelected
                  ? "shadow-xs"
                  : "bg-[var(--surface-primary)]/55 text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/90"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="paper-card p-6 sm:p-8 text-center space-y-3">
          <div className="flex justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFEAE8] text-[var(--crimson)] shadow-xs">
              <Target className="h-6 w-6" strokeWidth={1.8} />
            </span>
          </div>
          <div className="text-base font-bold text-[var(--text-heading)]">No goals found.</div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {searchTerm
              ? `No goals match "${searchTerm}". Try another search term.`
              : statusFilter !== "ALL"
              ? `No goals with status '${statusFilter}'.`
              : "Goals turn long-term outcomes into manageable plans (e.g. 'Get selected for GSoC 2027', 'Master System Design')."}
          </p>
          {!searchTerm && statusFilter === "ALL" && (
            <button
              onClick={onOpenCreateGoal}
              className="paper-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Goal</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3.5">
          {filteredGoals.map((goal, idx) => {
            const isLoading = activeLoadingId === goal.id;
            const isOtherLoading = activeLoadingId !== null && !isLoading;
            const isBeingDragged = draggedId === goal.id;
            const isDropTarget = dragOverId === goal.id;
            const accent = GOAL_CARD_ACCENTS[idx % GOAL_CARD_ACCENTS.length];
            const goalBird = GOAL_BIRDS[idx % GOAL_BIRDS.length];

            return (
              <div
                key={goal.id}
                data-reorder-id={goal.id}
                draggable={!isFilterActive && !isLoading}
                onDragStart={(e) => handleDragStart(e, goal.id)}
                onDragOver={(e) => handleDragOver(e, goal.id)}
                onDragLeave={() => handleDragLeave(goal.id)}
                onDrop={(e) => handleDrop(e, goal.id)}
                onDragEnd={handleDragEnd}
                onClick={() => handleCardClick(goal)}
                style={accent.style}
                className={`group paper-card-interactive p-3 sm:p-4 flex flex-col justify-between space-y-2 transition-all relative overflow-hidden select-none ${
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
                  src={accent.tree}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none hidden sm:block absolute right-2 bottom-9 h-20 w-auto object-contain opacity-45 group-hover:opacity-65 transition-opacity [mask-image:radial-gradient(circle_at_bottom_right,black_45%,transparent_95%)]"
                />

                <div className="relative z-10 space-y-1.5 sm:space-y-2 sm:pr-12">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        {goal.category && (
                          <span className="paper-badge px-2 py-0.5 text-[9px] font-bold">
                            {goal.category}
                          </span>
                        )}
                        <span
                          className={`paper-badge px-2 py-0.5 text-[9px] font-bold shrink-0 ${
                            goal.status === "COMPLETED"
                              ? "bg-[#D5E3D2] text-[#122419]"
                              : goal.status === "PAUSED"
                              ? "bg-[#F5E6D3] text-[#7C4A12]"
                              : "bg-[var(--pale-sage)] text-[var(--forest-green)]"
                          }`}
                        >
                          {goal.status}
                        </span>
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-[var(--text-heading)] group-hover:text-[var(--crimson)] transition-colors line-clamp-2 sm:truncate">
                        {goal.title}
                      </h2>
                    </div>
                    <img
                      src={goalBird}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0 opacity-90 group-hover:scale-105 transition-transform"
                    />
                  </div>

                  {goal.description && (
                    <p className="text-[11px] sm:text-xs text-[var(--text-muted)] line-clamp-2">
                      {goal.description}
                    </p>
                  )}

                  {goal.targetDate && (
                    <div className="text-[10px] sm:text-[11px] text-[var(--text-muted)]">
                      Target: <span className="text-[var(--text-heading)] font-semibold">{new Date(goal.targetDate).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                {/* Progress Summary Footer */}
                <div className="relative z-10 pt-2 flex items-center justify-between text-xs">
                  {isLoading ? (
                    <div className="inline-flex items-center gap-1 text-[var(--crimson)] font-bold text-[11px] animate-pulse">
                      <div className="h-2.5 w-2.5 rounded-full border-2 border-[var(--crimson)] border-t-transparent animate-spin" />
                      <span>...</span>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-bold text-[var(--text-heading)] bg-[var(--surface-primary)]/85 shadow-2xs group-hover:bg-[var(--surface-primary)] group-hover:shadow-xs active:scale-95 transition-all cursor-pointer">
                      <span>View</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}

                  <button
                    onClick={(e) => handleDeleteGoal(e, goal)}
                    className="p-1 rounded text-[var(--text-muted)] hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Delete goal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Api, DailyTask, DailyTaskDateSummary } from "../lib/api";
import {
  ListTodo,
  Plus,
  Check,
  GripVertical,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ArrowUp,
  ArrowDown,
  X,
  AlertCircle,
  StickyNote,
} from "lucide-react";
import { CozyNotebookSvg } from "./QuietIcons";

function getLocalTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, "0");
  const nd = String(dt.getDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

function formatReadableDate(dateStr: string, todayStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const short = dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: y !== new Date().getFullYear() ? "numeric" : undefined,
  });

  if (dateStr === todayStr) return `Today · ${short}`;
  if (dateStr === shiftDateString(todayStr, -1)) return `Yesterday · ${short}`;
  if (dateStr === shiftDateString(todayStr, 1)) return `Tomorrow · ${short}`;
  return short;
}

function formatCompactChipDate(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return "Today";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: y !== new Date().getFullYear() ? "2-digit" : undefined,
  });
}

// Session-level instant cache so switching tabs or dates renders immediately
const sessionTasksByDate = new Map<string, DailyTask[]>();
let sessionDateSummaries: DailyTaskDateSummary[] | null = null;

const TASK_ROW_ACCENTS = [
  {
    color: "#225447",
    checkboxBorder: "border-[#225447]/65 hover:border-[#225447]",
    checkboxFilled: "bg-[#225447] border-[#225447]",
    dot: "bg-[#225447]",
  },
  {
    color: "#E46458",
    checkboxBorder: "border-[#E46458]/65 hover:border-[#E46458]",
    checkboxFilled: "bg-[#E46458] border-[#E46458]",
    dot: "bg-[#E46458]",
  },
  {
    color: "#2C6E7E",
    checkboxBorder: "border-[#2C6E7E]/65 hover:border-[#2C6E7E]",
    checkboxFilled: "bg-[#2C6E7E] border-[#2C6E7E]",
    dot: "bg-[#2C6E7E]",
  },
  {
    color: "#C87638",
    checkboxBorder: "border-[#C87638]/65 hover:border-[#C87638]",
    checkboxFilled: "bg-[#C87638] border-[#C87638]",
    dot: "bg-[#C87638]",
  },
  {
    color: "#4A7C51",
    checkboxBorder: "border-[#4A7C51]/65 hover:border-[#4A7C51]",
    checkboxFilled: "bg-[#4A7C51] border-[#4A7C51]",
    dot: "bg-[#4A7C51]",
  },
];

export const DailyTasksView: React.FC = () => {
  const todayStr = useMemo(() => getLocalTodayString(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [tasks, setTasks] = useState<DailyTask[]>(() => sessionTasksByDate.get(todayStr) || []);
  const [dateSummaries, setDateSummaries] = useState<DailyTaskDateSummary[]>(
    () => sessionDateSummaries || []
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !sessionTasksByDate.has(todayStr));
  const [error, setError] = useState<string | null>(null);

  // New task inputs
  const [newTitle, setNewTitle] = useState<string>("");
  const [newNotes, setNewNotes] = useState<string>("");
  const [showNewNotes, setShowNewNotes] = useState<boolean>(false);
  const [isAdding, setIsAdding] = useState<boolean>(false);

  // Filter within selected day
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [editDate, setEditDate] = useState<string>("");
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  // Drag & drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const touchDragIdRef = useRef<string | null>(null);
  const loadedDateRef = useRef<string | null>(sessionTasksByDate.has(todayStr) ? todayStr : null);

  const loadTasksForDate = useCallback(async (date: string, showSpinner = true) => {
    const cachedDay = sessionTasksByDate.get(date);
    if (cachedDay) {
      loadedDateRef.current = date;
      setTasks(cachedDay);
      setIsLoading(false);
    } else if (showSpinner) {
      loadedDateRef.current = null;
      setTasks([]);
      setIsLoading(true);
    }

    try {
      setError(null);
      const [dayTasks, summaries] = await Promise.all([
        Api.getDailyTasks(date),
        Api.getDailyTaskDates(),
      ]);
      const nextTasks = Array.isArray(dayTasks) ? dayTasks : [];
      const nextSummaries = Array.isArray(summaries) ? summaries : [];
      sessionTasksByDate.set(date, nextTasks);
      sessionDateSummaries = nextSummaries;
      loadedDateRef.current = date;
      setTasks(nextTasks);
      setDateSummaries(nextSummaries);
    } catch (err: any) {
      if (!cachedDay) {
        setError(err.message || "Failed to load daily tasks");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasksForDate(selectedDate, true);
  }, [selectedDate, loadTasksForDate]);

  useEffect(() => {
    if (loadedDateRef.current === selectedDate) {
      sessionTasksByDate.set(selectedDate, tasks);
    }
  }, [selectedDate, tasks]);

  useEffect(() => {
    if (dateSummaries.length > 0) {
      sessionDateSummaries = dateSummaries;
    }
  }, [dateSummaries]);

  const completedCount = useMemo(
    () => tasks.filter((t) => t.isCompleted).length,
    [tasks]
  );
  const pendingCount = tasks.length - completedCount;

  const visibleTasks = useMemo(() => {
    if (statusFilter === "pending") return tasks.filter((t) => !t.isCompleted);
    if (statusFilter === "completed") return tasks.filter((t) => t.isCompleted);
    return tasks;
  }, [tasks, statusFilter]);

  const isDragDisabled = statusFilter !== "all";

  // Refresh date summaries helper
  const refreshSummaries = useCallback(async () => {
    try {
      const summaries = await Api.getDailyTaskDates();
      setDateSummaries(Array.isArray(summaries) ? summaries : []);
    } catch {}
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed || isAdding) return;

    try {
      setIsAdding(true);
      setError(null);
      const created = await Api.createDailyTask({
        title: trimmed,
        taskDate: selectedDate,
        notes: newNotes.trim() || undefined,
      });
      setTasks((prev) => [...prev, created]);
      setNewTitle("");
      setNewNotes("");
      setShowNewNotes(false);
      refreshSummaries();
    } catch (err: any) {
      setError(err.message || "Failed to add task");
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleComplete = async (task: DailyTask) => {
    const nextCompleted = !task.isCompleted;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, isCompleted: nextCompleted } : t))
    );

    try {
      const updated = await Api.updateDailyTask(task.id, {
        isCompleted: nextCompleted,
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      refreshSummaries();
    } catch (err: any) {
      // Revert optimistic toggle
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, isCompleted: task.isCompleted } : t))
      );
      setError(err.message || "Failed to update task");
    }
  };

  const handleStartEdit = (task: DailyTask) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditNotes(task.notes || "");
    setEditDate(task.taskDate);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle("");
    setEditNotes("");
    setEditDate("");
  };

  const handleSaveEdit = async (task: DailyTask) => {
    const trimmed = editTitle.trim();
    if (!trimmed || isSavingEdit) return;

    try {
      setIsSavingEdit(true);
      setError(null);
      const updated = await Api.updateDailyTask(task.id, {
        title: trimmed,
        notes: editNotes.trim() || null,
        taskDate: editDate || task.taskDate,
      });

      if (updated.taskDate !== selectedDate) {
        setTasks((prev) => prev.filter((t) => t.id !== task.id));
      } else {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      }
      handleCancelEdit();
      refreshSummaries();
    } catch (err: any) {
      setError(err.message || "Failed to update task");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    const prevTasks = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    try {
      await Api.deleteDailyTask(taskId);
      refreshSummaries();
    } catch (err: any) {
      setTasks(prevTasks);
      setError(err.message || "Failed to delete task");
    }
  };

  const persistOrder = async (nextTasks: DailyTask[]) => {
    setTasks(nextTasks);
    try {
      await Api.reorderDailyTasks(
        selectedDate,
        nextTasks.map((t) => t.id)
      );
    } catch (err: any) {
      setError(err.message || "Failed to save task order");
      loadTasksForDate(selectedDate, false);
    }
  };

  const moveTaskByIndex = (index: number, direction: -1 | 1) => {
    if (isDragDisabled) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= tasks.length) return;
    const next = [...tasks];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    persistOrder(next);
  };

  // HTML5 Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (isDragDisabled) return;
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    if (isDragDisabled || !draggedId || draggedId === id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverId !== id) {
      setDragOverId(id);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    setDraggedId(null);
    setDragOverId(null);

    if (!sourceId || sourceId === targetId || isDragDisabled) return;

    const sourceIndex = tasks.findIndex((t) => t.id === sourceId);
    const targetIndex = tasks.findIndex((t) => t.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...tasks];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);
    persistOrder(next);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  // Mobile Touch Drag Handlers
  const handleTouchStart = (id: string) => {
    if (isDragDisabled) return;
    touchDragIdRef.current = id;
    setDraggedId(id);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchDragIdRef.current || isDragDisabled) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const row = el?.closest("[data-task-reorder-id]");
    if (row) {
      const overId = row.getAttribute("data-task-reorder-id");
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

    if (!sourceId || !targetId || sourceId === targetId || isDragDisabled) return;
    const sourceIndex = tasks.findIndex((t) => t.id === sourceId);
    const targetIndex = tasks.findIndex((t) => t.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...tasks];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);
    persistOrder(next);
  };

  return (
    <div className="space-y-4 pb-16">
      {/* 1. Blended Top Hero Header with Sage Pines */}
      <div
        style={{
          background:
            "linear-gradient(125deg, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 0%, color-mix(in srgb, var(--surface-primary) 60%, #2C6E7E 8%) 55%, transparent 100%)",
        }}
        className="relative overflow-hidden rounded-3xl p-4 sm:px-7 sm:py-6 flex items-center justify-between gap-6"
      >
        <div className="relative z-10 max-w-2xl space-y-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[var(--text-heading)]">
              Daily Tasks
            </h1>
            <span className="inline-flex items-center rounded-full bg-[#E46458]/15 px-3 py-1 text-xs font-bold text-[#C24136]">
              {completedCount} / {tasks.length} done
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Plan each day, drag tasks to arrange priority, and check off what you complete.
          </p>

          {/* Date Controls cleanly in hero */}
          <div className="pt-1 flex items-center flex-wrap gap-2.5">
            <div className="inline-flex items-center rounded-full bg-[var(--surface-primary)]/85 p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDateString(selectedDate, -1))}
                title="Previous day"
                className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)] cursor-pointer transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition ${
                  selectedDate === todayStr
                    ? "bg-[var(--forest-green)] text-white"
                    : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDateString(selectedDate, 1))}
                title="Next day"
                className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)] cursor-pointer transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <label className="inline-flex items-center space-x-2 rounded-full bg-[var(--surface-primary)]/85 px-3.5 py-2 text-xs font-bold text-[var(--text-heading)] shadow-2xs cursor-pointer hover:bg-[var(--surface-primary)] transition">
              <Calendar className="h-3.5 w-3.5 text-[var(--forest-green)] shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="bg-transparent text-xs font-bold text-[var(--text-heading)] focus:outline-none cursor-pointer"
              />
            </label>
          </div>
        </div>

        <img
          src="/trees/trees-trio.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block h-32 md:h-36 w-auto object-contain shrink-0"
        />
      </div>

      {/* Saved Days Strip (floating cleanly above the board) */}
      {dateSummaries.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto px-1 pb-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            Saved Days:
          </span>
          {dateSummaries.map((summary) => {
            const isSelected = summary.taskDate === selectedDate;
            const allDone =
              summary.totalCount > 0 && summary.completedCount === summary.totalCount;
            return (
              <button
                key={summary.taskDate}
                type="button"
                onClick={() => setSelectedDate(summary.taskDate)}
                className={`inline-flex items-center space-x-1.5 rounded-full px-3 py-1 text-xs font-semibold shrink-0 transition cursor-pointer ${
                  isSelected
                    ? "bg-[var(--forest-green)] text-white shadow-2xs"
                    : "bg-[var(--surface-primary)]/75 text-[var(--text-heading)] hover:bg-[var(--surface-primary)]"
                }`}
              >
                <span>{formatCompactChipDate(summary.taskDate, todayStr)}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : allDone
                      ? "bg-[var(--pale-sage)] text-[var(--forest-green)]"
                      : "bg-[var(--surface-secondary)] text-[var(--text-muted)]"
                  }`}
                >
                  {summary.completedCount}/{summary.totalCount}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl border border-red-300 bg-red-50/90 px-4 py-3 text-xs text-red-800 flex items-center space-x-2">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. One Unified Frosted Task Board with Soft Forest Accent on the Bottom-Right */}
      <div className="paper-card relative overflow-hidden">
        <img
          src="/trees/trees-forest-line.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-2 bottom-0 h-24 w-auto object-contain opacity-30 [mask-image:radial-gradient(circle_at_bottom_right,black_40%,transparent_92%)]"
        />

        {/* Board Header: Selected Date + Status Filter */}
        <div
          style={{
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--surface-primary) 92%, #225447 8%) 0%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 100%)",
          }}
          className="relative z-10 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#225447] text-white shadow-xs shrink-0">
              <CozyNotebookSvg className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-[var(--text-heading)] truncate">
                {formatReadableDate(selectedDate, todayStr)}
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                {tasks.length === 0
                  ? "No tasks added for this date yet"
                  : `${completedCount} completed · ${pendingCount} remaining`}
              </div>
            </div>
          </div>

          <div className="flex items-center p-1 rounded-full bg-[var(--surface-secondary)]/80 text-xs font-bold w-full sm:w-auto">
            {(["all", "pending", "completed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`flex-1 sm:flex-initial px-3.5 py-1 rounded-full transition capitalize cursor-pointer text-center ${
                  statusFilter === tab
                    ? "bg-[var(--surface-primary)] text-[var(--text-heading)] shadow-2xs font-extrabold"
                    : "text-[var(--text-muted)] hover:text-[var(--text-heading)]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Inline Quick-Add Row */}
        <form
          onSubmit={handleAddTask}
          className="relative z-10 px-4 sm:px-5 py-3 border-t border-[var(--border-subtle)]/55 bg-[var(--surface-primary)]/35 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`Add a task for ${formatCompactChipDate(selectedDate, todayStr)}...`}
              className="flex-1 rounded-full bg-[var(--surface-primary)]/85 border border-[var(--border-default)]/60 px-4 py-2 text-sm text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--forest-green)]"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewNotes((prev) => !prev)}
                title="Add optional note"
                className={`p-2 rounded-full transition cursor-pointer ${
                  showNewNotes
                    ? "bg-[var(--pale-sage)] text-[var(--forest-green)]"
                    : "bg-[var(--surface-primary)]/80 text-[var(--text-muted)] hover:text-[var(--text-heading)]"
                }`}
              >
                <StickyNote className="h-4 w-4" />
              </button>

              <button
                type="submit"
                disabled={!newTitle.trim() || isAdding}
                className="paper-btn-primary px-4 py-2 text-xs sm:text-sm font-bold flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{isAdding ? "Adding..." : "Add Task"}</span>
              </button>
            </div>
          </div>

          {showNewNotes && (
            <textarea
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              rows={2}
              placeholder="Optional details or links for this task..."
              className="w-full rounded-xl bg-[var(--surface-primary)]/85 border border-[var(--border-default)]/60 px-3.5 py-2 text-xs text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--forest-green)]"
            />
          )}
        </form>

        {/* Flat Task Rows inside the Same Board */}
        <div className="relative z-10 border-t border-[var(--border-subtle)]/55">
          {isLoading ? (
            <div className="p-5 space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-11 rounded-xl bg-[var(--surface-primary)]/60 animate-pulse"
                />
              ))}
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="py-12 px-5 text-center space-y-2.5">
              <img
                src="/trees/trees-trio.png"
                alt=""
                aria-hidden="true"
                className="mx-auto h-24 w-auto object-contain opacity-85"
              />
              <div className="text-sm font-bold text-[var(--text-heading)]">
                {tasks.length === 0
                  ? `No tasks for ${formatCompactChipDate(selectedDate, todayStr)}`
                  : `No ${statusFilter} tasks for this date`}
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                {tasks.length === 0
                  ? "Write a task above to start planning this day. You can drag tasks to arrange them anytime."
                  : "Switch to 'All' above to see every task for this day."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]/45">
              {isDragDisabled && (
                <p className="text-[11px] text-[var(--text-muted)] italic px-5 py-2">
                  Switch filter to &quot;All&quot; to drag and reorder tasks.
                </p>
              )}

              {visibleTasks.map((task, idx) => {
                const isEditing = editingId === task.id;
                const isDragged = draggedId === task.id;
                const isDragOver = dragOverId === task.id;
                const accent = TASK_ROW_ACCENTS[idx % TASK_ROW_ACCENTS.length];

                return (
                  <div
                    key={task.id}
                    data-task-reorder-id={task.id}
                    draggable={!isDragDisabled && !isEditing}
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onDragOver={(e) => handleDragOver(e, task.id)}
                    onDragLeave={() => {
                      if (dragOverId === task.id) setDragOverId(null);
                    }}
                    onDrop={(e) => handleDrop(e, task.id)}
                    onDragEnd={handleDragEnd}
                    style={
                      !task.isCompleted && !isDragged && !isDragOver
                        ? {
                            background: `linear-gradient(90deg, color-mix(in srgb, var(--surface-primary) 90%, ${accent.color} 10%) 0%, color-mix(in srgb, var(--surface-primary) 96%, ${accent.color} 4%) 100%)`,
                          }
                        : undefined
                    }
                    className={`group relative px-4 sm:px-5 py-3.5 transition-all ${
                      isDragged
                        ? "opacity-45 bg-[var(--pale-sage)]/30"
                        : isDragOver
                        ? "bg-[var(--crimson)]/10 ring-1 ring-inset ring-[var(--crimson)]/35"
                        : task.isCompleted
                        ? "bg-[var(--surface-secondary)]/30"
                        : "hover:brightness-[0.985]"
                    }`}
                  >
                    {/* Left botanical color indicator bar */}
                    {!task.isCompleted && (
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: accent.color }}
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full opacity-80"
                      />
                    )}
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSaveEdit(task);
                              } else if (e.key === "Escape") {
                                handleCancelEdit();
                              }
                            }}
                            autoFocus
                            className="flex-1 rounded-xl bg-[var(--surface-primary)] border border-[var(--border-default)] px-3 py-1.5 text-sm text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                          />
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            title="Move task to another date"
                            className="rounded-xl bg-[var(--surface-primary)] border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                          />
                        </div>
                        <textarea
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          rows={2}
                          placeholder="Optional notes..."
                          className="w-full rounded-xl bg-[var(--surface-primary)] border border-[var(--border-default)] px-3 py-1.5 text-xs text-[var(--text-heading)] focus:outline-none focus:border-[var(--forest-green)]"
                        />
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="px-3 py-1 rounded-full text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] cursor-pointer flex items-center space-x-1"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(task)}
                            disabled={!editTitle.trim() || isSavingEdit}
                            className="paper-btn-primary px-3.5 py-1 text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {isSavingEdit ? "Saving..." : "Save"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start space-x-2.5 min-w-0 flex-1">
                          {/* Drag Handle */}
                          {!isDragDisabled && (
                            <div
                              onTouchStart={() => handleTouchStart(task.id)}
                              onTouchMove={handleTouchMove}
                              onTouchEnd={handleTouchEnd}
                              title="Drag to reorder"
                              className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-grab active:cursor-grabbing touch-none shrink-0"
                            >
                              <GripVertical className="h-4 w-4" />
                            </div>
                          )}

                          {/* Completion Checkbox */}
                          <button
                            type="button"
                            onClick={() => handleToggleComplete(task)}
                            aria-label={task.isCompleted ? "Mark incomplete" : "Mark complete"}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition cursor-pointer ${
                              task.isCompleted
                                ? `${accent.checkboxFilled} text-white shadow-2xs`
                                : `bg-[var(--surface-primary)] ${accent.checkboxBorder}`
                            }`}
                          >
                            {task.isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
                          </button>

                          {/* Task Title & Notes */}
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-sm font-semibold leading-snug break-words ${
                                task.isCompleted
                                  ? "line-through text-[var(--text-muted)]"
                                  : "text-[var(--text-heading)]"
                              }`}
                            >
                              {task.title}
                            </div>
                            {task.notes && (
                              <p className="text-xs text-[var(--text-muted)] mt-1 whitespace-pre-wrap break-words">
                                {task.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center space-x-0.5 sm:space-x-1 shrink-0 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          {!isDragDisabled && (
                            <div className="hidden sm:flex items-center space-x-0.5">
                              <button
                                type="button"
                                onClick={() => moveTaskByIndex(idx, -1)}
                                disabled={idx === 0}
                                title="Move up"
                                className="p-1 rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveTaskByIndex(idx, 1)}
                                disabled={idx === tasks.length - 1}
                                title="Move down"
                                className="p-1 rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(task)}
                            title="Edit or move date"
                            className="p-1.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            title="Delete task"
                            className="p-1.5 rounded-md text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

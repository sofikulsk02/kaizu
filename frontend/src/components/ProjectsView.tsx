"use client";

import React, { useState, useEffect, useRef } from "react";
import { ProjectListItem, ProjectStatus, Api } from "../lib/api";
import { FolderKanban, Plus, Flag, ArrowRight, Search, X, GripVertical } from "lucide-react";
import { Portal } from "./Portal";

interface ProjectsViewProps {
  onSelectProject: (projectId: string) => void;
  loadingProjectId?: string | null;
}

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; badgeClass: string }> = {
  ACTIVE: {
    label: "Active",
    color: "#225447",
    badgeClass: "bg-[#225447]/15 text-[#1A4237] dark:text-[#82C9B5]",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "#2C6E7E",
    badgeClass: "bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]",
  },
  COMPLETED: {
    label: "Completed",
    color: "#4A7C51",
    badgeClass: "bg-[#4A7C51]/18 text-[#2D5933] dark:text-[#8FD199]",
  },
  PAUSED: {
    label: "Paused",
    color: "#C87638",
    badgeClass: "bg-[#C87638]/18 text-[#8F4D1A] dark:text-[#F2BA85]",
  },
  STOPPED: {
    label: "Stopped",
    color: "#E46458",
    badgeClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
  },
};

function formatMinutes(mins: number): string {
  if (!mins || mins <= 0) return "0m";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({ onSelectProject, loadingProjectId }) => {
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localLoadingId, setLocalLoadingId] = useState<string | null>(null);

  const activeLoadingId = loadingProjectId || localLoadingId;

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("ALL");

  // Drag and drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const touchDragIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  const isFilterActive = !!searchTerm.trim() || selectedStatusFilter !== "ALL";

  const handleCardClick = (projectId: string) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      return;
    }
    if (activeLoadingId) return;
    setLocalLoadingId(projectId);
    onSelectProject(projectId);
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

  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    setDraggedId(null);
    setDragOverId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);

    if (!sourceId || sourceId === targetId || isFilterActive) return;

    const sourceIndex = projects.findIndex((p) => p.id === sourceId);
    const targetIndex = projects.findIndex((p) => p.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...projects];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);

    setProjects(next);
    try {
      await Api.reorderProjects(next.map((p) => p.id));
    } catch (err: any) {
      console.error("Failed to persist project reorder:", err);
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

  const handleTouchEnd = async () => {
    const sourceId = touchDragIdRef.current;
    const targetId = dragOverId;
    touchDragIdRef.current = null;
    setDraggedId(null);
    setDragOverId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);

    if (!sourceId || !targetId || sourceId === targetId || isFilterActive) return;

    const sourceIndex = projects.findIndex((p) => p.id === sourceId);
    const targetIndex = projects.findIndex((p) => p.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...projects];
    const [removed] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, removed);

    setProjects(next);
    try {
      await Api.reorderProjects(next.map((p) => p.id));
    } catch (err: any) {
      console.error("Failed to persist project reorder:", err);
    }
  };

  // Create Project Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newStatus, setNewStatus] = useState<ProjectStatus>("IN_PROGRESS");
  const [newNextAction, setNewNextAction] = useState("");

  const loadProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await Api.getProjects();
      setProjects(data);
    } catch (err: any) {
      setError(err.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setLoading(true);
    try {
      const created = await Api.createProject({
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        category: newCategory.trim() || undefined,
        status: newStatus,
        nextAction: newNextAction.trim() || undefined,
      });
      setShowCreateModal(false);
      setNewName("");
      setNewDesc("");
      setNewCategory("");
      setNewNextAction("");
      onSelectProject(created.id);
    } catch (err: any) {
      setError(err.message || "Failed to create project");
      setLoading(false);
    }
  };

  // Filter logic
  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;
    if (selectedStatusFilter === "ALL") return true;
    return p.status === selectedStatusFilter;
  });

  // Summary counts
  const activeCount = projects.filter((p) => p.status === "ACTIVE" || p.status === "IN_PROGRESS").length;
  const completedCount = projects.filter((p) => p.status === "COMPLETED").length;
  const pausedCount = projects.filter((p) => p.status === "PAUSED" || p.status === "STOPPED").length;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-[var(--text-heading)] sm:text-2xl truncate">Projects</h1>
            {!isFilterActive && projects.length > 1 && (
              <span className="text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--surface-secondary)] px-2 py-0.5 rounded-full border border-[var(--border-subtle)] hidden sm:inline-flex items-center gap-1">
                <GripVertical className="h-2.5 w-2.5" />
                <span>Drag cards to reorder</span>
              </span>
            )}
          </div>
          <p className="hidden sm:block text-xs text-[var(--text-muted)]">
            Things you're building or delivering. Plan work, execute, and drag to rearrange.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="paper-btn-primary px-3.5 py-2 text-xs font-bold shrink-0 shadow-xs cursor-pointer active:scale-95 transition-all"
        >
          + Create Project
        </button>
      </div>

      {error && (
        <div className="paper-card bg-red-500/10 p-3 text-xs font-semibold text-red-700 border border-red-200">
          {error}
        </div>
      )}

      {/* Summary Stat Counter Bar (blended botanical tiles) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div
          className="p-3 sm:p-3.5 rounded-2xl text-center"
          style={{
            background:
              "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%), color-mix(in srgb, var(--surface-primary) 82%, #2C6E7E 18%))",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-left min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Active / In Progress
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[#1A4237] dark:text-[#82C9B5] mt-0.5">
                {activeCount}
              </div>
            </div>
            <img
              src="/assets/bird-heron.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none h-8 w-8 sm:h-9 sm:w-9 object-contain shrink-0"
            />
          </div>
        </div>
        <div
          className="p-3 sm:p-3.5 rounded-2xl"
          style={{
            background:
              "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%), color-mix(in srgb, var(--surface-primary) 82%, #225447 18%))",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-left min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Completed
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[#2D5933] dark:text-[#8FD199] mt-0.5">
                {completedCount}
              </div>
            </div>
            <img
              src="/assets/bird-parrot.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none h-8 w-8 sm:h-9 sm:w-9 object-contain shrink-0"
            />
          </div>
        </div>
        <div
          className="p-3 sm:p-3.5 rounded-2xl"
          style={{
            background:
              "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #E46458 12%), color-mix(in srgb, var(--surface-primary) 84%, #C87638 16%))",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-left min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Paused / Stopped
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[#B83227] dark:text-[#F59B92] mt-0.5">
                {pausedCount}
              </div>
            </div>
            <img
              src="/assets/bird-flamingo.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none h-8 w-8 sm:h-9 sm:w-9 object-contain shrink-0"
            />
          </div>
        </div>
      </div>

      {/* Search & Blended Filter Pills */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder="Search projects by name, category, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="paper-input w-full rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto py-0.5 no-scrollbar">
          {[
            { key: "ALL", label: "All", color: "#225447" },
            { key: "IN_PROGRESS", label: "In Progress", color: "#2C6E7E" },
            { key: "ACTIVE", label: "Active", color: "#225447" },
            { key: "COMPLETED", label: "Completed", color: "#4A7C51" },
            { key: "PAUSED", label: "Paused", color: "#C87638" },
          ].map((item) => {
            const active = selectedStatusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedStatusFilter(item.key)}
                style={
                  active
                    ? { backgroundColor: item.color, color: "#FFFFFF" }
                    : undefined
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  active
                    ? "shadow-xs"
                    : "bg-[var(--surface-primary)]/60 text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/90"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Project Cards Grid */}
      {loading ? (
        <div className="paper-card p-8 text-center text-xs text-[var(--text-muted)] animate-pulse border border-[var(--border-default)] rounded-xl">
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="paper-card bg-[var(--surface-secondary)] p-8 text-center space-y-3 border border-[var(--border-default)] rounded-xl">
          <div className="flex justify-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--pale-sage)] text-[var(--forest-green)] shadow-xs">
              <FolderKanban className="h-5 w-5" strokeWidth={1.8} />
            </span>
          </div>
          <div className="text-base font-bold text-[var(--text-heading)]">
            {searchTerm ? "No projects match your filter" : "No projects created yet"}
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {searchTerm
              ? `Try adjusting your search query "${searchTerm}" or clearing status filters.`
              : "Projects represent things you are building or delivering (e.g. Cella DB, Kaizu OS). Start by creating your first project!"}
          </p>
          {!searchTerm && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="paper-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Project</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:gap-3.5">
          {filteredProjects.map((project, idx) => {
            const statusInfo = STATUS_CONFIG[project.status] || STATUS_CONFIG.IN_PROGRESS;
            const isLoading = activeLoadingId === project.id;
            const isOtherLoading = activeLoadingId !== null && !isLoading;
            const isBeingDragged = draggedId === project.id;
            const isDropTarget = dragOverId === project.id;
            const trees = ["/trees/trees-moon-hill.png", "/trees/trees-trio.png", "/trees/tree-oak.png", "/trees/trees-forest-line.png"];
            const projectBirds = [
              "/assets/bird-toucan-watercolor.png",
              "/assets/bird-pelican.png",
              "/assets/bird-dance.png",
              "/assets/bird-ostrich.png",
              "/assets/bird-crow.png",
              "/assets/bird-parrot.png",
              "/assets/bird-heron.png",
              "/assets/bird-flamingo.png",
            ];
            const tintColors = ["#225447", "#2C6E7E", "#E46458", "#C87638", "#4A7C51"];
            const tint = tintColors[idx % tintColors.length];

            return (
              <div
                key={project.id}
                data-reorder-id={project.id}
                draggable={!isFilterActive && !isLoading}
                onDragStart={(e) => handleDragStart(e, project.id)}
                onDragOver={(e) => handleDragOver(e, project.id)}
                onDragLeave={() => handleDragLeave(project.id)}
                onDrop={(e) => handleDrop(e, project.id)}
                onDragEnd={handleDragEnd}
                onClick={() => handleCardClick(project.id)}
                style={{
                  background: `linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, ${tint} 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, ${tint} 18%) 100%)`,
                }}
                className={`group rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 space-y-2.5 sm:space-y-3 transition-all flex flex-col justify-between relative overflow-hidden select-none shadow-2xs hover:shadow-md ${
                  isBeingDragged
                    ? "opacity-35 scale-95 ring-2 ring-dashed ring-[var(--forest-green)] shadow-none cursor-grabbing"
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
                  src={trees[idx % trees.length]}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none hidden sm:block absolute right-3 bottom-12 h-24 w-auto object-contain opacity-38 group-hover:opacity-55 transition-opacity [mask-image:radial-gradient(circle_at_bottom_right,black_45%,transparent_95%)]"
                />

                <div className="relative z-10 space-y-1.5 sm:space-y-2 sm:pr-14">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-lg font-extrabold text-[var(--text-heading)] group-hover:text-[var(--crimson)] transition-colors truncate">
                        {project.name}
                      </h2>
                      {project.category && (
                        <span className="text-[10px] font-bold uppercase tracking-wider inline-block mt-0.5 truncate max-w-full" style={{ color: tint }}>
                          {project.category}
                        </span>
                      )}
                    </div>
                    <img
                      src={projectBirds[idx % projectBirds.length]}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0 opacity-90 group-hover:scale-105 transition-transform"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold shrink-0 ${statusInfo.badgeClass}`}>
                      {statusInfo.label}
                    </span>
                    {project.currentMilestoneTitle && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-primary)]/80 text-[var(--text-heading)] max-w-full truncate">
                        <Flag className="h-2.5 w-2.5 shrink-0" style={{ color: tint }} />
                        <span className="truncate">{project.currentMilestoneTitle}</span>
                      </span>
                    )}
                  </div>

                  {project.description ? (
                    <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {project.description}
                    </p>
                  ) : (
                    <p className="text-[11px] sm:text-xs text-[var(--text-muted)] italic">No description</p>
                  )}
                </div>

                <div className="relative z-10 flex items-center justify-between gap-1.5 pt-1.5 sm:pt-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px]">
                    <span className="text-[var(--text-secondary)] font-semibold">
                      <strong className="text-[var(--text-heading)]">{project.completedTasksCount}</strong>/{project.totalTasksCount} tasks
                    </span>
                    <span
                      className="hidden sm:inline-block px-2.5 py-0.5 rounded-full font-bold bg-[var(--surface-primary)]/75"
                      style={{ color: tint }}
                    >
                      {formatMinutes(project.totalEffortMinutes)} logged
                    </span>
                  </div>

                  <div className="shrink-0">
                    {isLoading ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--crimson)] animate-pulse">
                        <div className="h-2.5 w-2.5 rounded-full border-2 border-[var(--crimson)] border-t-transparent animate-spin" />
                        <span>...</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-bold text-[var(--text-heading)] bg-[var(--surface-primary)]/85 shadow-2xs group-hover:bg-[var(--surface-primary)] group-hover:shadow-xs active:scale-95 transition-all cursor-pointer">
                        <span>View</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      {showCreateModal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCreateModal(false);
            }}
          >
            <div
              className="flex min-h-full items-center justify-center pt-12 pb-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowCreateModal(false);
              }}
            >
              <div
                className="paper-modal w-full max-w-lg p-6 sm:p-7 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl relative my-auto"
                style={{
                  background:
                    "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 100%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-[var(--text-heading)]">Create New Project</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">Define a new software or delivery project</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateProject} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Project Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Cella DB, Kaizu OS, Vector Indexer"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Category / Work Area
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Database Kernel, Web Application, Compiler"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Description
                    </label>
                    <textarea
                      placeholder="What is this project delivering or building?"
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      rows={3}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Initial Next Action (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Implement B-Tree leaf node split logic"
                      value={newNextAction}
                      onChange={(e) => setNewNextAction(e.target.value)}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="paper-btn-primary rounded-full px-6 py-2 text-xs font-bold cursor-pointer"
                    >
                      Create Project
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};

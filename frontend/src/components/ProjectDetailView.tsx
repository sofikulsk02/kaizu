"use client";

import React, { useState, useEffect } from "react";
import {
  ProjectDetail,
  ProjectMilestone,
  ProjectTask,
  ProjectWorkSession,
  ProjectNote,
  ProjectStatus,
  MilestoneStatus,
  TaskStatus,
  TaskPriority,
  Api,
} from "../lib/api";
import {
  Target,
  Flag,
  FileText,
  Plus,
  Trash2,
  X,
  ArrowLeft,
  Clock,
  Pencil,
  CheckCircle2,
  Calendar,
  ChevronDown,
  Check,
} from "lucide-react";
import { Portal } from "./Portal";

interface ProjectDetailViewProps {
  projectId: string;
  onBack: () => void;
}

const PROJECT_ACCENTS = ["#225447", "#2C6E7E", "#4A7C51", "#C87638", "#E46458"] as const;

const PROJECT_STATUS_CONFIG: Record<
  ProjectStatus,
  { label: string; color: string; badgeClass: string }
> = {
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

const MILESTONE_STATUS_CONFIG: Record<
  MilestoneStatus,
  { label: string; color: string; badgeClass: string }
> = {
  UPCOMING: {
    label: "Upcoming",
    color: "#2C6E7E",
    badgeClass: "bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "#C87638",
    badgeClass: "bg-[#C87638]/18 text-[#8F4D1A] dark:text-[#F2BA85]",
  },
  COMPLETED: {
    label: "Completed",
    color: "#4A7C51",
    badgeClass: "bg-[#4A7C51]/18 text-[#2D5933] dark:text-[#8FD199]",
  },
  PAUSED: {
    label: "Paused",
    color: "#E46458",
    badgeClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
  },
};

const PRIORITY_CONFIG: Record<
  TaskPriority,
  { label: string; color: string; badgeClass: string }
> = {
  LOW: {
    label: "Low",
    color: "#2C6E7E",
    badgeClass: "bg-[#2C6E7E]/14 text-[#1F5563] dark:text-[#86C9D9]",
  },
  MEDIUM: {
    label: "Medium",
    color: "#C87638",
    badgeClass: "bg-[#C87638]/16 text-[#8F4D1A] dark:text-[#F2BA85]",
  },
  HIGH: {
    label: "High",
    color: "#E46458",
    badgeClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
  },
};

function ProjectTaskRow({
  task,
  accentColor,
  onToggle,
  onDelete,
}: {
  task: ProjectTask;
  accentColor: string;
  onToggle: (t: ProjectTask) => void;
  onDelete: (id: string) => void;
}) {
  const priorityInfo = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM;
  const isDone = task.status === "COMPLETED";

  return (
    <div className="group flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 px-2.5 sm:px-3 py-2.5 rounded-2xl hover:bg-[var(--surface-primary)]/75 transition-colors text-xs">
      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggle(task)}
          aria-label={isDone ? "Mark task incomplete" : "Mark task complete"}
          style={
            isDone
              ? { backgroundColor: accentColor, borderColor: accentColor }
              : { borderColor: `color-mix(in srgb, ${accentColor} 55%, var(--border-strong))` }
          }
          className="mt-0.5 sm:mt-0 h-[18px] w-[18px] rounded-md border-[1.75px] flex items-center justify-center shrink-0 transition-all cursor-pointer bg-[var(--surface-primary)]/85"
        >
          {isDone && <Check className="h-3 w-3 text-white stroke-[3]" />}
        </button>

        <span
          onClick={() => onToggle(task)}
          className={`font-semibold line-clamp-2 sm:truncate cursor-pointer select-none transition-colors leading-snug ${
            isDone ? "line-through text-[var(--text-muted)]" : "text-[var(--text-heading)]"
          }`}
        >
          {task.title}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${priorityInfo.badgeClass}`}>
          {priorityInfo.label}
        </span>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          className="text-[var(--text-muted)] hover:text-[#E46458] p-1 rounded-full hover:bg-[#E46458]/10 transition-colors cursor-pointer sm:opacity-60 group-hover:opacity-100"
          title="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function formatMinutes(mins: number): string {
  if (!mins || mins <= 0) return "0m";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "Not specified";
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ projectId, onBack }) => {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"milestones" | "sessions" | "notes" | "reports">("milestones");

  // Edit Project state
  const [editingProject, setEditingProject] = useState(false);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState<ProjectStatus>("IN_PROGRESS");
  const [editNextAction, setEditNextAction] = useState("");

  // Modal State: Log Work Session
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showWorkMsDropdown, setShowWorkMsDropdown] = useState(false);
  const [workSummary, setWorkSummary] = useState("");
  const [workDuration, setWorkDuration] = useState(45);
  const [workMilestoneId, setWorkMilestoneId] = useState<string>("");
  const [workTaskId, setWorkTaskId] = useState<string>("");
  const [workOutcome, setWorkOutcome] = useState("");
  const [workBlocker, setWorkBlocker] = useState("");
  const [workNextStep, setWorkNextStep] = useState("");

  // Modal State: Add/Edit Milestone
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDesc, setMilestoneDesc] = useState("");

  // Modal State: Add Task
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showTaskMsDropdown, setShowTaskMsDropdown] = useState(false);
  const [taskTargetMilestoneId, setTaskTargetMilestoneId] = useState<string>("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("MEDIUM");

  // Modal State: Add/Edit Note
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteCategory, setNoteCategory] = useState("Architecture / Decision");
  const [noteContent, setNoteContent] = useState("");

  const loadProjectDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await Api.getProjectById(projectId);
      setProject(data);
      setEditName(data.name);
      setEditCategory(data.category || "");
      setEditDesc(data.description || "");
      setEditStatus(data.status);
      setEditNextAction(data.nextAction || "");
    } catch (err: any) {
      setError(err.message || "Failed to load project details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjectDetails();
  }, [projectId]);

  // --- Handlers ---
  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setLoading(true);
    try {
      await Api.updateProject(projectId, {
        name: editName.trim(),
        category: editCategory.trim() || null,
        description: editDesc.trim() || null,
        status: editStatus,
        nextAction: editNextAction.trim() || null,
      });
      setEditingProject(false);
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to update project");
      setLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!confirm(`Are you sure you want to delete "${project?.name}"? This will delete all milestones, tasks, work sessions, and notes.`)) {
      return;
    }
    try {
      await Api.deleteProject(projectId);
      onBack();
    } catch (err: any) {
      setError(err.message || "Failed to delete project");
    }
  };

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneTitle.trim()) return;
    setLoading(true);
    try {
      await Api.createProjectMilestone(projectId, {
        title: milestoneTitle.trim(),
        description: milestoneDesc.trim() || undefined,
        status: "IN_PROGRESS",
      });
      setShowMilestoneModal(false);
      setMilestoneTitle("");
      setMilestoneDesc("");
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to create milestone");
      setLoading(false);
    }
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    if (!confirm("Delete this milestone and disassociate its tasks?")) return;
    try {
      await Api.deleteProjectMilestone(projectId, milestoneId);
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to delete milestone");
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setLoading(true);
    try {
      await Api.createProjectTask(projectId, {
        title: taskTitle.trim(),
        description: taskDesc.trim() || undefined,
        priority: taskPriority,
        milestoneId: taskTargetMilestoneId || undefined,
      });
      setShowTaskModal(false);
      setTaskTitle("");
      setTaskDesc("");
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to create task");
      setLoading(false);
    }
  };

  const handleToggleTaskStatus = async (task: ProjectTask) => {
    const nextStatus: TaskStatus = task.status === "COMPLETED" ? "TODO" : "COMPLETED";
    try {
      await Api.updateProjectTask(projectId, task.id, { status: nextStatus });
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to update task status");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await Api.deleteProjectTask(projectId, taskId);
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to delete task");
    }
  };

  const handleLogWorkSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workSummary.trim()) return;
    setLoading(true);
    try {
      await Api.createProjectWorkSession(projectId, {
        summary: workSummary.trim(),
        durationMinutes: Number(workDuration),
        outcome: workOutcome.trim() || undefined,
        blocker: workBlocker.trim() || undefined,
        nextStep: workNextStep.trim() || undefined,
        milestoneId: workMilestoneId || undefined,
        taskId: workTaskId || undefined,
      });
      setShowWorkModal(false);
      setWorkSummary("");
      setWorkOutcome("");
      setWorkBlocker("");
      setWorkNextStep("");
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to log work session");
      setLoading(false);
    }
  };

  const handleDeleteWorkSession = async (sessionId: string) => {
    if (!confirm("Delete this recorded work session?")) return;
    try {
      await Api.deleteProjectWorkSession(projectId, sessionId);
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to delete work session");
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setLoading(true);
    try {
      await Api.createProjectNote(projectId, {
        title: noteTitle.trim(),
        category: noteCategory.trim() || "Technical Decision",
        content: noteContent.trim(),
      });
      setShowNoteModal(false);
      setNoteTitle("");
      setNoteContent("");
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to add note");
      setLoading(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm("Delete this note?")) return;
    try {
      await Api.deleteProjectNote(projectId, noteId);
      loadProjectDetails();
    } catch (err: any) {
      setError(err.message || "Failed to delete note");
    }
  };

  if (loading && !project) {
    return (
      <div className="space-y-3 animate-fadeIn">
        {/* Top Header Bar Skeleton */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="h-8 w-36 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] animate-pulse" />
          <div className="flex items-center space-x-2">
            <div className="h-8 w-24 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] animate-pulse" />
            <div className="h-8 w-16 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] animate-pulse" />
          </div>
        </div>

        {/* Project Header Hero Card Skeleton */}
        <div className="paper-card p-3 sm:p-4 space-y-3 border border-[var(--border-default)] rounded-xl relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 flex-1">
              <div className="h-6 w-52 rounded bg-[var(--surface-secondary)] animate-pulse" />
              <div className="h-3.5 w-28 rounded bg-[var(--surface-secondary)] animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-[var(--surface-secondary)] animate-pulse mt-2" />
            </div>
            <div className="h-6 w-20 rounded-md bg-[var(--surface-secondary)] animate-pulse shrink-0" />
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[var(--surface-secondary)] animate-pulse" />
            ))}
          </div>
        </div>

        {/* Tab Pills Bar Skeleton */}
        <div className="flex space-x-2 overflow-x-auto pb-1">
          <div className="h-7 w-32 rounded-lg bg-[var(--surface-secondary)] animate-pulse shrink-0" />
          <div className="h-7 w-28 rounded-lg bg-[var(--surface-secondary)] animate-pulse shrink-0" />
          <div className="h-7 w-32 rounded-lg bg-[var(--surface-secondary)] animate-pulse shrink-0" />
        </div>

        {/* Milestone Cards Shimmer List Skeleton */}
        <div className="space-y-2.5">
          {[1, 2].map((i) => (
            <div key={i} className="paper-card p-3.5 space-y-2.5 border border-[var(--border-default)] rounded-xl">
              <div className="flex items-center justify-between">
                <div className="h-5 w-40 rounded bg-[var(--surface-secondary)] animate-pulse" />
                <div className="h-5 w-16 rounded bg-[var(--surface-secondary)] animate-pulse" />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-6 w-full rounded bg-[var(--surface-secondary)]/70 animate-pulse" />
                <div className="h-6 w-4/5 rounded bg-[var(--surface-secondary)]/70 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="paper-card p-8 sm:p-12 text-center space-y-3 border border-[var(--border-default)] rounded-xl">
        <div className="text-[var(--crimson)] font-bold text-sm">Project not found</div>
        <button onClick={onBack} className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold cursor-pointer">
          ← Back to Projects
        </button>
      </div>
    );
  }

  const milestones = project.milestones || [];
  const directTasks = project.directTasks || [];
  const allTasks = [...directTasks, ...milestones.flatMap((m) => m.tasks || [])];
  const workSessions = project.workSessions || [];
  const notes = project.notes || [];
  const metrics = project.metrics;

  const statusInfo = PROJECT_STATUS_CONFIG[project.status] || PROJECT_STATUS_CONFIG.IN_PROGRESS;

  return (
    <div className="space-y-4 sm:space-y-5 pb-8">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="paper-btn-secondary rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 group cursor-pointer active:scale-95 shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-[#225447] dark:text-[#82C9B5]" />
          <span className="hidden sm:inline">Back to Projects</span>
          <span className="sm:hidden">Back</span>
          {project.category && (
            <span className="hidden sm:inline text-[var(--text-muted)] font-medium ml-0.5">
              · {project.category}
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowWorkModal(true)}
            className="paper-btn-primary rounded-full px-3 sm:px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-xs"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Log Work</span>
          </button>
          <button
            type="button"
            onClick={() => setEditingProject(!editingProject)}
            className="paper-btn-secondary rounded-full px-2.5 sm:px-3.5 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">{editingProject ? "Cancel" : "Edit"}</span>
          </button>
          <button
            type="button"
            onClick={handleDeleteProject}
            className="paper-btn-danger rounded-full px-2.5 sm:px-3.5 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#E46458]/12 p-3.5 text-xs font-semibold text-[#B83227] dark:text-[#F59B92]">
          {error}
        </div>
      )}

      {/* Blended Botanical Project Hero Card */}
      <div
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--surface-primary) 86%, #225447 14%) 0%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
        }}
      >
        {!editingProject && (
          <img
            src="/trees/trees-forest-line.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute right-4 bottom-0 h-32 w-auto object-contain opacity-30 dark:opacity-18"
          />
        )}

        {editingProject ? (
          <form onSubmit={handleUpdateProject} className="space-y-3.5 relative z-10 max-w-2xl">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Project Name *
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90 font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Category
                </label>
                <input
                  type="text"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Next Action
                </label>
                <input
                  type="text"
                  value={editNextAction}
                  onChange={(e) => setEditNextAction(e.target.value)}
                  placeholder="Next concrete engineering step..."
                  className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Status
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(PROJECT_STATUS_CONFIG) as ProjectStatus[]).map((st) => {
                  const cfg = PROJECT_STATUS_CONFIG[st];
                  const active = editStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      style={
                        active
                          ? { backgroundColor: cfg.color, color: "#FFFFFF", borderColor: cfg.color }
                          : undefined
                      }
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                        active
                          ? "shadow-xs"
                          : "bg-[var(--surface-primary)]/85 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Description
              </label>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                rows={2}
                className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingProject(false)}
                className="paper-btn-secondary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="paper-btn-primary rounded-full px-5 py-1.5 text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {project.category && (
                <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]">
                  {project.category}
                </span>
              )}
              <span className={`px-3 py-0.5 rounded-full text-[11px] font-bold ${statusInfo.badgeClass}`}>
                {statusInfo.label}
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-heading)] leading-snug">
                {project.name}
              </h1>
              {project.description && (
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed mt-1">
                  {project.description}
                </p>
              )}
            </div>

            {/* Compact Metric Pills */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
              <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[var(--surface-primary)]/80 text-[#1A4237] dark:text-[#82C9B5] inline-flex items-center justify-center sm:justify-start gap-1.5">
                <Clock className="h-3 w-3 shrink-0" />
                <span>{formatMinutes(metrics.totalEffortMinutes)} logged</span>
              </span>
              <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[var(--surface-primary)]/80 text-[#1F5563] dark:text-[#86C9D9] text-center sm:text-left">
                {metrics.completedTasksCount} / {metrics.totalTasksCount} tasks
              </span>
              <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[var(--surface-primary)]/80 text-[#2D5933] dark:text-[#8FD199] text-center sm:text-left">
                {metrics.completedMilestonesCount} / {metrics.totalMilestonesCount} milestones
              </span>
              <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[#E46458]/14 text-[#B83227] dark:text-[#F59B92] text-center sm:text-left">
                {metrics.activeDaysCount} active {metrics.activeDaysCount === 1 ? "day" : "days"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Blended Next Action Banner */}
      <div
        className="p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
        style={{
          background:
            "linear-gradient(125deg, color-mix(in srgb, var(--surface-primary) 82%, #C87638 18%) 0%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
        }}
      >
        <div className="space-y-0.5 min-w-0">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8F4D1A] dark:text-[#F2BA85] flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 shrink-0" />
            <span>Next Action</span>
            {project.currentMilestone && (
              <span className="text-[var(--text-muted)] font-semibold truncate normal-case">
                · {project.currentMilestone.title}
              </span>
            )}
          </div>
          <div className="text-xs sm:text-sm font-bold text-[var(--text-heading)] line-clamp-2 sm:truncate">
            {project.nextAction || `Define your next focused step for ${project.name}`}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (project.nextAction) setWorkSummary(`Work on: ${project.nextAction}`);
            setShowWorkModal(true);
          }}
          className="paper-btn-primary rounded-full w-full sm:w-auto px-4 py-2 sm:py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 shadow-2xs"
        >
          <Clock className="h-3 w-3" />
          <span>Log Work Session →</span>
        </button>
      </div>

      {/* Floating Frosted Navigation Pill Tabs */}
      <div className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-2xl sm:rounded-full bg-[var(--surface-primary)]/70 backdrop-blur-xs w-full sm:w-auto">
        {[
          { key: "milestones", label: "Milestones & Tasks", mobileLabel: "Tasks", count: allTasks.length, color: "#225447" },
          { key: "sessions", label: "Recent Work", mobileLabel: "Work", count: workSessions.length, color: "#2C6E7E" },
          { key: "notes", label: "Notes & Context", mobileLabel: "Notes", count: notes.length, color: "#4A7C51" },
          { key: "reports", label: "Reports", mobileLabel: "Reports", count: null, color: "#C87638" },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              style={active ? { backgroundColor: tab.color, color: "#FFFFFF" } : undefined}
              className={`px-2 sm:px-3.5 py-1.5 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                active
                  ? "shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/80"
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.mobileLabel}</span>
              {tab.count !== null && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--surface-secondary)] text-[var(--text-muted)]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MILESTONES & TASKS */}
      {activeTab === "milestones" && (
        <div className="space-y-3.5 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-extrabold text-[var(--text-heading)] truncate">
                <span className="hidden sm:inline">Milestones &amp; Tasks</span>
                <span className="sm:hidden">Roadmap</span>
              </h2>
              <p className="hidden sm:block text-xs text-[var(--text-muted)]">
                Stages and tasks broken down for execution
              </p>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTaskTargetMilestoneId("");
                  setShowTaskModal(true);
                }}
                className="paper-btn-secondary rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Task</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMilestoneModal(true)}
                className="paper-btn-primary rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Milestone</span>
              </button>
            </div>
          </div>

          {milestones.length === 0 && directTasks.length === 0 ? (
            <div
              className="p-8 text-center space-y-3 rounded-3xl"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%), color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%))",
              }}
            >
              <div className="flex justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#225447]/15 text-[#225447] dark:text-[#82C9B5]">
                  <Flag className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </div>
              <div className="font-extrabold text-[var(--text-heading)] text-sm">
                No milestones or tasks yet
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Add a milestone stage (e.g. B-Tree Indexing) or direct tasks as you build.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowMilestoneModal(true)}
                  className="paper-btn-primary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add First Milestone</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {milestones.map((milestone, idx) => {
                const milestoneTasks = milestone.tasks || [];
                const completedMTasks = milestoneTasks.filter((t) => t.status === "COMPLETED").length;
                const mStatus = MILESTONE_STATUS_CONFIG[milestone.status] || MILESTONE_STATUS_CONFIG.UPCOMING;
                const accent = PROJECT_ACCENTS[idx % PROJECT_ACCENTS.length];

                return (
                  <div
                    key={milestone.id}
                    className="p-3.5 sm:p-5 space-y-3 rounded-2xl sm:rounded-3xl"
                    style={{
                      background: `linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, ${accent} 12%) 100%)`,
                    }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-2xl text-white font-extrabold text-xs shrink-0"
                          style={{ backgroundColor: accent }}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-extrabold text-[var(--text-heading)] text-sm sm:text-base leading-snug">
                              {milestone.title}
                            </h3>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${mStatus.badgeClass}`}>
                              {mStatus.label}
                            </span>
                          </div>
                          {milestone.description && (
                            <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2 sm:truncate">
                              {milestone.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0 w-full sm:w-auto">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--surface-primary)]/80 text-[var(--text-secondary)]">
                          {completedMTasks}/{milestoneTasks.length} done
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTaskTargetMilestoneId(milestone.id);
                              setShowTaskModal(true);
                            }}
                            className="paper-btn-secondary rounded-full px-3 py-1 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Task</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMilestone(milestone.id)}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[#E46458] hover:bg-[#E46458]/10 cursor-pointer transition-colors"
                            title="Delete milestone"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {milestoneTasks.length > 0 ? (
                      <div className="space-y-0.5 pt-1">
                        {milestoneTasks.map((task) => (
                          <ProjectTaskRow
                            key={task.id}
                            task={task}
                            accentColor={accent}
                            onToggle={handleToggleTaskStatus}
                            onDelete={handleDeleteTask}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--text-muted)] py-2.5 px-3.5 bg-[var(--surface-primary)]/60 rounded-2xl flex items-center justify-between">
                        <span>No tasks in this milestone yet.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setTaskTargetMilestoneId(milestone.id);
                            setShowTaskModal(true);
                          }}
                          className="font-bold hover:underline cursor-pointer text-xs"
                          style={{ color: accent }}
                        >
                          + Add Task
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {directTasks.length > 0 && (
                <div
                  className="p-4 sm:p-5 space-y-3 rounded-3xl"
                  style={{
                    background:
                      "linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 100%)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-extrabold text-[var(--text-heading)] text-sm sm:text-base">
                        Direct Tasks
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--surface-primary)]/80 text-[var(--text-secondary)]">
                        {directTasks.filter((t) => t.status === "COMPLETED").length}/{directTasks.length}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    {directTasks.map((task) => (
                      <ProjectTaskRow
                        key={task.id}
                        task={task}
                        accentColor="#2C6E7E"
                        onToggle={handleToggleTaskStatus}
                        onDelete={handleDeleteTask}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RECENT WORK (SESSIONS LOG) */}
      {activeTab === "sessions" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)]">
                Recent Work & Activity Log
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Logged deep work, debugging, and testing sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowWorkModal(true)}
              className="paper-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Session</span>
            </button>
          </div>

          {workSessions.length === 0 ? (
            <div
              className="p-8 text-center space-y-3 rounded-3xl"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%), color-mix(in srgb, var(--surface-primary) 90%, #225447 10%))",
              }}
            >
              <div className="flex justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2C6E7E]/15 text-[#2C6E7E] dark:text-[#86C9D9]">
                  <Clock className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </div>
              <div className="font-extrabold text-[var(--text-heading)] text-sm">
                No work sessions recorded yet
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Record work sessions to build evidence-backed momentum and effort history.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowWorkModal(true)}
                  className="paper-btn-primary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log First Session</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {workSessions.map((session, idx) => {
                const accent = PROJECT_ACCENTS[idx % PROJECT_ACCENTS.length];
                return (
                  <div
                    key={session.id}
                    className="p-4 sm:p-5 space-y-2.5 rounded-3xl"
                    style={{
                      background: `linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, ${accent} 12%) 100%)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white"
                          style={{ backgroundColor: accent }}
                        >
                          {formatMinutes(session.durationMinutes)}
                        </span>
                        <span className="text-xs font-semibold text-[var(--text-muted)]">
                          {formatDate(session.occurredAt)}
                        </span>
                        {session.milestone && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--surface-primary)]/80 text-[#1A4237] dark:text-[#82C9B5]">
                            {session.milestone.title}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteWorkSession(session.id)}
                        className="text-[var(--text-muted)] hover:text-[#E46458] p-1.5 rounded-full hover:bg-[#E46458]/10 transition-colors cursor-pointer"
                        title="Delete session"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-heading)]">
                      {session.summary}
                    </h4>

                    {(session.outcome || session.blocker || session.nextStep) && (
                      <div className="bg-[var(--surface-primary)]/75 p-3 rounded-2xl text-xs space-y-1.5 text-[var(--text-secondary)]">
                        {session.outcome && (
                          <div>
                            <strong className="text-[#1A4237] dark:text-[#82C9B5]">Outcome:</strong>{" "}
                            {session.outcome}
                          </div>
                        )}
                        {session.blocker && (
                          <div>
                            <strong className="text-[#B83227] dark:text-[#F59B92]">Blocker:</strong>{" "}
                            {session.blocker}
                          </div>
                        )}
                        {session.nextStep && (
                          <div>
                            <strong className="text-[#1F5563] dark:text-[#86C9D9]">Next Action:</strong>{" "}
                            {session.nextStep}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NOTES & TECHNICAL CONTEXT */}
      {activeTab === "notes" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)]">
                Notes & Technical Context
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Design tradeoffs, architecture decisions, and links
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNoteModal(true)}
              className="paper-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Note</span>
            </button>
          </div>

          {notes.length === 0 ? (
            <div
              className="p-8 text-center space-y-3 rounded-3xl"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #4A7C51 10%), color-mix(in srgb, var(--surface-primary) 90%, #225447 10%))",
              }}
            >
              <div className="flex justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A7C51]/15 text-[#2D5933] dark:text-[#8FD199]">
                  <FileText className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </div>
              <div className="font-extrabold text-[var(--text-heading)] text-sm">No notes captured yet</div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Record technical decisions and references right alongside your project.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowNoteModal(true)}
                  className="paper-btn-primary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add First Note</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {notes.map((note, idx) => {
                const accent = PROJECT_ACCENTS[idx % PROJECT_ACCENTS.length];
                return (
                  <div
                    key={note.id}
                    className="p-4 sm:p-5 space-y-2.5 rounded-3xl flex flex-col justify-between"
                    style={{
                      background: `linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, ${accent} 12%) 100%)`,
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-heading)] truncate">
                          {note.title}
                        </h4>
                        {note.category && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 bg-[var(--surface-primary)]/85"
                            style={{ color: accent }}
                          >
                            {note.category}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed line-clamp-4">
                        {note.content}
                      </p>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>{formatDate(note.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-[var(--text-muted)] hover:text-[#E46458] font-bold transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: REPORTS & PROGRESS */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)]">
              Project Progress & Effort Reports
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Summary of completion metrics, consistency, and time invested
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div
              className="p-5 rounded-3xl space-y-1.5"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%), color-mix(in srgb, var(--surface-primary) 82%, #4A7C51 18%))",
              }}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Task Completion Rate
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#1A4237] dark:text-[#82C9B5]">
                {metrics.taskProgressPercentage !== null ? `${metrics.taskProgressPercentage}%` : "—"}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                {metrics.completedTasksCount} of {metrics.totalTasksCount} tasks completed
              </div>
            </div>

            <div
              className="p-5 rounded-3xl space-y-1.5"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%), color-mix(in srgb, var(--surface-primary) 82%, #225447 18%))",
              }}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Milestones Progress
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#1F5563] dark:text-[#86C9D9]">
                {metrics.completedMilestonesCount} / {metrics.totalMilestonesCount}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">Milestones delivered</div>
            </div>

            <div
              className="p-5 rounded-3xl space-y-1.5"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 88%, #E46458 12%), color-mix(in srgb, var(--surface-primary) 84%, #C87638 16%))",
              }}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Total Effort Invested
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#B83227] dark:text-[#F59B92]">
                {formatMinutes(metrics.totalEffortMinutes)}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                Across {metrics.activeDaysCount} active days
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LOG WORK SESSION */}
      {showWorkModal && (() => {
        const selectedMs = milestones.find((m) => m.id === workMilestoneId);
        const closeWorkModal = () => {
          setShowWorkMsDropdown(false);
          setShowWorkModal(false);
        };
        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeWorkModal();
              }}
            >
              <div
                className="flex min-h-full items-center justify-center pt-12 pb-8"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeWorkModal();
                }}
              >
                <div
                  className="paper-modal w-full max-w-lg p-6 sm:p-7 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl relative my-auto"
                  style={{
                    background:
                      "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 100%)",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (showWorkMsDropdown) setShowWorkMsDropdown(false);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-extrabold text-[var(--text-heading)]">Log Work Session</h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">Record progress on {project.name}</p>
                    </div>
                    <button
                      type="button"
                      onClick={closeWorkModal}
                      className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      setShowWorkMsDropdown(false);
                      handleLogWorkSession(e);
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        What did you work on? *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Implemented B-Tree node split & concurrency locks"
                        value={workSummary}
                        onChange={(e) => setWorkSummary(e.target.value)}
                        required
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                        autoFocus
                      />
                    </div>

                    {/* Custom Milestone Selector */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Link to Milestone (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowWorkMsDropdown((prev) => !prev)}
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="truncate">
                          {selectedMs ? selectedMs.title : "General Project Work"}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                            showWorkMsDropdown ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showWorkMsDropdown && (
                        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl max-h-48 overflow-y-auto py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setWorkMilestoneId("");
                              setShowWorkMsDropdown(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                              workMilestoneId === ""
                                ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                            }`}
                          >
                            <span className="truncate">General Project Work</span>
                            {workMilestoneId === "" && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                          {milestones.map((m) => {
                            const active = workMilestoneId === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setWorkMilestoneId(m.id);
                                  setShowWorkMsDropdown(false);
                                }}
                                className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                                  active
                                    ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                    : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                                }`}
                              >
                                <span className="truncate">{m.title}</span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                          Duration
                        </label>
                        <span className="text-xs font-extrabold text-[#2C6E7E] dark:text-[#86C9D9]">
                          {formatMinutes(workDuration)}
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-2">
                        {[15, 30, 45, 60, 90, 120, 180].map((mins) => {
                          const active = workDuration === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => setWorkDuration(mins)}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer border ${
                                active
                                  ? "bg-[#2C6E7E] border-[#2C6E7E] text-white shadow-xs"
                                  : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                              }`}
                            >
                              {formatMinutes(mins)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Outcome / Accomplishment (Optional)
                      </label>
                      <textarea
                        placeholder="e.g. All unit tests passing cleanly"
                        value={workOutcome}
                        onChange={(e) => setWorkOutcome(e.target.value)}
                        rows={2}
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                          Blocker / Issue (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Concurrency deadlocks"
                          value={workBlocker}
                          onChange={(e) => setWorkBlocker(e.target.value)}
                          className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                          Next Action (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Write recovery tests"
                          value={workNextStep}
                          onChange={(e) => setWorkNextStep(e.target.value)}
                          className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={closeWorkModal}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                      >
                        Save Work Session
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Portal>
        );
      })()}

      {/* MODAL: ADD MILESTONE */}
      {showMilestoneModal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowMilestoneModal(false);
            }}
          >
            <div
              className="flex min-h-full items-center justify-center pt-12 pb-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowMilestoneModal(false);
              }}
            >
              <div
                className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] relative my-auto shadow-2xl"
                style={{
                  background:
                    "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 100%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Add Milestone</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">Define a major stage or deliverable</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMilestoneModal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateMilestone} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Milestone Title *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. B-Tree Indexing, WAL Recovery"
                      value={milestoneTitle}
                      onChange={(e) => setMilestoneTitle(e.target.value)}
                      required
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Description (Optional)
                    </label>
                    <textarea
                      placeholder="Scope or objectives of this stage..."
                      value={milestoneDesc}
                      onChange={(e) => setMilestoneDesc(e.target.value)}
                      rows={2}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>
                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowMilestoneModal(false)}
                      className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                    >
                      Create Milestone
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: ADD TASK */}
      {showTaskModal && (() => {
        const selectedMs = milestones.find((m) => m.id === taskTargetMilestoneId);
        const closeTaskModal = () => {
          setShowTaskMsDropdown(false);
          setShowTaskModal(false);
        };
        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeTaskModal();
              }}
            >
              <div
                className="flex min-h-full items-center justify-center pt-12 pb-8"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeTaskModal();
                }}
              >
                <div
                  className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] relative my-auto shadow-2xl"
                  style={{
                    background:
                      "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #4A7C51 10%) 100%)",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (showTaskMsDropdown) setShowTaskMsDropdown(false);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Add Task</h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Create an actionable task for {project.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeTaskModal}
                      className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      setShowTaskMsDropdown(false);
                      handleCreateTask(e);
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Task Title *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Implement leaf node split logic"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        required
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                        autoFocus
                      />
                    </div>

                    {/* Custom Milestone Selector */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Milestone
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowTaskMsDropdown((prev) => !prev)}
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="truncate">
                          {selectedMs ? selectedMs.title : "Direct Project Task (Un-grouped)"}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                            showTaskMsDropdown ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showTaskMsDropdown && (
                        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl max-h-48 overflow-y-auto py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTaskTargetMilestoneId("");
                              setShowTaskMsDropdown(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                              taskTargetMilestoneId === ""
                                ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                            }`}
                          >
                            <span className="truncate">Direct Project Task (Un-grouped)</span>
                            {taskTargetMilestoneId === "" && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                          {milestones.map((m) => {
                            const active = taskTargetMilestoneId === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setTaskTargetMilestoneId(m.id);
                                  setShowTaskMsDropdown(false);
                                }}
                                className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                                  active
                                    ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                    : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                                }`}
                              >
                                <span className="truncate">{m.title}</span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Priority
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(["LOW", "MEDIUM", "HIGH"] as TaskPriority[]).map((p) => {
                          const pInfo = PRIORITY_CONFIG[p];
                          const active = taskPriority === p;
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setTaskPriority(p)}
                              style={
                                active
                                  ? {
                                      backgroundColor: pInfo.color,
                                      color: "#FFFFFF",
                                      borderColor: pInfo.color,
                                    }
                                  : undefined
                              }
                              className={`py-2 px-3 rounded-2xl text-xs font-bold transition-all cursor-pointer border ${
                                active
                                  ? "shadow-xs"
                                  : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                              }`}
                            >
                              {pInfo.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={closeTaskModal}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                      >
                        Create Task
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Portal>
        );
      })()}

      {/* MODAL: ADD NOTE */}
      {showNoteModal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowNoteModal(false);
            }}
          >
            <div
              className="flex min-h-full items-center justify-center pt-12 pb-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowNoteModal(false);
              }}
            >
              <div
                className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] relative my-auto shadow-2xl"
                style={{
                  background:
                    "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 100%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Add Technical Note</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Capture architecture, tradeoffs, or references
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNoteModal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateNote} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Title *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. WAL Frame Header Architecture"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      required
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Category
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Architectural Decision, Resource, Lesson Learned"
                      value={noteCategory}
                      onChange={(e) => setNoteCategory(e.target.value)}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Content *
                    </label>
                    <textarea
                      placeholder="Explain technical context, tradeoffs, links..."
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      required
                      rows={3}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowNoteModal(false)}
                      className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                    >
                      Save Note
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

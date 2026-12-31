"use client";

import React, { useState } from "react";
import {
  Api,
  GoalDetail,
  GoalTask,
  Milestone,
  GoalStatus,
  MilestoneStatus,
  TaskStatus,
  TaskPriority,
} from "../lib/api";
import {
  ArrowLeft,
  Pencil,
  Clock,
  Target,
  Sparkles,
  Zap,
  Map,
  Check,
  Plus,
  Trash2,
  Calendar,
  X,
  Layers,
  History,
  ChevronDown,
} from "lucide-react";
import { Portal } from "./Portal";

const GOAL_ACCENTS = [
  "#225447", // Pine Green
  "#2C6E7E", // Lakeside Teal
  "#4A7C51", // Meadow Olive
  "#C87638", // Warm Amber
  "#E46458", // Sunrise Coral
] as const;

const GOAL_STATUS_CONFIG: Record<
  GoalStatus,
  { label: string; color: string; pillClass: string }
> = {
  ACTIVE: {
    label: "Active",
    color: "#225447",
    pillClass: "bg-[#225447]/15 text-[#1A4237] dark:text-[#82C9B5]",
  },
  COMPLETED: {
    label: "Completed",
    color: "#4A7C51",
    pillClass: "bg-[#4A7C51]/18 text-[#2D5933] dark:text-[#8FD199]",
  },
  PAUSED: {
    label: "Paused",
    color: "#C87638",
    pillClass: "bg-[#C87638]/18 text-[#8F4D1A] dark:text-[#F2BA85]",
  },
  STOPPED: {
    label: "Stopped",
    color: "#E46458",
    pillClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
  },
};

const MILESTONE_STATUS_CONFIG: Record<
  MilestoneStatus,
  { label: string; color: string; pillClass: string }
> = {
  UPCOMING: {
    label: "Upcoming",
    color: "#2C6E7E",
    pillClass: "bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "#C87638",
    pillClass: "bg-[#C87638]/18 text-[#8F4D1A] dark:text-[#F2BA85]",
  },
  COMPLETED: {
    label: "Completed",
    color: "#4A7C51",
    pillClass: "bg-[#4A7C51]/18 text-[#2D5933] dark:text-[#8FD199]",
  },
  PAUSED: {
    label: "Paused",
    color: "#E46458",
    pillClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
  },
};

const PRIORITY_STYLES: Record<
  TaskPriority,
  { label: string; color: string; pillClass: string }
> = {
  LOW: {
    label: "Low",
    color: "#2C6E7E",
    pillClass: "bg-[#2C6E7E]/14 text-[#1F5563] dark:text-[#86C9D9]",
  },
  MEDIUM: {
    label: "Medium",
    color: "#C87638",
    pillClass: "bg-[#C87638]/16 text-[#8F4D1A] dark:text-[#F2BA85]",
  },
  HIGH: {
    label: "High",
    color: "#E46458",
    pillClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
  },
};

function GoalTaskRow({
  task,
  accentColor,
  onToggle,
  onDelete,
}: {
  task: GoalTask;
  accentColor: string;
  onToggle: (t: GoalTask) => void;
  onDelete: (id: string) => void;
}) {
  const isDone = task.status === "COMPLETED";
  const pStyle = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.MEDIUM;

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
            isDone
              ? "line-through text-[var(--text-muted)]"
              : "text-[var(--text-heading)]"
          }`}
        >
          {task.title}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${pStyle.pillClass}`}>
          {pStyle.label}
        </span>
        {task.estimateMinutes && (
          <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[var(--surface-primary)]/75 text-[var(--text-muted)]">
            {task.estimateMinutes}m
          </span>
        )}
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          className="text-[var(--text-muted)] hover:text-[#E46458] cursor-pointer p-1 rounded-full hover:bg-[#E46458]/10 transition-colors sm:opacity-60 group-hover:opacity-100"
          title="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

interface GoalDetailViewProps {
  goalDetail: GoalDetail;
  onBack: () => void;
  onRefresh: () => void;
}

export const GoalDetailView: React.FC<GoalDetailViewProps> = ({
  goalDetail,
  onBack,
  onRefresh,
}) => {
  // Simplified 2-tab architecture
  const [activeTabSection, setActiveTabSection] = useState<"roadmap" | "activity">("roadmap");

  const [generatingBreakdown, setGeneratingBreakdown] = useState(false);

  // Modal / Form States
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showLogAction, setShowLogAction] = useState(false);
  const [showEditGoal, setShowEditGoal] = useState(false);
  const [showTaskMsDropdown, setShowTaskMsDropdown] = useState(false);
  const [showActTaskDropdown, setShowActTaskDropdown] = useState(false);

  // Selected Milestone for Task Creation
  const [targetMilestoneId, setTargetMilestoneId] = useState<string | undefined>(undefined);

  // Add Milestone Form State
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msTargetDate, setMsTargetDate] = useState("");
  const [loadingMilestone, setLoadingMilestone] = useState(false);

  // Edit Milestone State
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [editMsTitle, setEditMsTitle] = useState("");
  const [editMsDesc, setEditMsDesc] = useState("");
  const [editMsTargetDate, setEditMsTargetDate] = useState("");
  const [editMsStatus, setEditMsStatus] = useState<MilestoneStatus>("UPCOMING");
  const [loadingEditMilestone, setLoadingEditMilestone] = useState(false);
  const [deletingMilestoneId, setDeletingMilestoneId] = useState<string | null>(null);

  // Add Task Form State
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("MEDIUM");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskEstimate, setTaskEstimate] = useState<number | "">("");
  const [loadingTask, setLoadingTask] = useState(false);

  // Log Daily Action Form State (Streamlined)
  const [actSummary, setActSummary] = useState("");
  const [actDuration, setActDuration] = useState<number | "">(30);
  const [actTaskId, setActTaskId] = useState<string>("");
  const [actMilestoneId, setActMilestoneId] = useState<string>("");
  const [showMoreActionFields, setShowMoreActionFields] = useState(false);
  const [actOutcome, setActOutcome] = useState("");
  const [actBlocker, setActBlocker] = useState("");
  const [actNextStep, setActNextStep] = useState("");
  const [refWentWell, setRefWentWell] = useState("");
  const [refDifficulty, setRefDifficulty] = useState("");
  const [refLearning, setRefLearning] = useState("");
  const [refNextChange, setRefNextChange] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);

  // Goal Edit Form State
  const [editTitle, setEditTitle] = useState(goalDetail.title);
  const [editDesc, setEditDesc] = useState(goalDetail.description || "");
  const [editCategory, setEditCategory] = useState(goalDetail.category || "");
  const [editSuccess, setEditSuccess] = useState(goalDetail.successDefinition || "");
  const [editTargetDate, setEditTargetDate] = useState(
    goalDetail.targetDate ? goalDetail.targetDate.split("T")[0] : ""
  );
  const [editStatus, setEditStatus] = useState<GoalStatus>(goalDetail.status);
  const [loadingEdit, setLoadingEdit] = useState(false);


  const handleGenerateBreakdown = async () => {
    setGeneratingBreakdown(true);
    try {
      await Api.generateGoalBreakdown(goalDetail.id);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to generate plan breakdown");
    } finally {
      setGeneratingBreakdown(false);
    }
  };

  // Handlers
  const handleToggleTaskStatus = async (task: GoalTask) => {
    try {
      const newStatus: TaskStatus = task.status === "COMPLETED" ? "TODO" : "COMPLETED";
      await Api.updateGoalTask(goalDetail.id, task.id, { status: newStatus });
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to update task status");
    }
  };

  const handleCreateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    setLoadingMilestone(true);
    try {
      await Api.createMilestone(goalDetail.id, {
        title: msTitle.trim(),
        description: msDesc.trim() || undefined,
        targetDate: msTargetDate || undefined,
      });
      setMsTitle("");
      setMsDesc("");
      setMsTargetDate("");
      setShowAddMilestone(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to create milestone");
    } finally {
      setLoadingMilestone(false);
    }
  };

  const handleDeleteMilestone = async (milestoneId: string, milestoneTitle: string) => {
    if (
      !confirm(
        `Are you sure you want to delete milestone "${milestoneTitle}"? Any tasks in this milestone will remain in the goal without a milestone.`
      )
    ) {
      return;
    }
    setDeletingMilestoneId(milestoneId);
    try {
      await Api.deleteMilestone(goalDetail.id, milestoneId);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete milestone");
    } finally {
      setDeletingMilestoneId(null);
    }
  };

  const handleOpenEditMilestone = (ms: Milestone) => {
    setEditingMilestone(ms);
    setEditMsTitle(ms.title);
    setEditMsDesc(ms.description || "");
    setEditMsTargetDate(ms.targetDate ? ms.targetDate.split("T")[0] : "");
    setEditMsStatus(ms.status);
  };

  const handleSaveMilestoneEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone || !editMsTitle.trim()) return;
    setLoadingEditMilestone(true);
    try {
      await Api.updateMilestone(goalDetail.id, editingMilestone.id, {
        title: editMsTitle.trim(),
        description: editMsDesc.trim() || null,
        targetDate: editMsTargetDate || null,
        status: editMsStatus,
      });
      setEditingMilestone(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to update milestone");
    } finally {
      setLoadingEditMilestone(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return;
    try {
      await Api.deleteGoalTask(goalDetail.id, taskId);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete task");
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setLoadingTask(true);
    try {
      await Api.createGoalTask(goalDetail.id, {
        title: taskTitle.trim(),
        description: taskDesc.trim() || undefined,
        milestoneId: targetMilestoneId,
        priority: taskPriority,
        dueDate: taskDueDate || undefined,
        estimateMinutes: typeof taskEstimate === "number" ? taskEstimate : undefined,
      });
      setTaskTitle("");
      setTaskDesc("");
      setTaskDueDate("");
      setTaskEstimate("");
      setShowAddTask(false);
      setTargetMilestoneId(undefined);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to create task");
    } finally {
      setLoadingTask(false);
    }
  };

  const handleLogDailyAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actSummary.trim()) return;
    setLoadingAction(true);
    try {
      await Api.createDailyAction(goalDetail.id, {
        summary: actSummary.trim(),
        taskId: actTaskId || undefined,
        milestoneId: actMilestoneId || undefined,
        durationMinutes: typeof actDuration === "number" ? actDuration : undefined,
        outcome: actOutcome.trim() || undefined,
        blocker: actBlocker.trim() || undefined,
        nextStep: actNextStep.trim() || undefined,
        reflection:
          refWentWell.trim() || refDifficulty.trim() || refLearning.trim() || refNextChange.trim()
            ? {
                wentWell: refWentWell.trim() || undefined,
                difficulty: refDifficulty.trim() || undefined,
                learning: refLearning.trim() || undefined,
                nextChange: refNextChange.trim() || undefined,
              }
            : undefined,
      });
      setActSummary("");
      setActDuration(30);
      setActTaskId("");
      setActMilestoneId("");
      setActOutcome("");
      setActBlocker("");
      setActNextStep("");
      setRefWentWell("");
      setRefDifficulty("");
      setRefLearning("");
      setRefNextChange("");
      setShowMoreActionFields(false);
      setShowLogAction(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to log work");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSaveGoalEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingEdit(true);
    try {
      await Api.updateGoal(goalDetail.id, {
        title: editTitle.trim(),
        description: editDesc.trim() || undefined,
        category: editCategory.trim() || undefined,
        successDefinition: editSuccess.trim() || undefined,
        targetDate: editTargetDate || undefined,
        status: editStatus,
      });
      setShowEditGoal(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to update goal");
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (confirm("Are you sure you want to delete this goal and all its milestones and tasks?")) {
      try {
        await Api.deleteGoal(goalDetail.id);
        onBack();
      } catch (err: any) {
        alert(err.message || "Failed to delete goal");
      }
    }
  };

  const handleCreateTaskFromNextStep = (nextStepText: string) => {
    setTaskTitle(nextStepText);
    setShowAddTask(true);
  };

  const { metrics, todaysFocusTask } = goalDetail;
  const formattedTargetDate = goalDetail.targetDate
    ? new Date(goalDetail.targetDate).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : null;

  // Direct tasks not associated with any milestone
  const directTasks = goalDetail.tasks.filter((t) => !t.milestoneId);

  const goalStatusInfo = GOAL_STATUS_CONFIG[goalDetail.status] ?? GOAL_STATUS_CONFIG.ACTIVE;
  const progressPct = metrics.taskProgressPercentage ?? 0;

  return (
    <div className="space-y-4 sm:space-y-5 pb-8">
      {/* Top Header Navigation & Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="paper-btn-secondary rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 group cursor-pointer active:scale-95 shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-[#225447] dark:text-[#82C9B5]" />
          <span className="hidden sm:inline">Back to Goals</span>
          <span className="sm:hidden">Back</span>
          {goalDetail.category && (
            <span className="hidden sm:inline text-[var(--text-muted)] font-medium ml-0.5">
              · {goalDetail.category}
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLogAction(true)}
            className="paper-btn-primary rounded-full px-3 sm:px-4 py-1.5 text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Log Work</span>
          </button>

          <button
            type="button"
            onClick={() => setShowEditGoal(true)}
            className="paper-btn-secondary rounded-full px-2.5 sm:px-3.5 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
            title="Edit Goal"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">Edit</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteGoal}
            className="paper-btn-danger rounded-full px-2.5 sm:px-3.5 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
            title="Delete Goal"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Blended Botanical Goal Hero Card */}
      <div
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--surface-primary) 86%, #225447 14%) 0%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
        }}
      >
        {/* Right decorative tree watermark */}
        <img
          src="/trees/tree-oak.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block absolute right-4 bottom-0 h-36 w-auto object-contain opacity-35 dark:opacity-20"
        />

        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]">
              {goalDetail.category || "General Goal"}
            </span>
            <span className={`px-3 py-0.5 rounded-full text-[11px] font-bold ${goalStatusInfo.pillClass}`}>
              {goalStatusInfo.label}
            </span>
            <span className="px-3 py-0.5 rounded-full text-[11px] font-extrabold bg-[#225447] text-white">
              {progressPct}% Done
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-heading)] leading-snug">
              {goalDetail.title}
            </h1>
            {goalDetail.description && (
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mt-1">
                {goalDetail.description}
              </p>
            )}
          </div>

          {goalDetail.successDefinition && (
            <div className="inline-flex items-center gap-2 text-xs text-[var(--text-heading)] bg-[var(--surface-primary)]/75 backdrop-blur-xs px-3.5 py-1.5 rounded-full max-w-full">
              <Target className="h-3.5 w-3.5 text-[#225447] dark:text-[#82C9B5] shrink-0" />
              <span className="font-bold text-[#225447] dark:text-[#82C9B5] shrink-0">Outcome:</span>
              <span className="truncate font-medium">{goalDetail.successDefinition}</span>
            </div>
          )}

          {/* Compact Botanical Metric Pills & Smooth Progress */}
          <div className="space-y-2.5 pt-1">
            <div className="h-2 w-full max-w-md bg-[var(--surface-primary)]/70 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  background: "linear-gradient(90deg, #225447 0%, #2C6E7E 65%, #4A7C51 100%)",
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[var(--surface-primary)]/75 text-[#1A4237] dark:text-[#82C9B5] text-center sm:text-left">
                {metrics.completedTasksCount} / {metrics.totalTasksCount} tasks
              </span>
              <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[var(--surface-primary)]/75 text-[#1F5563] dark:text-[#86C9D9] text-center sm:text-left">
                {metrics.completedMilestonesCount} / {metrics.totalMilestonesCount} milestones
              </span>
              {formattedTargetDate && (
                <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[var(--surface-primary)]/75 text-[#8F4D1A] dark:text-[#F2BA85] inline-flex items-center justify-center sm:justify-start gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>{formattedTargetDate}</span>
                </span>
              )}
              {metrics.totalDurationMinutes > 0 && (
                <span className="px-3 py-1.5 sm:py-1 rounded-full bg-[#E46458]/14 text-[#B83227] dark:text-[#F59B92] inline-flex items-center justify-center sm:justify-start gap-1">
                  <Clock className="h-3 w-3" />
                  <span>
                    {Math.floor(metrics.totalDurationMinutes / 60)}h {metrics.totalDurationMinutes % 60}m logged
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Frosted 2-Tab Navigation */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-2xl sm:rounded-full bg-[var(--surface-primary)]/70 backdrop-blur-xs w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setActiveTabSection("roadmap")}
          className={`px-3 sm:px-4 py-1.5 rounded-xl sm:rounded-full text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition-all ${
            activeTabSection === "roadmap"
              ? "bg-[#225447] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/80"
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Milestones &amp; Tasks</span>
          <span className="sm:hidden">Tasks</span>
          <span
            className={`px-1.5 sm:px-2 py-0.2 rounded-full text-[10px] font-extrabold ${
              activeTabSection === "roadmap"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-secondary)] text-[var(--text-muted)]"
            }`}
          >
            {metrics.completedTasksCount}/{metrics.totalTasksCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTabSection("activity")}
          className={`px-3 sm:px-4 py-1.5 rounded-xl sm:rounded-full text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition-all ${
            activeTabSection === "activity"
              ? "bg-[#2C6E7E] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/80"
          }`}
        >
          <History className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Activity Log</span>
          <span className="sm:hidden">Activity</span>
          <span
            className={`px-1.5 sm:px-2 py-0.2 rounded-full text-[10px] font-extrabold ${
              activeTabSection === "activity"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-secondary)] text-[var(--text-muted)]"
            }`}
          >
            {goalDetail.dailyActions.length}
          </span>
        </button>
      </div>

      {/* TAB 1: MILESTONES & TASKS (Unified Roadmap) */}
      {activeTabSection === "roadmap" && (
        <div className="space-y-3.5 sm:space-y-4">
          {/* Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)]">Roadmap</h2>
              <p className="hidden sm:block text-xs text-[var(--text-muted)]">
                Break outcomes into stages and check off tasks as you go.
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={handleGenerateBreakdown}
                disabled={generatingBreakdown}
                className="paper-btn-secondary rounded-full px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
                title="Auto-Breakdown Plan with AI"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C87638]" />
                <span>{generatingBreakdown ? "Planning..." : "Auto-Plan"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTargetMilestoneId(undefined);
                  setShowAddTask(true);
                }}
                className="paper-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Task</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddMilestone(true)}
                className="paper-btn-secondary rounded-full px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Milestone</span>
              </button>
            </div>
          </div>

          {/* Blended Focus Task Banner */}
          {todaysFocusTask && (
            <div
              className="p-3.5 rounded-2xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs"
              style={{
                background:
                  "linear-gradient(125deg, color-mix(in srgb, var(--surface-primary) 82%, #C87638 18%) 0%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[#C87638] text-white shrink-0">
                  <Zap className="h-3 w-3" />
                  <span>Up Next</span>
                </span>
                <span className="font-bold text-sm text-[var(--text-heading)] truncate">
                  {todaysFocusTask.title}
                </span>
              </div>

              <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleTaskStatus(todaysFocusTask)}
                  className="paper-btn-primary rounded-full px-3 py-1 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <Check className="h-3 w-3" />
                  <span>Done</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActTaskId(todaysFocusTask.id);
                    setActSummary(`Worked on: ${todaysFocusTask.title}`);
                    setShowLogAction(true);
                  }}
                  className="paper-btn-secondary rounded-full px-3 py-1 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <Clock className="h-3 w-3" />
                  <span>Log</span>
                </button>
              </div>
            </div>
          )}

          {/* Milestones List */}
          {goalDetail.milestones.length === 0 && directTasks.length === 0 ? (
            <div
              className="p-8 text-center space-y-3 rounded-3xl"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%), color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%))",
              }}
            >
              <div className="flex justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#225447]/15 text-[#225447] dark:text-[#82C9B5]">
                  <Map className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </div>
              <div className="font-extrabold text-[var(--text-heading)] text-sm">
                No roadmap items added yet
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Break this goal into milestones or add actionable tasks to track execution.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMilestone(true)}
                  className="paper-btn-secondary rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add First Milestone</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetMilestoneId(undefined);
                    setShowAddTask(true);
                  }}
                  className="paper-btn-secondary rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Quick Task</span>
                </button>
                <button
                  type="button"
                  onClick={handleGenerateBreakdown}
                  disabled={generatingBreakdown}
                  className="paper-btn-primary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{generatingBreakdown ? "Generating..." : "Auto-Plan with AI"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Render Milestones (Soft blended cards, flat task rows inside) */}
              {goalDetail.milestones.map((ms, idx) => {
                const msCompletedTasks = ms.tasks.filter((t) => t.status === "COMPLETED").length;
                const accent = GOAL_ACCENTS[idx % GOAL_ACCENTS.length];
                const msStatusInfo = MILESTONE_STATUS_CONFIG[ms.status] ?? MILESTONE_STATUS_CONFIG.UPCOMING;

                return (
                  <div
                    key={ms.id}
                    className="p-3.5 sm:p-5 space-y-3 rounded-2xl sm:rounded-3xl transition-all"
                    style={{
                      background: `linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, ${accent} 12%) 100%)`,
                    }}
                  >
                    {/* Milestone Header (no hard divider line) */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-2xl text-white font-extrabold text-xs shrink-0 shadow-2xs"
                          style={{ backgroundColor: accent }}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-extrabold text-[var(--text-heading)] text-sm sm:text-base leading-snug">
                              {ms.title}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full shrink-0 ${msStatusInfo.pillClass}`}
                            >
                              {msStatusInfo.label}
                            </span>
                          </div>
                          {ms.description && (
                            <p className="text-xs text-[var(--text-muted)] line-clamp-2 sm:truncate mt-0.5">
                              {ms.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0 w-full sm:w-auto">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--surface-primary)]/80 text-[var(--text-secondary)]">
                          {msCompletedTasks}/{ms.tasks.length} tasks
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTargetMilestoneId(ms.id);
                              setShowAddTask(true);
                            }}
                            className="paper-btn-secondary rounded-full px-3 py-1 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="Add task to milestone"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Task</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditMilestone(ms)}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/80 transition-colors cursor-pointer"
                            title="Edit milestone"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMilestone(ms.id, ms.title)}
                            disabled={deletingMilestoneId === ms.id}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[#E46458] hover:bg-[#E46458]/10 transition-colors cursor-pointer disabled:opacity-50"
                            title="Delete milestone"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Milestone Tasks (flat rows, no boxed task cards) */}
                    {ms.tasks.length > 0 ? (
                      <div className="space-y-0.5 pt-1">
                        {ms.tasks.map((task) => (
                          <GoalTaskRow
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
                        <span>No tasks in this milestone stage yet.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setTargetMilestoneId(ms.id);
                            setShowAddTask(true);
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

              {/* General / Direct Tasks */}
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
                      <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-[var(--surface-primary)]/80 text-[var(--text-secondary)]">
                        {directTasks.filter((t) => t.status === "COMPLETED").length}/{directTasks.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setTargetMilestoneId(undefined);
                        setShowAddTask(true);
                      }}
                      className="paper-btn-secondary rounded-full px-3 py-1 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Task</span>
                    </button>
                  </div>

                  <div className="space-y-0.5">
                    {directTasks.map((task) => (
                      <GoalTaskRow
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

      {/* TAB 2: ACTIVITY LOG (High-contrast botanical cards) */}
      {activeTabSection === "activity" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)]">
                Activity Log
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Recorded work sessions and reflections toward this goal.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowLogAction(true)}
              className="paper-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-xs shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Work</span>
            </button>
          </div>

          {goalDetail.dailyActions.length === 0 && goalDetail.reflections.length === 0 ? (
            <div
              className="p-8 text-center space-y-3 rounded-3xl"
              style={{
                background:
                  "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%), color-mix(in srgb, var(--surface-primary) 90%, #225447 10%))",
              }}
            >
              <div className="font-extrabold text-[var(--text-heading)] text-sm">
                No activity logged yet
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Log what you actually worked on today to build momentum and record accomplishments.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowLogAction(true)}
                  className="paper-btn-primary rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log First Action</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {goalDetail.dailyActions.map((action, idx) => {
                const accent = GOAL_ACCENTS[idx % GOAL_ACCENTS.length];
                return (
                  <div
                    key={action.id}
                    className="p-4 sm:p-5 space-y-2.5 rounded-3xl"
                    style={{
                      background: `linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, ${accent} 12%) 100%)`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs font-bold flex flex-wrap items-center gap-2">
                          <span style={{ color: accent }}>
                            {new Date(action.occurredAt).toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                          {action.durationMinutes && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[var(--surface-primary)]/80 text-[#1F5563] dark:text-[#86C9D9] inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {action.durationMinutes} mins
                            </span>
                          )}
                          {action.task && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] truncate max-w-[200px]">
                              {action.task.title}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-heading)]">
                          {action.summary}
                        </h4>
                      </div>

                      <button
                        type="button"
                        onClick={() => Api.deleteDailyAction(goalDetail.id, action.id).then(onRefresh)}
                        className="text-[var(--text-muted)] hover:text-[#E46458] cursor-pointer p-1.5 rounded-full hover:bg-[#E46458]/10 transition-colors shrink-0"
                        title="Delete action"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {action.outcome && (
                      <div className="p-2.5 rounded-2xl bg-[var(--surface-primary)]/75 text-xs text-[var(--text-secondary)]">
                        <strong className="text-[#1A4237] dark:text-[#82C9B5]">Accomplishment:</strong>{" "}
                        {action.outcome}
                      </div>
                    )}

                    {action.blocker && (
                      <div className="p-2.5 rounded-2xl bg-[#C87638]/12 text-xs text-[#8F4D1A] dark:text-[#F2BA85]">
                        <strong>Difficulty:</strong> {action.blocker}
                      </div>
                    )}

                    {action.nextStep && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-[#225447]/10 text-[#1A4237] dark:text-[#82C9B5] p-2.5 rounded-2xl">
                        <div>
                          <strong>Next Step:</strong> {action.nextStep}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCreateTaskFromNextStep(action.nextStep!)}
                          className="paper-btn-secondary rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer self-start sm:self-auto shrink-0"
                        >
                          + Add to Tasks
                        </button>
                      </div>
                    )}

                    {action.reflections && action.reflections.length > 0 && (
                      <div className="pt-1 space-y-1 text-xs">
                        {action.reflections.map((ref) => (
                          <div key={ref.id} className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                            {ref.wentWell && (
                              <div>
                                <span className="text-[#2D5933] dark:text-[#8FD199] font-bold">
                                  Went well:{" "}
                                </span>
                                {ref.wentWell}
                              </div>
                            )}
                            {ref.learning && (
                              <div>
                                <span className="text-[#1F5563] dark:text-[#86C9D9] font-bold">
                                  Learned:{" "}
                                </span>
                                {ref.learning}
                              </div>
                            )}
                            {ref.nextChange && (
                              <div>
                                <span className="text-[#B83227] dark:text-[#F59B92] font-bold">
                                  Next time:{" "}
                                </span>
                                {ref.nextChange}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Standalone Reflections */}
              {goalDetail.reflections
                .filter((r) => !r.dailyActionId)
                .map((ref) => (
                  <div
                    key={ref.id}
                    className="p-4 space-y-1.5 rounded-3xl text-xs"
                    style={{
                      background:
                        "linear-gradient(145deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
                    }}
                  >
                    <div className="font-bold text-[#1A4237] dark:text-[#82C9B5] text-[11px]">
                      Reflection · {new Date(ref.createdAt).toLocaleDateString()}
                    </div>
                    {ref.wentWell && (
                      <div className="text-[#2D5933] dark:text-[#8FD199]">
                        <strong className="font-semibold">What went well:</strong> {ref.wentWell}
                      </div>
                    )}
                    {ref.difficulty && (
                      <div className="text-[#8F4D1A] dark:text-[#F2BA85]">
                        <strong className="font-semibold">Difficulties:</strong> {ref.difficulty}
                      </div>
                    )}
                    {ref.learning && (
                      <div className="text-[#1F5563] dark:text-[#86C9D9]">
                        <strong className="font-semibold">Learnings:</strong> {ref.learning}
                      </div>
                    )}
                    {ref.nextChange && (
                      <div className="text-[#B83227] dark:text-[#F59B92]">
                        <strong className="font-semibold">Next time:</strong> {ref.nextChange}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD MILESTONE */}
      {showAddMilestone && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAddMilestone(false);
            }}
          >
            <div
              className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl"
              style={{
                background:
                  "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 100%)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Add Milestone Stage</h3>
                <button
                  type="button"
                  onClick={() => setShowAddMilestone(false)}
                  className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateMilestone} className="space-y-3.5 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Milestone Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Choose target repository and contribute PR"
                    value={msTitle}
                    onChange={(e) => setMsTitle(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--surface-primary)]/90"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Description (Optional)
                  </label>
                  <textarea
                    placeholder="What outcome must happen in this stage?"
                    value={msDesc}
                    onChange={(e) => setMsDesc(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm h-20 bg-[var(--surface-primary)]/90 font-normal"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Target Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={msTargetDate}
                    onChange={(e) => setMsTargetDate(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMilestone(false)}
                    className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loadingMilestone}
                    className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {loadingMilestone ? "Creating..." : "Save Milestone"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: EDIT MILESTONE */}
      {editingMilestone && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setEditingMilestone(null);
            }}
          >
            <div
              className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl"
              style={{
                background:
                  "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 100%)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Edit Milestone</h3>
                <button
                  type="button"
                  onClick={() => setEditingMilestone(null)}
                  className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveMilestoneEdit} className="space-y-3.5 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Milestone Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editMsTitle}
                    onChange={(e) => setEditMsTitle(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--surface-primary)]/90"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Status
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(MILESTONE_STATUS_CONFIG) as MilestoneStatus[]).map((st) => {
                      const cfg = MILESTONE_STATUS_CONFIG[st];
                      const active = editMsStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setEditMsStatus(st)}
                          style={
                            active
                              ? { backgroundColor: cfg.color, color: "#FFFFFF", borderColor: cfg.color }
                              : undefined
                          }
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                            active
                              ? "shadow-xs"
                              : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                          }`}
                        >
                          {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Description (Optional)
                  </label>
                  <textarea
                    value={editMsDesc}
                    onChange={(e) => setEditMsDesc(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm h-20 bg-[var(--surface-primary)]/90 font-normal"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                    Target Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={editMsTargetDate}
                    onChange={(e) => setEditMsTargetDate(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const idToDelete = editingMilestone.id;
                      const titleToDelete = editingMilestone.title;
                      setEditingMilestone(null);
                      handleDeleteMilestone(idToDelete, titleToDelete);
                    }}
                    className="text-xs font-bold text-[#E46458] hover:text-[#B83227] px-3 py-1.5 rounded-full hover:bg-[#E46458]/10 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingMilestone(null)}
                      className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loadingEditMilestone}
                      className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                    >
                      {loadingEditMilestone ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: ADD TASK */}
      {showAddTask && (() => {
        const selectedMs = goalDetail.milestones.find((m) => m.id === targetMilestoneId);
        const closeAddTask = () => {
          setShowTaskMsDropdown(false);
          setShowAddTask(false);
        };
        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeAddTask();
              }}
            >
              <div
                className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl"
                style={{
                  background:
                    "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #4A7C51 10%) 100%)",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (showTaskMsDropdown) setShowTaskMsDropdown(false);
                }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Add Task</h3>
                  <button
                    type="button"
                    onClick={closeAddTask}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form
                  onSubmit={(e) => {
                    setShowTaskMsDropdown(false);
                    handleCreateTask(e);
                  }}
                  className="space-y-3.5 text-xs font-bold"
                >
                  <div>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Task Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Read contribution guide"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--surface-primary)]/90"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Priority
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["LOW", "MEDIUM", "HIGH"] as TaskPriority[]).map((p) => {
                        const pStyle = PRIORITY_STYLES[p];
                        const active = taskPriority === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setTaskPriority(p)}
                            style={
                              active
                                ? {
                                    backgroundColor: pStyle.color,
                                    color: "#FFFFFF",
                                    borderColor: pStyle.color,
                                  }
                                : undefined
                            }
                            className={`py-2 px-3 rounded-2xl text-xs font-bold transition-all cursor-pointer border ${
                              active
                                ? "shadow-xs"
                                : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                            }`}
                          >
                            {pStyle.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Milestone Selector (no dark OS select) */}
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Milestone (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowTaskMsDropdown((prev) => !prev)}
                      className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="truncate">
                        {selectedMs ? selectedMs.title : "Direct Goal Task (No Milestone)"}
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
                            setTargetMilestoneId(undefined);
                            setShowTaskMsDropdown(false);
                          }}
                          className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                            !targetMilestoneId
                              ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                              : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                          }`}
                        >
                          <span className="truncate">Direct Goal Task (No Milestone)</span>
                          {!targetMilestoneId && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                        {goalDetail.milestones.map((m) => {
                          const active = targetMilestoneId === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setTargetMilestoneId(m.id);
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                        Estimate (Mins)
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 30"
                        value={taskEstimate}
                        onChange={(e) =>
                          setTaskEstimate(e.target.value ? parseInt(e.target.value) : "")
                        }
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    <div>
                      <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                        Due Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={taskDueDate}
                        onChange={(e) => setTaskDueDate(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={closeAddTask}
                      className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loadingTask}
                      className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                    >
                      {loadingTask ? "Saving..." : "Save Task"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </Portal>
        );
      })()}

      {/* MODAL: LOG WORK (Streamlined & Effortless) */}
      {showLogAction && (() => {
        const selectedTask = goalDetail.tasks.find((t) => t.id === actTaskId);
        const closeLogWork = () => {
          setShowActTaskDropdown(false);
          setShowLogAction(false);
        };
        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeLogWork();
              }}
            >
              <div
                className="flex min-h-full items-center justify-center pt-12 pb-8"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeLogWork();
                }}
              >
                <div
                  className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl my-auto"
                  style={{
                    background:
                      "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 100%)",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (showActTaskDropdown) setShowActTaskDropdown(false);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Log Work</h3>
                    <button
                      type="button"
                      onClick={closeLogWork}
                      className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <form
                    onSubmit={(e) => {
                      setShowActTaskDropdown(false);
                      handleLogDailyAction(e);
                    }}
                    className="space-y-3.5 text-xs font-bold"
                  >
                    <div>
                      <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                        What did you work on? *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Read contribution guide and fixed first issue"
                        value={actSummary}
                        onChange={(e) => setActSummary(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--surface-primary)]/90"
                        autoFocus
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[var(--text-muted)] uppercase tracking-wider text-[11px]">
                          Time Spent (Mins)
                        </label>
                        <div className="flex items-center gap-1.5">
                          {[15, 30, 45, 60].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setActDuration(m)}
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                                actDuration === m
                                  ? "bg-[#2C6E7E] text-white shadow-xs"
                                  : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                              }`}
                            >
                              {m}m
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        placeholder="e.g. 30"
                        value={actDuration}
                        onChange={(e) =>
                          setActDuration(e.target.value ? parseInt(e.target.value) : "")
                        }
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    {/* Custom Related Task Selector */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                        Related Task (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowActTaskDropdown((prev) => !prev)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="truncate">
                          {selectedTask ? selectedTask.title : "None / General Work"}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                            showActTaskDropdown ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showActTaskDropdown && (
                        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl max-h-48 overflow-y-auto py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActTaskId("");
                              setShowActTaskDropdown(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                              actTaskId === ""
                                ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                            }`}
                          >
                            <span className="truncate">None / General Work</span>
                            {actTaskId === "" && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                          {goalDetail.tasks.map((t) => {
                            const active = actTaskId === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setActTaskId(t.id);
                                  setShowActTaskDropdown(false);
                                }}
                                className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                                  active
                                    ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                    : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                                }`}
                              >
                                <span className="truncate">{t.title}</span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Collapsible More Details */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setShowMoreActionFields(!showMoreActionFields)}
                        className="text-xs font-bold text-[#2C6E7E] dark:text-[#86C9D9] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>
                          {showMoreActionFields
                            ? "Hide notes & reflection"
                            : "Add notes & reflection (optional)"}
                        </span>
                      </button>

                      {showMoreActionFields && (
                        <div className="space-y-2.5 pt-2.5 pl-3 border-l-2 border-[#2C6E7E]/40 mt-2">
                          <div>
                            <label className="block text-[var(--text-muted)] mb-1 text-[10px]">
                              Accomplishment / Outcome
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Set up local repo and ran tests"
                              value={actOutcome}
                              onChange={(e) => setActOutcome(e.target.value)}
                              className="paper-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-primary)]/90 font-normal"
                            />
                          </div>

                          <div>
                            <label className="block text-[var(--text-muted)] mb-1 text-[10px]">
                              Blockers / Difficulties
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Dependency error in node_modules"
                              value={actBlocker}
                              onChange={(e) => setActBlocker(e.target.value)}
                              className="paper-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-primary)]/90 font-normal"
                            />
                          </div>

                          <div>
                            <label className="block text-[var(--text-muted)] mb-1 text-[10px]">
                              Next Step
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Open PR for issue #12"
                              value={actNextStep}
                              onChange={(e) => setActNextStep(e.target.value)}
                              className="paper-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-primary)]/90 font-normal"
                            />
                          </div>

                          <div>
                            <label className="block text-[var(--text-muted)] mb-1 text-[10px]">
                              What went well?
                            </label>
                            <input
                              type="text"
                              value={refWentWell}
                              onChange={(e) => setRefWentWell(e.target.value)}
                              className="paper-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-primary)]/90 font-normal"
                            />
                          </div>

                          <div>
                            <label className="block text-[var(--text-muted)] mb-1 text-[10px]">
                              Key Learning
                            </label>
                            <input
                              type="text"
                              value={refLearning}
                              onChange={(e) => setRefLearning(e.target.value)}
                              className="paper-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-primary)]/90 font-normal"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={closeLogWork}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loadingAction}
                        className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {loadingAction ? "Saving..." : "Save Work"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Portal>
        );
      })()}

      {/* MODAL: EDIT GOAL */}
      {showEditGoal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowEditGoal(false);
            }}
          >
            <div
              className="flex min-h-full items-center justify-center pt-12 pb-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowEditGoal(false);
              }}
            >
              <div
                className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl my-auto"
                style={{
                  background:
                    "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-[var(--text-heading)]">Edit Goal Details</h3>
                  <button
                    type="button"
                    onClick={() => setShowEditGoal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveGoalEdit} className="space-y-3.5 text-xs font-bold">
                  <div>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Goal Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Status
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(GOAL_STATUS_CONFIG) as GoalStatus[]).map((st) => {
                        const cfg = GOAL_STATUS_CONFIG[st];
                        const active = editStatus === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setEditStatus(st)}
                            style={
                              active
                                ? {
                                    backgroundColor: cfg.color,
                                    color: "#FFFFFF",
                                    borderColor: cfg.color,
                                  }
                                : undefined
                            }
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                              active
                                ? "shadow-xs"
                                : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                            }`}
                          >
                            {cfg.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                        Category
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Career, Learning"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                        Target Date
                      </label>
                      <input
                        type="date"
                        value={editTargetDate}
                        onChange={(e) => setEditTargetDate(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Description
                    </label>
                    <textarea
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm h-20 bg-[var(--surface-primary)]/90 font-normal"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--text-muted)] mb-1.5 uppercase tracking-wider text-[11px]">
                      Outcome / Success Criteria
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Submit proposal and get accepted"
                      value={editSuccess}
                      onChange={(e) => setEditSuccess(e.target.value)}
                      className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-normal"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={handleDeleteGoal}
                      className="text-xs font-bold text-[#E46458] hover:text-[#B83227] px-3 py-1.5 rounded-full hover:bg-[#E46458]/10 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Goal</span>
                    </button>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEditGoal(false)}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loadingEdit}
                        className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {loadingEdit ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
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

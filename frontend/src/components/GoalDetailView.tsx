"use client";

import React, { useState, useEffect } from "react";
import {
  Api,
  GoalDetail,
  GoalTask,
  Milestone,
  GoalStatus,
  MilestoneStatus,
  TaskStatus,
  TaskPriority,
  CoachAnalysis,
} from "../lib/api";
import {
  ArrowLeft,
  Pencil,
  Clock,
  Target,
  AlertTriangle,
  Sparkles,
  Lightbulb,
  Zap,
  Map,
  Check,
  Plus,
  Bot,
  Trash2,
  Calendar,
  X,
  ChevronDown,
  ChevronUp,
  Layers,
  History,
} from "lucide-react";
import { Portal } from "./Portal";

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

  // Coach Analysis State & Collapsible Toggle
  const [coachAnalysis, setCoachAnalysis] = useState<CoachAnalysis | null>(null);
  const [showCoachDetails, setShowCoachDetails] = useState(false);
  const [generatingBreakdown, setGeneratingBreakdown] = useState(false);

  // Modal / Form States
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showLogAction, setShowLogAction] = useState(false);
  const [showEditGoal, setShowEditGoal] = useState(false);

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

  // Load Intelligent Goal Coach Analysis
  useEffect(() => {
    let isMounted = true;
    Api.getCoachAnalysis(goalDetail.id)
      .then((data) => {
        if (isMounted) setCoachAnalysis(data);
      })
      .catch((err) => console.error("Coach analysis error:", err));

    return () => {
      isMounted = false;
    };
  }, [goalDetail.id, goalDetail.updatedAt]);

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

  return (
    <div className="space-y-3 sm:space-y-4 pb-8">
      {/* Top Header Navigation & Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={onBack}
          className="paper-btn-secondary px-3 py-1.5 text-xs font-bold flex items-center space-x-1.5 group cursor-pointer active:scale-95 shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1 text-[var(--crimson)]" />
          <span>Back to Goals</span>
          {goalDetail.category && (
            <span className="hidden sm:inline text-[var(--text-muted)] font-normal ml-1">
              / {goalDetail.category}
            </span>
          )}
        </button>

        <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
          <button
            onClick={() => setShowLogAction(true)}
            className="paper-btn-primary px-3 sm:px-4 py-1.5 text-xs font-bold shadow-xs flex items-center space-x-1.5 cursor-pointer active:scale-95"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Log Work</span>
          </button>

          <button
            onClick={() => setShowEditGoal(true)}
            className="paper-btn-secondary px-2.5 sm:px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
            title="Edit Goal"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">Edit</span>
          </button>

          <button
            onClick={handleDeleteGoal}
            className="paper-btn-danger px-2.5 sm:px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
            title="Delete Goal"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Streamlined Goal Hero & Metrics */}
      <div className="paper-card p-3.5 sm:p-4 space-y-3 border border-[var(--border-default)] rounded-xl">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="paper-badge px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-[var(--forest-green)]">
              {goalDetail.category || "General Goal"}
            </span>
            <span
              className={`px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded ${
                goalDetail.status === "COMPLETED"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : goalDetail.status === "PAUSED"
                  ? "bg-amber-500/15 text-amber-400"
                  : goalDetail.status === "STOPPED"
                  ? "bg-red-500/15 text-red-400"
                  : "bg-[var(--surface-secondary)] text-[var(--text-heading)] border border-[var(--border-subtle)]"
              }`}
            >
              {goalDetail.status}
            </span>
            {formattedTargetDate && (
              <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1 ml-1 font-medium">
                <Calendar className="h-3 w-3" />
                Target: {formattedTargetDate}
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-[var(--text-heading)] leading-snug">
            {goalDetail.title}
          </h1>

          {goalDetail.description && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {goalDetail.description}
            </p>
          )}

          {goalDetail.successDefinition && (
            <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] bg-[var(--surface-secondary)] px-2.5 py-1 rounded-md border border-[var(--border-subtle)] max-w-full truncate">
              <Target className="h-3.5 w-3.5 text-[var(--forest-green)] shrink-0" />
              <span className="font-bold text-[var(--forest-green)] shrink-0">Outcome:</span>
              <span className="truncate">{goalDetail.successDefinition}</span>
            </div>
          )}
        </div>

        {/* Integrated Progress & Metric Row */}
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2 min-w-0">
              <span className="font-bold text-[var(--text-heading)] shrink-0">Overall Progress</span>
              <span className="text-[11px] text-[var(--text-muted)] truncate">
                ({metrics.completedTasksCount} of {metrics.totalTasksCount} tasks)
              </span>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <div className="w-24 sm:w-36 h-2 bg-[var(--surface-secondary)] rounded-full overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-[var(--forest-green)] transition-all duration-500 rounded-full"
                  style={{ width: `${metrics.taskProgressPercentage ?? 0}%` }}
                />
              </div>
              <span className="text-xs font-bold text-[var(--forest-green)] min-w-[28px] text-right">
                {metrics.taskProgressPercentage !== null ? `${metrics.taskProgressPercentage}%` : "0%"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
            <div className="bg-[var(--surface-secondary)] p-2 rounded-lg border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Milestones</div>
              <div className="text-sm sm:text-base font-black text-[var(--text-heading)] mt-0.5">
                {metrics.completedMilestonesCount} / {metrics.totalMilestonesCount}
              </div>
            </div>
            <div className="bg-[var(--surface-secondary)] p-2 rounded-lg border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Tasks Done</div>
              <div className="text-sm sm:text-base font-black text-[var(--forest-green)] mt-0.5">
                {metrics.completedTasksCount} / {metrics.totalTasksCount}
              </div>
            </div>
            <div className="bg-[var(--surface-secondary)] p-2 rounded-lg border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Time Logged</div>
              <div className="text-sm sm:text-base font-black text-[var(--crimson)] mt-0.5">
                {metrics.totalDurationMinutes > 0
                  ? `${Math.floor(metrics.totalDurationMinutes / 60)}h ${metrics.totalDurationMinutes % 60}m`
                  : "0m"}
              </div>
            </div>
            <div className="bg-[var(--surface-secondary)] p-2 rounded-lg border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Active Days</div>
              <div className="text-sm sm:text-base font-black text-[var(--text-heading)] mt-0.5">
                {metrics.activeDaysCount} {metrics.activeDaysCount === 1 ? "day" : "days"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact AI Coach Insight (Non-intrusive & Collapsible) */}
      {coachAnalysis && (
        <div className="paper-card p-2.5 sm:p-3 bg-[var(--surface-secondary)] border border-[var(--forest-green)]/25 rounded-xl text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2 min-w-0">
              <Bot className="h-4 w-4 text-[var(--forest-green)] shrink-0" />
              <span className="font-bold text-[var(--text-heading)] text-xs truncate">Goal Coach</span>
              {coachAnalysis.isStalled && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
                  Stalled
                </span>
              )}
            </div>

            <div className="flex items-center space-x-1.5 shrink-0">
              <button
                onClick={handleGenerateBreakdown}
                disabled={generatingBreakdown}
                className="paper-btn-secondary px-2.5 py-1 text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
                title="Auto-Breakdown into Milestones"
              >
                <Sparkles className="h-3 w-3 text-amber-500" />
                <span className="hidden sm:inline">
                  {generatingBreakdown ? "Generating..." : "Auto-Breakdown Plan"}
                </span>
                <span className="sm:hidden">Auto-Plan</span>
              </button>

              <button
                onClick={() => setShowCoachDetails(!showCoachDetails)}
                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                title={showCoachDetails ? "Collapse coach note" : "Expand coach note"}
              >
                {showCoachDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed flex items-start gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
            <span>{coachAnalysis.advice}</span>
          </div>

          {showCoachDetails && (
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-[11px]">
              {coachAnalysis.stalledReason && (
                <div className="text-amber-400">
                  <span className="font-bold">Reason: </span>
                  {coachAnalysis.stalledReason}
                </div>
              )}
              {coachAnalysis.recurringBlockers.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-[var(--text-muted)]">Blockers:</span>
                  {coachAnalysis.recurringBlockers.map((b, i) => (
                    <span
                      key={i}
                      className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Simplified 2-Tab Navigation */}
      <div className="flex space-x-2 border-b border-[var(--border-default)] text-xs font-bold">
        <button
          onClick={() => setActiveTabSection("roadmap")}
          className={`pb-2.5 pt-1 px-3 sm:px-4 flex items-center space-x-2 border-b-2 cursor-pointer transition-all ${
            activeTabSection === "roadmap"
              ? "border-[var(--forest-green)] text-[var(--text-heading)] font-black"
              : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
          }`}
        >
          <Layers className="h-3.5 w-3.5 text-[var(--forest-green)]" />
          <span>Milestones & Tasks</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--surface-secondary)] text-[var(--text-muted)]">
            {metrics.completedTasksCount}/{metrics.totalTasksCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTabSection("activity")}
          className={`pb-2.5 pt-1 px-3 sm:px-4 flex items-center space-x-2 border-b-2 cursor-pointer transition-all ${
            activeTabSection === "activity"
              ? "border-[var(--forest-green)] text-[var(--text-heading)] font-black"
              : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
          }`}
        >
          <History className="h-3.5 w-3.5 text-[var(--crimson)]" />
          <span>Activity Log</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--surface-secondary)] text-[var(--text-muted)]">
            {goalDetail.dailyActions.length}
          </span>
        </button>
      </div>

      {/* TAB 1: MILESTONES & TASKS (Unified Roadmap) */}
      {activeTabSection === "roadmap" && (
        <div className="space-y-3 sm:space-y-4">
          {/* Action Row */}
          <div className="flex items-center justify-between gap-2 pb-1">
            <div>
              <h2 className="text-sm sm:text-base font-black text-[var(--text-heading)]">Roadmap</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Break outcomes into stages and check off tasks as you go.
              </p>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => {
                  setTargetMilestoneId(undefined);
                  setShowAddTask(true);
                }}
                className="paper-btn-primary px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Task</span>
              </button>

              <button
                onClick={() => setShowAddMilestone(true)}
                className="paper-btn-secondary px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Milestone</span>
              </button>
            </div>
          </div>

          {/* Today's Focus Task Card (Integrated at top of Roadmap) */}
          {todaysFocusTask && (
            <div className="paper-card bg-[var(--surface-primary)] p-3 sm:p-3.5 rounded-xl border border-[var(--forest-green)]/40 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-[var(--surface-secondary)] text-[var(--forest-green)] border border-[var(--border-default)]">
                    <Zap className="h-3 w-3" />
                    <span>NEXT FOCUS</span>
                  </span>
                  <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                    {todaysFocusTask.priority} PRIORITY
                  </span>
                  {todaysFocusTask.estimateMinutes && (
                    <span className="text-[10px] text-[var(--text-muted)]">
                      ~{todaysFocusTask.estimateMinutes}m
                    </span>
                  )}
                </div>
                <div className="text-sm font-black text-[var(--text-heading)] truncate">
                  {todaysFocusTask.title}
                </div>
                {todaysFocusTask.description && (
                  <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                    {todaysFocusTask.description}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => handleToggleTaskStatus(todaysFocusTask)}
                  className="paper-btn-primary px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Done</span>
                </button>
                <button
                  onClick={() => {
                    setActTaskId(todaysFocusTask.id);
                    setActSummary(`Worked on: ${todaysFocusTask.title}`);
                    setShowLogAction(true);
                  }}
                  className="paper-btn-secondary px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Log Work</span>
                </button>
              </div>
            </div>
          )}

          {/* Milestones List */}
          {goalDetail.milestones.length === 0 && directTasks.length === 0 ? (
            <div className="paper-card p-6 sm:p-8 text-center space-y-3 bg-[var(--surface-secondary)] border border-[var(--border-default)] rounded-xl">
              <div className="flex justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-primary)] text-[var(--forest-green)] shadow-xs">
                  <Map className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </div>
              <div className="font-bold text-[var(--text-heading)] text-sm">
                No roadmap items added yet
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Break this goal into milestones or add actionable tasks to track execution.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  onClick={() => setShowAddMilestone(true)}
                  className="paper-btn-secondary px-3 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add First Milestone</span>
                </button>
                <button
                  onClick={() => {
                    setTargetMilestoneId(undefined);
                    setShowAddTask(true);
                  }}
                  className="paper-btn-secondary px-3 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Quick Task</span>
                </button>
                <button
                  onClick={handleGenerateBreakdown}
                  disabled={generatingBreakdown}
                  className="paper-btn-primary px-3 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{generatingBreakdown ? "Generating..." : "Auto-Plan with AI"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Render Milestones */}
              {goalDetail.milestones.map((ms, idx) => {
                const msCompletedTasks = ms.tasks.filter((t) => t.status === "COMPLETED").length;
                return (
                  <div
                    key={ms.id}
                    className="paper-card p-3 sm:p-3.5 space-y-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:border-[var(--border-strong)] transition-all"
                  >
                    {/* Milestone Header */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-[var(--forest-green)] text-white font-black text-xs shrink-0 shadow-2xs">
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2 flex-wrap">
                            <h3 className="font-extrabold text-[var(--text-heading)] text-sm truncate">
                              {ms.title}
                            </h3>
                            <span
                              className={`px-1.5 py-0.2 text-[10px] font-bold rounded shrink-0 ${
                                ms.status === "COMPLETED"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-[var(--surface-secondary)] text-[var(--text-muted)]"
                              }`}
                            >
                              {ms.status}
                            </span>
                          </div>
                          {ms.description && (
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              {ms.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-1.5 shrink-0">
                        <span className="text-[11px] font-bold text-[var(--text-muted)] mr-1">
                          {msCompletedTasks}/{ms.tasks.length}
                        </span>
                        <button
                          onClick={() => {
                            setTargetMilestoneId(ms.id);
                            setShowAddTask(true);
                          }}
                          className="paper-btn-secondary px-2 py-1 text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
                          title="Add task to milestone"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Task</span>
                        </button>
                        <button
                          onClick={() => handleOpenEditMilestone(ms)}
                          className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                          title="Edit milestone"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteMilestone(ms.id, ms.title)}
                          disabled={deletingMilestoneId === ms.id}
                          className="p-1.5 rounded text-red-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                          title="Delete milestone"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {/* Milestone Tasks */}
                    {ms.tasks.length > 0 ? (
                      <div className="space-y-1.5 pt-0.5">
                        {ms.tasks.map((task) => (
                          <div
                            key={task.id}
                            className="p-2 sm:p-2.5 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] flex items-center justify-between gap-2.5 text-xs hover:border-[var(--forest-green)]/40 transition-all"
                          >
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={task.status === "COMPLETED"}
                                onChange={() => handleToggleTaskStatus(task)}
                                className="h-4 w-4 rounded accent-[var(--forest-green)] cursor-pointer shrink-0"
                              />
                              <span
                                className={`font-semibold truncate ${
                                  task.status === "COMPLETED"
                                    ? "line-through text-[var(--text-muted)]"
                                    : "text-[var(--text-heading)]"
                                }`}
                              >
                                {task.title}
                              </span>
                            </div>

                            <div className="flex items-center space-x-1.5 shrink-0">
                              <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-[var(--surface-primary)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                                {task.priority}
                              </span>
                              {task.estimateMinutes && (
                                <span className="text-[10px] text-[var(--text-muted)]">
                                  {task.estimateMinutes}m
                                </span>
                              )}
                              <button
                                onClick={() => handleDeleteTask(task.id)}
                                className="text-red-400 hover:text-red-500 cursor-pointer p-1 transition-colors"
                                title="Delete task"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--text-muted)] italic py-2 px-3 bg-[var(--surface-secondary)]/50 rounded-lg border border-dashed border-[var(--border-default)] flex items-center justify-between">
                        <span>No tasks in this milestone stage yet.</span>
                        <button
                          onClick={() => {
                            setTargetMilestoneId(ms.id);
                            setShowAddTask(true);
                          }}
                          className="text-[var(--forest-green)] font-bold hover:underline cursor-pointer text-xs"
                        >
                          + Add Task
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* General / Direct Tasks (Not attached to milestone) */}
              {directTasks.length > 0 && (
                <div className="paper-card p-3 sm:p-3.5 space-y-2 border border-[var(--border-default)] rounded-xl">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-extrabold text-[var(--text-heading)] text-xs sm:text-sm">
                        Direct Tasks
                      </h3>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold rounded bg-[var(--surface-secondary)] text-[var(--text-muted)]">
                        {directTasks.filter((t) => t.status === "COMPLETED").length}/{directTasks.length}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setTargetMilestoneId(undefined);
                        setShowAddTask(true);
                      }}
                      className="paper-btn-secondary px-2 py-1 text-[11px] font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Task</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {directTasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-2 sm:p-2.5 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] flex items-center justify-between gap-2.5 text-xs hover:border-[var(--forest-green)]/40 transition-all"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={task.status === "COMPLETED"}
                            onChange={() => handleToggleTaskStatus(task)}
                            className="h-4 w-4 rounded accent-[var(--forest-green)] cursor-pointer shrink-0"
                          />
                          <span
                            className={`font-semibold truncate ${
                              task.status === "COMPLETED"
                                ? "line-through text-[var(--text-muted)]"
                                : "text-[var(--text-heading)]"
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>

                        <div className="flex items-center space-x-1.5 shrink-0">
                          <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-[var(--surface-primary)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                            {task.priority}
                          </span>
                          {task.estimateMinutes && (
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {task.estimateMinutes}m
                            </span>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="text-red-400 hover:text-red-500 cursor-pointer p-1 transition-colors"
                            title="Delete task"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVITY LOG (Unified Actions & Reflection History) */}
      {activeTabSection === "activity" && (
        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2 pb-1">
            <div>
              <h2 className="text-sm sm:text-base font-black text-[var(--text-heading)]">Activity Log</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Recorded work sessions and reflections toward this goal.
              </p>
            </div>

            <button
              onClick={() => setShowLogAction(true)}
              className="paper-btn-primary px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95 shadow-xs shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Work</span>
            </button>
          </div>

          {goalDetail.dailyActions.length === 0 && goalDetail.reflections.length === 0 ? (
            <div className="paper-card bg-[var(--surface-secondary)] p-6 sm:p-8 text-center space-y-2 rounded-xl border border-[var(--border-default)]">
              <div className="font-bold text-[var(--text-heading)] text-sm">No activity logged yet</div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Log what you actually worked on today to build momentum and record accomplishments.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setShowLogAction(true)}
                  className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log First Action</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {goalDetail.dailyActions.map((action) => (
                <div
                  key={action.id}
                  className="paper-card bg-[var(--surface-primary)] p-3 sm:p-3.5 space-y-2 rounded-xl border border-[var(--border-default)] shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-bold text-[var(--forest-green)] flex items-center gap-1.5">
                        <span>
                          {new Date(action.occurredAt).toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        {action.durationMinutes && (
                          <span className="text-[var(--text-muted)] font-normal inline-flex items-center gap-1">
                            · <Clock className="h-3 w-3 inline" /> {action.durationMinutes} mins
                          </span>
                        )}
                        {action.task && (
                          <span className="paper-badge px-1.5 py-0.2 text-[10px] font-medium text-[var(--text-muted)] truncate max-w-[150px]">
                            {action.task.title}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-[var(--text-heading)]">{action.summary}</h4>
                    </div>

                    <button
                      onClick={() => Api.deleteDailyAction(goalDetail.id, action.id).then(onRefresh)}
                      className="text-red-400 hover:text-red-500 cursor-pointer p-1 shrink-0"
                      title="Delete action"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {action.outcome && (
                    <div className="p-2 rounded-md bg-[var(--surface-secondary)] text-xs text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      <strong className="text-[var(--forest-green)]">Accomplishment:</strong>{" "}
                      {action.outcome}
                    </div>
                  )}

                  {action.blocker && (
                    <div className="p-2 rounded-md bg-amber-500/10 text-xs text-amber-300 border border-amber-500/20">
                      <strong>Difficulty:</strong> {action.blocker}
                    </div>
                  )}

                  {action.nextStep && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-[var(--pale-sage)]/25 text-[var(--forest-green)] p-2 rounded-md border border-[var(--sage)]/30">
                      <div>
                        <strong>Next Step:</strong> {action.nextStep}
                      </div>
                      <button
                        onClick={() => handleCreateTaskFromNextStep(action.nextStep!)}
                        className="paper-btn-secondary px-2 py-0.5 text-[10px] font-bold cursor-pointer self-start sm:self-auto shrink-0"
                      >
                        + Add to Tasks
                      </button>
                    </div>
                  )}

                  {/* Attached reflections */}
                  {action.reflections && action.reflections.length > 0 && (
                    <div className="pt-1.5 space-y-1 border-t border-[var(--border-subtle)] text-xs">
                      {action.reflections.map((ref) => (
                        <div key={ref.id} className="space-y-0.5 text-[11px] text-[var(--text-muted)]">
                          {ref.wentWell && (
                            <div>
                              <span className="text-emerald-400 font-bold">Went well: </span>
                              {ref.wentWell}
                            </div>
                          )}
                          {ref.learning && (
                            <div>
                              <span className="text-sky-400 font-bold">Learned: </span>
                              {ref.learning}
                            </div>
                          )}
                          {ref.nextChange && (
                            <div>
                              <span className="text-rose-400 font-bold">Next time: </span>
                              {ref.nextChange}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Standalone Reflections (if any) */}
              {goalDetail.reflections.filter((r) => !r.dailyActionId).map((ref) => (
                <div
                  key={ref.id}
                  className="paper-card bg-[var(--surface-primary)] p-3 space-y-1.5 rounded-xl border border-[var(--border-default)] text-xs"
                >
                  <div className="font-bold text-[var(--forest-green)] text-[11px]">
                    Reflection · {new Date(ref.createdAt).toLocaleDateString()}
                  </div>
                  {ref.wentWell && (
                    <div className="text-emerald-400">
                      <strong className="font-semibold">What went well:</strong> {ref.wentWell}
                    </div>
                  )}
                  {ref.difficulty && (
                    <div className="text-amber-400">
                      <strong className="font-semibold">Difficulties:</strong> {ref.difficulty}
                    </div>
                  )}
                  {ref.learning && (
                    <div className="text-sky-400">
                      <strong className="font-semibold">Learnings:</strong> {ref.learning}
                    </div>
                  )}
                  {ref.nextChange && (
                    <div className="text-rose-400">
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="paper-card bg-[var(--surface-primary)] w-full max-w-md p-5 space-y-4 rounded-xl border border-[var(--border-default)] shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-base font-black text-[var(--text-heading)]">Add Milestone Stage</h3>
                <button
                  type="button"
                  onClick={() => setShowAddMilestone(false)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateMilestone} className="space-y-3 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Milestone Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Choose target repository and contribute PR"
                    value={msTitle}
                    onChange={(e) => setMsTitle(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs font-semibold"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Description (Optional)
                  </label>
                  <textarea
                    placeholder="What outcome must happen in this stage?"
                    value={msDesc}
                    onChange={(e) => setMsDesc(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs h-16"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Target Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={msTargetDate}
                    onChange={(e) => setMsTargetDate(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs"
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setShowAddMilestone(false)}
                    className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loadingMilestone}
                    className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="paper-card bg-[var(--surface-primary)] w-full max-w-md p-5 space-y-4 rounded-xl border border-[var(--border-default)] shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-base font-black text-[var(--text-heading)]">Edit Milestone</h3>
                <button
                  type="button"
                  onClick={() => setEditingMilestone(null)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveMilestoneEdit} className="space-y-3 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Milestone Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editMsTitle}
                    onChange={(e) => setEditMsTitle(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs font-semibold"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Status
                  </label>
                  <select
                    value={editMsStatus}
                    onChange={(e) => setEditMsStatus(e.target.value as MilestoneStatus)}
                    className="paper-input w-full p-2.5 text-xs font-semibold"
                  >
                    <option value="UPCOMING">Upcoming</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Description (Optional)
                  </label>
                  <textarea
                    value={editMsDesc}
                    onChange={(e) => setEditMsDesc(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs h-16"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Target Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={editMsTargetDate}
                    onChange={(e) => setEditMsTargetDate(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => {
                      const idToDelete = editingMilestone.id;
                      const titleToDelete = editingMilestone.title;
                      setEditingMilestone(null);
                      handleDeleteMilestone(idToDelete, titleToDelete);
                    }}
                    className="paper-btn-danger px-3 py-1.5 text-xs font-bold flex items-center space-x-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>

                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditingMilestone(null)}
                      className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loadingEditMilestone}
                      className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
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
      {showAddTask && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="paper-card bg-[var(--surface-primary)] w-full max-w-md p-5 space-y-4 rounded-xl border border-[var(--border-default)] shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-base font-black text-[var(--text-heading)]">Add Task</h3>
                <button
                  type="button"
                  onClick={() => setShowAddTask(false)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateTask} className="space-y-3 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Task Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Read contribution guide"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs font-semibold"
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                      Priority
                    </label>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                      className="paper-input w-full p-2 text-xs"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                      Estimate (Mins)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 30"
                      value={taskEstimate}
                      onChange={(e) =>
                        setTaskEstimate(e.target.value ? parseInt(e.target.value) : "")
                      }
                      className="paper-input w-full p-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Milestone (Optional)
                  </label>
                  <select
                    value={targetMilestoneId || ""}
                    onChange={(e) => setTargetMilestoneId(e.target.value || undefined)}
                    className="paper-input w-full p-2.5 text-xs"
                  >
                    <option value="">Direct Goal Task (No Milestone)</option>
                    {goalDetail.milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Due Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setShowAddTask(false)}
                    className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loadingTask}
                    className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    {loadingTask ? "Saving..." : "Save Task"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: LOG WORK (Streamlined & Effortless) */}
      {showLogAction && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="paper-card bg-[var(--surface-primary)] w-full max-w-md p-5 space-y-4 rounded-xl border border-[var(--border-default)] shadow-xl my-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-base font-black text-[var(--text-heading)]">Log Work</h3>
                <button
                  type="button"
                  onClick={() => setShowLogAction(false)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleLogDailyAction} className="space-y-3 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    What did you work on? *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Read contribution guide and fixed first issue"
                    value={actSummary}
                    onChange={(e) => setActSummary(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs font-semibold"
                    autoFocus
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
                      Time Spent (Mins)
                    </label>
                    <div className="flex items-center space-x-1">
                      {[15, 30, 45, 60].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setActDuration(m)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                            actDuration === m
                              ? "bg-[var(--forest-green)] text-white"
                              : "bg-[var(--surface-secondary)] text-[var(--text-muted)] hover:text-[var(--text-heading)]"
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
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Related Task (Optional)
                  </label>
                  <select
                    value={actTaskId}
                    onChange={(e) => setActTaskId(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  >
                    <option value="">None / General Work</option>
                    {goalDetail.tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Collapsible More Details */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowMoreActionFields(!showMoreActionFields)}
                    className="text-[11px] font-bold text-[var(--forest-green)] hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    <span>{showMoreActionFields ? "▲ Less details" : "▼ Add notes & reflection (optional)"}</span>
                  </button>

                  {showMoreActionFields && (
                    <div className="space-y-2.5 pt-2 pl-2 border-l-2 border-[var(--forest-green)]/40 mt-1">
                      <div>
                        <label className="block text-[var(--text-muted)] mb-0.5 text-[10px]">
                          Accomplishment / Outcome
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Set up local repo and ran tests"
                          value={actOutcome}
                          onChange={(e) => setActOutcome(e.target.value)}
                          className="paper-input w-full p-1.5 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[var(--text-muted)] mb-0.5 text-[10px]">
                          Blockers / Difficulties
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Dependency error in node_modules"
                          value={actBlocker}
                          onChange={(e) => setActBlocker(e.target.value)}
                          className="paper-input w-full p-1.5 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[var(--text-muted)] mb-0.5 text-[10px]">
                          Next Step
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Open PR for issue #12"
                          value={actNextStep}
                          onChange={(e) => setActNextStep(e.target.value)}
                          className="paper-input w-full p-1.5 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[var(--text-muted)] mb-0.5 text-[10px]">
                          What went well?
                        </label>
                        <input
                          type="text"
                          value={refWentWell}
                          onChange={(e) => setRefWentWell(e.target.value)}
                          className="paper-input w-full p-1.5 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[var(--text-muted)] mb-0.5 text-[10px]">
                          Key Learning
                        </label>
                        <input
                          type="text"
                          value={refLearning}
                          onChange={(e) => setRefLearning(e.target.value)}
                          className="paper-input w-full p-1.5 text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setShowLogAction(false)}
                    className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    {loadingAction ? "Saving..." : "Save Work"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: EDIT GOAL */}
      {showEditGoal && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="paper-card bg-[var(--surface-primary)] w-full max-w-md p-5 space-y-4 rounded-xl border border-[var(--border-default)] shadow-xl my-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-base font-black text-[var(--text-heading)]">Edit Goal Details</h3>
                <button
                  type="button"
                  onClick={() => setShowEditGoal(false)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveGoalEdit} className="space-y-3 text-xs font-bold">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Goal Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="paper-input w-full p-2.5 text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                      Category
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Career, Learning"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="paper-input w-full p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                      Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as GoalStatus)}
                      className="paper-input w-full p-2 text-xs"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="PAUSED">PAUSED</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="STOPPED">STOPPED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Description
                  </label>
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="paper-input w-full p-2 text-xs h-16"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Outcome / Success Criteria
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Submit proposal and get accepted"
                    value={editSuccess}
                    onChange={(e) => setEditSuccess(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-muted)] mb-1 uppercase tracking-wider text-[10px]">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={editTargetDate}
                    onChange={(e) => setEditTargetDate(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={handleDeleteGoal}
                    className="text-xs font-bold text-red-400 hover:underline cursor-pointer"
                  >
                    Delete Goal
                  </button>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowEditGoal(false)}
                      className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loadingEdit}
                      className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      {loadingEdit ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};

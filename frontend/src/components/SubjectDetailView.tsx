"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Clock,
  Pencil,
  Trash2,
  Play,
  BookOpen,
  Zap,
  Flame,
  CheckCircle2,
  CircleDot,
  Circle,
  Sparkles,
  Plus,
  FileText,
  Target,
  ExternalLink,
  X,
  Calendar,
  Layers,
  History,
  AlertTriangle,
  Loader2,
  ChevronDown,
  Check,
} from "lucide-react";
import { Subject, Chapter, Topic, StudySession, TopicStatus, Api } from "../lib/api";
import { Portal } from "./Portal";

interface SubjectDetailViewProps {
  subject: Subject;
  onBack: () => void;
  onRefresh: () => void;
}

const STATUS_CONFIG: Record<
  TopicStatus,
  {
    label: string;
    badgeClass: string;
    textColor: string;
    Icon: React.ComponentType<{ className?: string }>;
    dotColor: string;
  }
> = {
  NOT_STARTED: {
    label: "Not Started",
    badgeClass: "bg-[var(--surface-secondary)] text-[var(--text-secondary)]",
    textColor: "text-[var(--text-secondary)]",
    Icon: Circle,
    dotColor: "bg-gray-400",
  },
  LEARNING: {
    label: "Learning",
    badgeClass: "bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]",
    textColor: "text-[#1F5563] dark:text-[#86C9D9]",
    Icon: CircleDot,
    dotColor: "bg-[#2C6E7E]",
  },
  STUDIED: {
    label: "Studied",
    badgeClass: "bg-[#4A7C51]/16 text-[#2D5933] dark:text-[#8FD199]",
    textColor: "text-[#2D5933] dark:text-[#8FD199]",
    Icon: CheckCircle2,
    dotColor: "bg-[#4A7C51]",
  },
  NEEDS_REVISION: {
    label: "Needs Revision",
    badgeClass: "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]",
    textColor: "text-[#B83227] dark:text-[#F59B92]",
    Icon: Flame,
    dotColor: "bg-[#E46458]",
  },
  UNDERSTOOD: {
    label: "Mastered",
    badgeClass: "bg-[#225447]/15 text-[#1A4237] dark:text-[#82C9B5]",
    textColor: "text-[#1A4237] dark:text-[#82C9B5]",
    Icon: Sparkles,
    dotColor: "bg-[#225447]",
  },
};

const RATING_LEVELS = [
  { val: 1, sessionLabel: "Novice", masteryLabel: "Novice", color: "#E46458" },
  { val: 2, sessionLabel: "Familiar", masteryLabel: "Familiar", color: "#C87638" },
  { val: 3, sessionLabel: "Fair", masteryLabel: "Proficient", color: "#2C6E7E" },
  { val: 4, sessionLabel: "Good", masteryLabel: "Advanced", color: "#4A7C51" },
  { val: 5, sessionLabel: "Mastered", masteryLabel: "Mastered", color: "#225447" },
] as const;

const STATUS_ACTIVE_COLORS: Record<TopicStatus, string> = {
  NOT_STARTED: "#52605A",
  LEARNING: "#2C6E7E",
  STUDIED: "#4A7C51",
  NEEDS_REVISION: "#E46458",
  UNDERSTOOD: "#225447",
};

function RatingLevelPicker({
  label,
  value,
  onChange,
  variant,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  variant: "session" | "mastery";
}) {
  const activeItem = RATING_LEVELS.find((l) => l.val === value) ?? RATING_LEVELS[2];
  const activeLabel = variant === "session" ? activeItem.sessionLabel : activeItem.masteryLabel;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
          {label}
        </label>
        <span
          className="text-xs font-extrabold px-2.5 py-0.5 rounded-full"
          style={{
            backgroundColor: `color-mix(in srgb, ${activeItem.color} 15%, transparent)`,
            color: activeItem.color,
          }}
        >
          Level {value} of 5 · {activeLabel}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {RATING_LEVELS.map((item) => {
          const isSelected = value === item.val;
          const itemLabel = variant === "session" ? item.sessionLabel : item.masteryLabel;
          return (
            <button
              key={item.val}
              type="button"
              onClick={() => onChange(item.val)}
              style={
                isSelected
                  ? {
                      backgroundColor: item.color,
                      color: "#FFFFFF",
                      borderColor: item.color,
                    }
                  : undefined
              }
              className={`py-2.5 px-1.5 text-center rounded-2xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 border ${
                isSelected
                  ? "shadow-sm scale-[1.03]"
                  : "bg-[var(--surface-primary)]/75 text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)] border-[var(--border-subtle)]"
              }`}
            >
              <span className="font-extrabold text-sm leading-none">{item.val}</span>
              <span className="text-[10px] font-semibold leading-tight opacity-90 truncate max-w-full">
                {itemLabel}
              </span>
            </button>
          );
        })}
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
  if (!dateStr) return "Never";
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const SubjectDetailView: React.FC<SubjectDetailViewProps> = ({
  subject,
  onBack,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<"structure" | "sessions" | "revision">("structure");

  // Chapter & Topic management state
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newChapterDesc, setNewChapterDesc] = useState("");
  const [activeChapterForTopic, setActiveChapterForTopic] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState("");

  // Edit Subject state
  const [editingSubject, setEditingSubject] = useState(false);
  const [editSubjectName, setEditSubjectName] = useState(subject.name);
  const [editSubjectDesc, setEditSubjectDesc] = useState(subject.description || "");

  // Modal State: Log Study Session
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showTopicDropdown, setShowTopicDropdown] = useState(false);
  const [sessionSummary, setSessionSummary] = useState("");
  const [sessionDuration, setSessionDuration] = useState(30);
  const [sessionTopicId, setSessionTopicId] = useState<string>("");
  const [sessionConfidence, setSessionConfidence] = useState<number>(4);
  const [sessionOutcome, setSessionOutcome] = useState("");
  const [sessionNextStep, setSessionNextStep] = useState("");

  // Modal State: Edit Topic Details
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [topicStatus, setTopicStatus] = useState<TopicStatus>("NOT_STARTED");
  const [topicConfidence, setTopicConfidence] = useState<number>(3);
  const [topicNotes, setTopicNotes] = useState("");
  const [topicResources, setTopicResources] = useState("");
  const [topicNextStep, setTopicNextStep] = useState("");
  const [topicRevisionDate, setTopicRevisionDate] = useState("");

  // Expanded chapters state (collapsed by default per user requirement)
  const [expandedChapterIds, setExpandedChapterIds] = useState<Set<string>>(new Set());

  const toggleChapterCollapse = (chapterId: string) => {
    setExpandedChapterIds((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) {
        next.delete(chapterId);
      } else {
        next.add(chapterId);
      }
      return next;
    });
  };

  const handleOpenAddTopic = (chapterId: string) => {
    setTopicError(null);
    setActiveChapterForTopic(chapterId);
    setExpandedChapterIds((prev) => {
      const next = new Set(prev);
      next.add(chapterId);
      return next;
    });
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dedicated action loaders and inline error feedback
  const [isCreatingChapter, setIsCreatingChapter] = useState(false);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [creatingTopicChapterId, setCreatingTopicChapterId] = useState<string | null>(null);
  const [topicError, setTopicError] = useState<string | null>(null);
  const [isUpdatingSubject, setIsUpdatingSubject] = useState(false);
  const [isLoggingSession, setIsLoggingSession] = useState(false);
  const [isSavingTopic, setIsSavingTopic] = useState(false);

  const chapters = subject.chapters || [];
  const studySessions = subject.studySessions || [];
  const metrics = subject.metrics || {
    totalTimeStudiedMinutes: 0,
    activeDaysCount: 0,
    topicsTrackedCount: 0,
    topicsStudiedCount: 0,
    topicsNeedingRevisionCount: 0,
  };
  const continueLearning = subject.continueLearning;

  // Flatten all topics across chapters
  const allTopics: (Topic & { chapterTitle?: string })[] = [];
  chapters.forEach((c) => {
    (c.topics || []).forEach((t) => {
      allTopics.push({ ...t, chapterTitle: c.title });
    });
  });

  const topicsNeedingRevision = allTopics.filter(
    (t) => t.status === "NEEDS_REVISION" || (t.confidence !== null && t.confidence <= 2)
  );

  const completedTopicsCount = allTopics.filter(
    (t) => t.status === "STUDIED" || t.status === "UNDERSTOOD"
  ).length;

  const totalTopicsCount = allTopics.length;
  const overallMasteryPct =
    totalTopicsCount > 0 ? Math.round((completedTopicsCount / totalTopicsCount) * 100) : 0;

  // --- Handlers ---
  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newChapterTitle.trim();
    if (!trimmedTitle || isCreatingChapter) return;
    setIsCreatingChapter(true);
    setChapterError(null);
    setError(null);
    try {
      const res = await Api.createChapter(subject.id, {
        title: trimmedTitle,
        description: newChapterDesc.trim() || undefined,
      });
      if (res && res.id) {
        setExpandedChapterIds((prev) => new Set([...prev, res.id]));
      }
      setNewChapterTitle("");
      setNewChapterDesc("");
      setShowAddChapter(false);
      await Promise.resolve(onRefresh());
    } catch (err: any) {
      setChapterError(err.message || "Failed to create chapter");
      setError(err.message || "Failed to create chapter");
    } finally {
      setIsCreatingChapter(false);
    }
  };

  const handleCreateTopic = async (chapterId: string) => {
    const trimmedTitle = newTopicTitle.trim();
    if (!trimmedTitle || creatingTopicChapterId) return;
    setCreatingTopicChapterId(chapterId);
    setTopicError(null);
    setError(null);
    try {
      await Api.createTopic(chapterId, { title: trimmedTitle });
      setNewTopicTitle("");
      setActiveChapterForTopic(null);
      await Promise.resolve(onRefresh());
    } catch (err: any) {
      setTopicError(err.message || "Failed to create topic");
      setError(err.message || "Failed to create topic");
    } finally {
      setCreatingTopicChapterId(null);
    }
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSubjectName.trim() || isUpdatingSubject) return;
    setIsUpdatingSubject(true);
    setError(null);
    try {
      await Api.updateSubject(subject.id, {
        name: editSubjectName.trim(),
        description: editSubjectDesc.trim() || undefined,
      });
      setEditingSubject(false);
      await Promise.resolve(onRefresh());
    } catch (err: any) {
      setError(err.message || "Failed to update subject");
    } finally {
      setIsUpdatingSubject(false);
    }
  };

  const handleDeleteSubject = async () => {
    if (
      !confirm(
        `Are you sure you want to delete Subject "${subject.name}"? This will delete all chapters, topics, and study sessions.`
      )
    ) {
      return;
    }
    setLoading(true);
    try {
      await Api.deleteSubject(subject.id);
      onBack();
    } catch (err: any) {
      setError(err.message || "Failed to delete subject");
      setLoading(false);
    }
  };

  const handleDeleteChapter = async (chapter: Chapter) => {
    if (!confirm(`Delete chapter "${chapter.title}" and all its topics?`)) return;
    try {
      await Api.deleteChapter(chapter.id);
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to delete chapter");
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    try {
      await Api.deleteTopic(topicId);
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to delete topic");
    }
  };

  const handleLogStudySession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionSummary.trim() || isLoggingSession) return;
    setIsLoggingSession(true);
    setError(null);
    try {
      const selectedTopic = allTopics.find((t) => t.id === sessionTopicId);
      await Api.createStudySession(subject.id, {
        summary: sessionSummary.trim(),
        durationMinutes: Number(sessionDuration),
        confidence: sessionConfidence,
        outcome: sessionOutcome.trim() || undefined,
        nextStep: sessionNextStep.trim() || undefined,
        topicId: sessionTopicId || undefined,
        chapterId: selectedTopic ? selectedTopic.chapterId : undefined,
      });
      setShowSessionModal(false);
      setSessionSummary("");
      setSessionOutcome("");
      setSessionNextStep("");
      await Promise.resolve(onRefresh());
    } catch (err: any) {
      setError(err.message || "Failed to log study session");
    } finally {
      setIsLoggingSession(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm("Delete this recorded study session?")) return;
    try {
      await Api.deleteStudySession(subject.id, sessionId);
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to delete study session");
    }
  };

  const openEditTopicModal = (topic: Topic) => {
    setEditingTopic(topic);
    setTopicStatus(topic.status || "NOT_STARTED");
    setTopicConfidence(topic.confidence || 3);
    setTopicNotes(topic.notes || "");
    setTopicResources(topic.resources || "");
    setTopicNextStep(topic.nextStep || "");
    setTopicRevisionDate(topic.revisionDate ? topic.revisionDate.split("T")[0] : "");
  };

  const handleSaveTopicDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic || isSavingTopic) return;
    setIsSavingTopic(true);
    setError(null);
    try {
      await Api.updateTopic(editingTopic.id, {
        status: topicStatus,
        confidence: topicConfidence,
        notes: topicNotes.trim() || null,
        resources: topicResources.trim() || null,
        nextStep: topicNextStep.trim() || null,
        revisionDate: topicRevisionDate ? new Date(topicRevisionDate).toISOString() : null,
      });
      setEditingTopic(null);
      await Promise.resolve(onRefresh());
    } catch (err: any) {
      setError(err.message || "Failed to update topic details");
    } finally {
      setIsSavingTopic(false);
    }
  };

  const startQuickSessionForTopic = (topic: Topic) => {
    setSessionTopicId(topic.id);
    setSessionSummary(`Studied ${topic.title}`);
    setShowSessionModal(true);
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Top Header Navigation & Action Bar */}
      <div className="flex items-center justify-between gap-2">
        {/* Back Button with Tactile Hover */}
        <button
          onClick={onBack}
          className="paper-btn-secondary px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold flex items-center space-x-1.5 group shadow-2xs cursor-pointer active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          <span className="hidden sm:inline">Back to Subjects</span>
          <span className="sm:hidden">Back</span>
        </button>

        {/* Action Group */}
        <div className="flex items-center space-x-1.5 sm:space-x-2">
          <button
            onClick={() => setShowSessionModal(true)}
            className="paper-btn-primary px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-bold shadow-xs flex items-center space-x-1.5 cursor-pointer active:scale-95"
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Log Study Session</span>
            <span className="sm:hidden">Log Session</span>
          </button>

          <button
            onClick={() => setEditingSubject(!editingSubject)}
            className="paper-btn-secondary px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
            title="Edit Subject"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">{editingSubject ? "Cancel" : "Edit"}</span>
          </button>

          <button
            onClick={handleDeleteSubject}
            className="paper-btn-danger px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold flex items-center space-x-1 cursor-pointer active:scale-95"
            title="Delete Subject"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-400 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </span>
          <button onClick={() => setError(null)} className="font-bold hover:underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Subject Hero Header & Analytics (blended gradient, no hard box or rigid grid lines) */}
      <div
        style={{
          background:
            "linear-gradient(125deg, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 0%, color-mix(in srgb, var(--surface-primary) 65%, #2C6E7E 12%) 60%, transparent 100%)",
        }}
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:px-7 sm:py-6"
      >
        {!editingSubject && (
          <img
            src="/trees/trees-trio.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute right-4 bottom-0 h-32 w-auto object-contain opacity-85"
          />
        )}

        {editingSubject ? (
          <form onSubmit={handleUpdateSubject} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Subject Name *
              </label>
              <input
                type="text"
                value={editSubjectName}
                onChange={(e) => setEditSubjectName(e.target.value)}
                className="paper-input mt-1.5 w-full px-4 py-2.5 text-sm"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Description
              </label>
              <textarea
                value={editSubjectDesc}
                onChange={(e) => setEditSubjectDesc(e.target.value)}
                rows={2}
                className="paper-input mt-1.5 w-full px-4 py-2.5 text-sm"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSubject(false)}
                className="paper-btn-secondary px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdatingSubject}
                className="paper-btn-primary px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isUpdatingSubject ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="relative z-10 max-w-2xl space-y-3">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-heading)] leading-tight">
                  {subject.name}
                </h1>
                <span className="inline-flex items-center rounded-full bg-[#225447] px-3 py-0.5 text-xs font-bold text-white shadow-2xs">
                  {overallMasteryPct}% Mastered
                </span>
              </div>
              {subject.description && (
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                  {subject.description}
                </p>
              )}
            </div>

            {/* Colorful Glanceable Metric Pills */}
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-2 pt-0.5">
              <span className="inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-full bg-[#225447]/12 px-3 py-1.5 sm:py-1 text-xs font-bold text-[#1D4A3E]">
                <Clock className="h-3.5 w-3.5" />
                <span>{formatMinutes(metrics.totalTimeStudiedMinutes)} studied</span>
              </span>
              <span className="inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-full bg-[#2C6E7E]/14 px-3 py-1.5 sm:py-1 text-xs font-bold text-[#235D6B]">
                <Layers className="h-3.5 w-3.5" />
                <span>{metrics.topicsTrackedCount} topics</span>
              </span>
              <span className="inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-full bg-[#4A7C51]/14 px-3 py-1.5 sm:py-1 text-xs font-bold text-[#34613B]">
                <span>{metrics.activeDaysCount} active {metrics.activeDaysCount === 1 ? "day" : "days"}</span>
              </span>
              {metrics.topicsNeedingRevisionCount > 0 && (
                <span className="inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-full bg-[#E46458]/15 px-3 py-1.5 sm:py-1 text-xs font-bold text-[#C24136]">
                  <Flame className="h-3.5 w-3.5" />
                  <span>{metrics.topicsNeedingRevisionCount} to revise</span>
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Quick Resume Learning Banner - Only shown when there is an active recent topic */}
      {continueLearning?.lastTopicTitle && (
        <div
          style={{
            background:
              "linear-gradient(90deg, color-mix(in srgb, var(--surface-primary) 90%, #E46458 10%) 0%, color-mix(in srgb, var(--surface-primary) 86%, #C87638 14%) 100%)",
          }}
          className="paper-card px-4 py-3 flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center space-x-2.5 min-w-0">
            <span className="flex h-2.5 w-2.5 rounded-full bg-[#E46458] animate-pulse shrink-0" />
            <span className="text-xs text-[var(--text-secondary)] font-bold shrink-0 hidden sm:inline">
              Continue:
            </span>
            <span className="text-xs sm:text-sm font-bold text-[var(--text-heading)] truncate">
              {continueLearning.lastTopicTitle}
            </span>
            {continueLearning.nextStep && (
              <span className="text-xs text-[#C24136] font-semibold truncate hidden md:inline">
                · Next: {continueLearning.nextStep}
              </span>
            )}
          </div>

          <button
            onClick={() => {
              if (continueLearning?.lastTopicId) {
                setSessionTopicId(continueLearning.lastTopicId);
                setSessionSummary(`Studied ${continueLearning.lastTopicTitle}`);
              }
              setShowSessionModal(true);
            }}
            className="paper-btn-primary px-3.5 py-1.5 text-xs font-bold shadow-xs flex items-center space-x-1.5 shrink-0 cursor-pointer active:scale-95"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Resume</span>
          </button>
        </div>
      )}

      {/* Workspace Pill Tabs */}
      <div className="grid grid-cols-3 sm:inline-flex items-center rounded-2xl sm:rounded-full bg-[var(--surface-primary)]/70 p-1 gap-1 text-xs sm:text-sm font-bold w-full sm:w-auto">
        <button
          onClick={() => setActiveTab("structure")}
          className={`py-1.5 px-2.5 sm:px-3.5 rounded-xl sm:rounded-full transition-all flex items-center justify-center space-x-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
            activeTab === "structure"
              ? "bg-[#225447] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/60"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Topics</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "structure"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            {allTopics.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("sessions")}
          className={`py-1.5 px-2.5 sm:px-3.5 rounded-xl sm:rounded-full transition-all flex items-center justify-center space-x-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
            activeTab === "sessions"
              ? "bg-[#2C6E7E] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/60"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>Sessions</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "sessions"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            {studySessions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("revision")}
          className={`py-1.5 px-2.5 sm:px-3.5 rounded-xl sm:rounded-full transition-all flex items-center justify-center space-x-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
            activeTab === "revision"
              ? "bg-[#E46458] text-white shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/60"
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          <span>Revision</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "revision"
                ? "bg-white/20 text-white"
                : topicsNeedingRevision.length > 0
                ? "bg-[#E46458]/15 text-[#C24136]"
                : "bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            {topicsNeedingRevision.length}
          </span>
        </button>
      </div>

      {/* ==========================================
          TAB 1: STRUCTURE & TOPICS
          ========================================== */}
      {activeTab === "structure" && (
        <div className="space-y-3 sm:space-y-4">
          {/* Section Toolbar (Clean, no text clutter) */}
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="text-xs font-bold text-[var(--text-muted)]">
              {chapters.length} {chapters.length === 1 ? "Chapter" : "Chapters"}
            </span>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setShowAddChapter(true)}
                className="paper-btn-primary px-3 py-1 text-xs font-bold flex items-center space-x-1 shadow-xs shrink-0 cursor-pointer active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Chapter</span>
              </button>
            </div>
          </div>

          {/* Add Chapter Form Modal/Accordion */}
          {showAddChapter && (
            <form
              onSubmit={handleCreateChapter}
              className="paper-card bg-[var(--surface-secondary)] p-4 sm:p-6 space-y-3.5 border-2 border-[var(--forest-green)]/40 rounded-xl shadow-sm animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--forest-green)] flex items-center space-x-2">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Create New Chapter</span>
                </h3>
                {isCreatingChapter ? (
                  <span className="text-xs font-semibold text-[var(--forest-green)] flex items-center gap-1.5 animate-pulse">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving chapter...</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddChapter(false);
                      setChapterError(null);
                    }}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer flex items-center space-x-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Close</span>
                  </button>
                )}
              </div>

              {chapterError && (
                <div className="p-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-400 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                    <span>{chapterError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setChapterError(null)}
                    className="text-[10px] font-bold hover:underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <input
                type="text"
                placeholder="Chapter Title (e.g. Chapter 1: Transport Layer Protocols)"
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                disabled={isCreatingChapter}
                className="paper-input w-full px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
                autoFocus
                required
              />

              <input
                type="text"
                placeholder="Brief Overview / Description (Optional)"
                value={newChapterDesc}
                onChange={(e) => setNewChapterDesc(e.target.value)}
                disabled={isCreatingChapter}
                className="paper-input w-full px-4 py-2.5 text-sm disabled:opacity-60"
              />

              <div className="flex justify-end space-x-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddChapter(false);
                    setChapterError(null);
                  }}
                  disabled={isCreatingChapter}
                  className="paper-btn-secondary px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingChapter || !newChapterTitle.trim()}
                  className="paper-btn-primary px-5 py-2 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer active:scale-95"
                >
                  {isCreatingChapter ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving Chapter...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Save Chapter</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* In-place Chapter Creation Skeleton Feedback */}
          {isCreatingChapter && (
            <div className="paper-card p-3 sm:p-4 space-y-2 border-2 border-dashed border-[var(--forest-green)]/50 rounded-xl shadow-2xs animate-pulse bg-[var(--surface-primary)]">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-[var(--forest-green)] text-white font-black text-xs shrink-0 shadow-2xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-extrabold text-[var(--text-heading)] text-sm sm:text-base truncate">
                    {newChapterTitle || "New Chapter"}
                  </h3>
                  <p className="text-[11px] text-[var(--forest-green)] font-semibold flex items-center gap-1.5">
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                    <span>Creating chapter in syllabus...</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {chapters.length === 0 && !showAddChapter ? (
            <div className="paper-card bg-[var(--surface-secondary)] p-8 sm:p-10 text-center space-y-3 border border-[var(--border-default)] rounded-xl">
              <div className="flex justify-center">
                <div className="h-12 w-12 rounded-full bg-[var(--pale-sage)] flex items-center justify-center text-[var(--forest-green)]">
                  <BookOpen className="h-6 w-6" />
                </div>
              </div>
              <div className="font-bold text-[var(--text-heading)] text-base sm:text-lg">
                Start building your syllabus naturally.
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                Kaizu allows your syllabus to evolve as you learn. Create your first chapter to add
                topics, notes, and confidence levels.
              </p>
              <button
                onClick={() => setShowAddChapter(true)}
                className="paper-btn-primary px-6 py-2.5 text-xs font-bold mt-2 flex items-center space-x-1.5 mx-auto"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Chapter</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-3.5">
              {chapters.map((chapter, cIndex) => {
                const chapterTopics = chapter.topics || [];
                const isExpanded = expandedChapterIds.has(chapter.id);
                const masteredCount = chapterTopics.filter(
                  (t) => t.status === "STUDIED" || t.status === "UNDERSTOOD"
                ).length;
                const chapterColors = [
                  { tint: "#225447", badge: "bg-[#225447]", pill: "bg-[#225447]/12 text-[#1D4A3E]", tree: "/trees/trees-trio.png" },
                  { tint: "#2C6E7E", badge: "bg-[#2C6E7E]", pill: "bg-[#2C6E7E]/14 text-[#235D6B]", tree: "/trees/trees-moon-hill.png" },
                  { tint: "#E46458", badge: "bg-[#E46458]", pill: "bg-[#E46458]/14 text-[#C24136]", tree: "/trees/tree-oak.png" },
                  { tint: "#C87638", badge: "bg-[#C87638]", pill: "bg-[#C87638]/14 text-[#9C5722]", tree: "/trees/trees-forest-line.png" },
                  { tint: "#4A7C51", badge: "bg-[#4A7C51]", pill: "bg-[#4A7C51]/14 text-[#34613B]", tree: "/trees/trees-trio.png" },
                ];
                const chAccent = chapterColors[cIndex % chapterColors.length];

                return (
                  <div
                    key={chapter.id}
                    style={{
                      background: `linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, ${chAccent.tint} 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, ${chAccent.tint} 18%) 100%)`,
                    }}
                    className="paper-card relative overflow-hidden p-3.5 sm:p-4 space-y-2.5 transition-all"
                  >
                    {!isExpanded && (
                      <img
                        src={chAccent.tree}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none select-none hidden sm:block absolute right-24 bottom-0 h-16 w-auto object-contain opacity-30 [mask-image:radial-gradient(circle_at_bottom,black_40%,transparent_95%)]"
                      />
                    )}
                    {/* Chapter Header Card */}
                    <div
                      onClick={() => toggleChapterCollapse(chapter.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleChapterCollapse(chapter.id);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      className={`relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none rounded-lg group transition-colors focus:outline-none ${
                        isExpanded ? "pb-2.5 border-b border-[var(--border-subtle)]/55" : ""
                      }`}
                    >
                      <div className="flex items-start sm:items-center space-x-3 min-w-0 flex-1">
                        {/* Chapter Number Badge */}
                        <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${chAccent.badge} text-white font-black text-xs shrink-0 shadow-xs`}>
                          {String(cIndex + 1).padStart(2, "0")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-extrabold text-[var(--text-heading)] text-sm sm:text-base leading-snug">
                              {chapter.title}
                            </h3>
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${chAccent.pill}`}>
                              {chapterTopics.length} {chapterTopics.length === 1 ? "topic" : "topics"}
                            </span>
                            {chapterTopics.length > 0 && (
                              <span className="text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
                                · {masteredCount}/{chapterTopics.length} mastered
                              </span>
                            )}
                          </div>
                          {chapter.description && (
                            <p className="text-xs text-[var(--text-secondary)] truncate hidden sm:block mt-0.5">
                              {chapter.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Chapter Action Buttons */}
                      <div
                        className="flex items-center justify-end space-x-1.5 shrink-0 w-full sm:w-auto"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleOpenAddTopic(chapter.id)}
                          className="paper-btn-secondary px-3 py-1 text-xs font-bold space-x-1 cursor-pointer active:scale-95 bg-[var(--surface-primary)]/85 border-transparent"
                        >
                          <Plus className="h-3 w-3" />
                          <span className="hidden sm:inline">Add Topic</span>
                          <span className="sm:hidden">Topic</span>
                        </button>

                        <button
                          onClick={() => handleDeleteChapter(chapter)}
                          title="Delete Chapter"
                          className="btn-icon-subtle text-xs cursor-pointer active:scale-95"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Flat Topic Rows inside the Chapter (no nested card borders) */}
                    {isExpanded && (
                      <div className="relative z-10 space-y-1 pt-0.5">
                      {chapterTopics.length > 0 ? (
                        <div className="divide-y divide-[var(--border-subtle)]/45">
                          {chapterTopics.map((topic) => {
                            const statusInfo = STATUS_CONFIG[topic.status || "NOT_STARTED"];

                            return (
                              <div
                                key={topic.id}
                                onClick={() => openEditTopicModal(topic)}
                                className="px-2.5 py-2.5 rounded-xl hover:bg-[var(--surface-primary)]/70 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                              >
                                <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                                  <span className="font-bold text-xs sm:text-sm text-[var(--text-heading)] group-hover:text-[var(--forest-green)] transition-colors line-clamp-2 sm:truncate">
                                    {topic.title}
                                  </span>
                                  {topic.notes && (
                                    <span className="text-xs text-[var(--text-secondary)] truncate max-w-[220px] hidden md:inline opacity-80">
                                      · {topic.notes}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center space-x-2 shrink-0">
                                  <span
                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${statusInfo.badgeClass} shrink-0`}
                                  >
                                    {statusInfo.label}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startQuickSessionForTopic(topic);
                                    }}
                                    className="h-7 w-7 rounded-full hover:bg-[#225447] hover:text-white text-[var(--text-secondary)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    title="Start study session for this topic"
                                  >
                                    <Play className="h-3 w-3 fill-current ml-0.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-xs text-[var(--text-secondary)] italic py-2 px-3 rounded-xl bg-[var(--surface-primary)]/50">
                          No topics added to this chapter yet. Click &quot;+ Add Topic&quot; above to begin.
                        </div>
                      )}

                      {/* In-place Topic Creation Placeholder feedback */}
                      {creatingTopicChapterId === chapter.id && (
                        <div className="paper-card bg-[var(--surface-primary)] px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-lg border border-dashed border-[var(--forest-green)]/60 flex items-center justify-between gap-3 animate-pulse">
                          <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                            <span className="h-2 w-2 rounded-full bg-[var(--forest-green)] shrink-0 animate-ping" />
                            <span className="font-bold text-xs sm:text-sm text-[var(--text-heading)] truncate">
                              {newTopicTitle || "Adding topic..."}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--forest-green)]/15 text-[var(--forest-green)] shrink-0 flex items-center gap-1 font-semibold">
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            Adding to chapter...
                          </span>
                        </div>
                      )}

                      {/* Add Topic Inline Form (clean frosted pill bar, no harsh green outline) */}
                      {activeChapterForTopic === chapter.id && (
                        <div className="mt-2 p-3 rounded-2xl bg-[var(--surface-primary)]/75 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                          {topicError && (
                            <div className="p-2 rounded-lg bg-red-500/10 text-xs font-semibold text-red-600 flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 min-w-0">
                                <AlertTriangle className="h-3 w-3 shrink-0 text-red-500" />
                                <span className="truncate">{topicError}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setTopicError(null)}
                                className="text-[10px] font-bold hover:underline cursor-pointer shrink-0 ml-2"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                              type="text"
                              placeholder={`New topic in ${chapter.title}...`}
                              value={newTopicTitle}
                              onChange={(e) => setNewTopicTitle(e.target.value)}
                              disabled={creatingTopicChapterId === chapter.id}
                              className="w-full sm:flex-1 min-w-0 rounded-full bg-[var(--surface-primary)] border border-[var(--border-default)]/70 px-4 py-2 text-xs sm:text-sm text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--forest-green)] disabled:opacity-60"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleCreateTopic(chapter.id);
                                }
                              }}
                            />
                            <div className="flex items-center justify-end space-x-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!creatingTopicChapterId) {
                                    setActiveChapterForTopic(null);
                                    setNewTopicTitle("");
                                    setTopicError(null);
                                  }
                                }}
                                disabled={creatingTopicChapterId === chapter.id}
                                className="paper-btn-secondary px-3.5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCreateTopic(chapter.id)}
                                disabled={creatingTopicChapterId === chapter.id || !newTopicTitle.trim()}
                                className="paper-btn-primary px-4 py-2 text-xs font-bold shadow-xs flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95"
                              >
                                {creatingTopicChapterId === chapter.id ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>Adding...</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Add Topic</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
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

      {/* ==========================================
          TAB 2: STUDY SESSIONS LOG
          ========================================== */}
      {activeTab === "sessions" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-xl font-black text-[var(--text-heading)]">
                Study Sessions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tangible proof of learning time and focused sessions in {subject.name}.
              </p>
            </div>
            <button
              onClick={() => setShowSessionModal(true)}
              className="paper-btn-primary px-4 py-2 text-xs font-bold flex items-center space-x-1.5 shadow-xs shrink-0 cursor-pointer active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Session</span>
            </button>
          </div>

          {studySessions.length === 0 ? (
            <div className="paper-card p-10 text-center space-y-3">
              <img
                src="/trees/trees-trio.png"
                alt=""
                aria-hidden="true"
                className="mx-auto h-24 w-auto object-contain opacity-85"
              />
              <div className="font-bold text-[var(--text-heading)] text-lg">
                No study sessions recorded yet.
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                Track how much time you spend on each concept. Log your first session to build your
                habit streak!
              </p>
              <button
                onClick={() => setShowSessionModal(true)}
                className="paper-btn-primary px-5 py-2.5 text-xs font-bold mt-2 inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log First Session</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {studySessions.map((session, sIdx) => {
                const sessionThemes = [
                  { tint: "#2C6E7E", pill: "bg-[#2C6E7E] text-white", dot: "bg-[#2C6E7E]", tree: "/trees/trees-moon-hill.png" },
                  { tint: "#225447", pill: "bg-[#225447] text-white", dot: "bg-[#225447]", tree: "/trees/trees-trio.png" },
                  { tint: "#C87638", pill: "bg-[#C87638] text-white", dot: "bg-[#C87638]", tree: "/trees/trees-forest-line.png" },
                  { tint: "#E46458", pill: "bg-[#E46458] text-white", dot: "bg-[#E46458]", tree: "/trees/tree-oak.png" },
                  { tint: "#4A7C51", pill: "bg-[#4A7C51] text-white", dot: "bg-[#4A7C51]", tree: "/trees/trees-trio.png" },
                ];
                const sTheme = sessionThemes[sIdx % sessionThemes.length];

                return (
                  <div
                    key={session.id}
                    style={{
                      background: `linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, ${sTheme.tint} 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, ${sTheme.tint} 18%) 100%)`,
                    }}
                    className="paper-card relative overflow-hidden p-4 sm:p-5 space-y-2.5 transition-all hover:-translate-y-0.5"
                  >
                    <img
                      src={sTheme.tree}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute right-2 bottom-1 h-16 w-auto object-contain opacity-30 [mask-image:radial-gradient(circle_at_bottom_right,black_40%,transparent_92%)]"
                    />

                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center space-x-1 shadow-2xs ${sTheme.pill}`}>
                            <Clock className="h-3 w-3" />
                            <span>{formatMinutes(session.durationMinutes)}</span>
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-secondary)] inline-flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>{formatDate(session.occurredAt)}</span>
                          </span>
                          {session.topic && (
                            <span className="bg-[var(--surface-primary)]/85 text-[var(--text-heading)] px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                              {session.topic.title}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-heading)] mt-2">
                          {session.summary}
                        </h4>
                      </div>

                      <div className="flex items-center space-x-3 self-end sm:self-center">
                        {session.confidence && (
                          <div
                            className="flex items-center gap-1.5 rounded-full bg-[var(--surface-primary)]/75 px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]"
                            title={`Confidence: L${session.confidence}/5`}
                          >
                            <span className="text-[11px] font-bold text-[var(--text-heading)]">L{session.confidence}</span>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <span
                                  key={s}
                                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                                    s <= session.confidence!
                                      ? sTheme.dot
                                      : "bg-[var(--border-strong)]/35"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                        <button
                          onClick={() => handleDeleteSession(session.id)}
                          className="btn-icon-subtle text-xs"
                          title="Delete Session"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {(session.outcome || session.nextStep) && (
                      <div className="relative z-10 pt-2 border-t border-[var(--border-subtle)]/50 text-xs space-y-1 text-[var(--text-secondary)]">
                        {session.outcome && (
                          <div>
                            <strong className="text-[var(--text-heading)]">Outcome:</strong>{" "}
                            {session.outcome}
                          </div>
                        )}
                        {session.nextStep && (
                          <div>
                            <strong className="text-[var(--forest-green)]">Next Action:</strong>{" "}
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

      {/* ==========================================
          TAB 3: UNDERSTANDING & REVISION FOCUS
          ========================================== */}
      {activeTab === "revision" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base sm:text-xl font-black text-[var(--text-heading)]">
              Understanding & Revision Focus
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Topics flagged for review or rated with lower confidence. Revisit these to build true
              mastery.
            </p>
          </div>

          {topicsNeedingRevision.length === 0 ? (
            <div className="paper-card p-10 text-center space-y-3">
              <img
                src="/trees/trees-trio.png"
                alt=""
                aria-hidden="true"
                className="mx-auto h-24 w-auto object-contain opacity-85"
              />
              <div className="font-bold text-[var(--text-heading)] text-lg">
                No topics marked for revision right now!
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                When studying, flag tricky topics as &quot;Needs Revision&quot; to review them here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {topicsNeedingRevision.map((topic, rIdx) => {
                const revThemes = [
                  { tint: "#E46458", pill: "bg-[#E46458]/16 text-[#B83227]", tree: "/trees/tree-oak.png" },
                  { tint: "#C87638", pill: "bg-[#C87638]/16 text-[#9C5722]", tree: "/trees/trees-trio.png" },
                ];
                const rTheme = revThemes[rIdx % revThemes.length];

                return (
                  <div
                    key={topic.id}
                    style={{
                      background: `linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, ${rTheme.tint} 10%) 0%, color-mix(in srgb, var(--surface-primary) 82%, ${rTheme.tint} 18%) 100%)`,
                    }}
                    className="paper-card relative overflow-hidden p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all hover:-translate-y-0.5"
                  >
                    <img
                      src={rTheme.tree}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute right-24 bottom-0 h-16 w-auto object-contain opacity-30 [mask-image:radial-gradient(circle_at_bottom,black_40%,transparent_95%)]"
                    />
                    <div className="relative z-10 space-y-1.5">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center space-x-1 ${rTheme.pill}`}>
                          <Flame className="h-3 w-3" />
                          <span>Needs Revision</span>
                        </span>
                        {topic.chapterTitle && (
                          <span className="text-xs font-medium text-[var(--text-secondary)]">
                            in {topic.chapterTitle}
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-extrabold text-[var(--text-heading)]">
                        {topic.title}
                      </h4>
                      {topic.notes && (
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                          {topic.notes}
                        </p>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center space-x-2.5 shrink-0 self-end sm:self-center">
                      <button
                        onClick={() => startQuickSessionForTopic(topic)}
                        className="paper-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Study Now</span>
                      </button>
                      <button
                        onClick={() => openEditTopicModal(topic)}
                        className="paper-btn-secondary px-3.5 py-2 text-xs font-bold cursor-pointer bg-[var(--surface-primary)]/85 border-transparent"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          MODAL: LOG STUDY SESSION
          ========================================== */}
      {showSessionModal && (() => {
        const selectedTopic = allTopics.find((t) => t.id === sessionTopicId);
        const closeSessionModal = () => {
          setShowTopicDropdown(false);
          setShowSessionModal(false);
        };
        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-3 sm:p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeSessionModal();
              }}
            >
              <div
                className="flex min-h-full items-center justify-center pt-12 sm:pt-16 pb-8"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeSessionModal();
                }}
              >
                <div
                  className="paper-modal w-full max-w-xl p-6 sm:p-7 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-150"
                  style={{
                    background:
                      "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 100%)",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (showTopicDropdown) setShowTopicDropdown(false);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-heading)]">
                        Log a Study Session
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Record focused time and accomplishments for {subject.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeSessionModal}
                      className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition-colors cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      setShowTopicDropdown(false);
                      handleLogStudySession(e);
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        What did you study? *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. TCP 3-way handshake and SYN flood attacks"
                        value={sessionSummary}
                        onChange={(e) => setSessionSummary(e.target.value)}
                        required
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                        autoFocus
                      />
                    </div>

                    {/* Custom Topic Selector (avoids dark OS native select menu) */}
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Link to Topic (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowTopicDropdown((prev) => !prev)}
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="truncate">
                          {selectedTopic
                            ? `${selectedTopic.chapterTitle ? `${selectedTopic.chapterTitle} › ` : ""}${selectedTopic.title}`
                            : "General Subject Study (No specific topic)"}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                            showTopicDropdown ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showTopicDropdown && (
                        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl max-h-56 overflow-y-auto py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSessionTopicId("");
                              setShowTopicDropdown(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              sessionTopicId === ""
                                ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                            }`}
                          >
                            <span className="truncate">General Subject Study (No specific topic)</span>
                            {sessionTopicId === "" && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                          {allTopics.map((t) => {
                            const active = sessionTopicId === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setSessionTopicId(t.id);
                                  setShowTopicDropdown(false);
                                }}
                                className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  active
                                    ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                    : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                                }`}
                              >
                                <span className="truncate">
                                  {t.chapterTitle && (
                                    <span className="text-[var(--text-muted)] font-medium">
                                      {t.chapterTitle} ›{" "}
                                    </span>
                                  )}
                                  {t.title}
                                </span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Time spent preset buttons */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                          Time Spent
                        </label>
                        <span className="text-xs font-extrabold text-[#2C6E7E] dark:text-[#86C9D9]">
                          {formatMinutes(sessionDuration)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {[15, 30, 45, 60, 90, 120].map((mins) => {
                          const active = sessionDuration === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => setSessionDuration(mins)}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer border ${
                                active
                                  ? "bg-[#2C6E7E] border-[#2C6E7E] text-white shadow-xs scale-105"
                                  : "bg-[var(--surface-primary)]/75 text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)] border-[var(--border-subtle)]"
                              }`}
                            >
                              {formatMinutes(mins)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Understanding Rating */}
                    <RatingLevelPicker
                      label="Understanding Level"
                      value={sessionConfidence}
                      onChange={setSessionConfidence}
                      variant="session"
                    />

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        What did you actually accomplish? (Optional)
                      </label>
                      <textarea
                        placeholder="e.g. Read RFC 793, drew connection diagrams, implemented socket listener."
                        value={sessionOutcome}
                        onChange={(e) => setSessionOutcome(e.target.value)}
                        rows={2}
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Next Intended Step (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Practice 3 congestion control problems tomorrow"
                        value={sessionNextStep}
                        onChange={(e) => setSessionNextStep(e.target.value)}
                        className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    <div className="flex justify-end items-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={closeSessionModal}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isLoggingSession}
                        className="paper-btn-primary rounded-full px-6 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isLoggingSession ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Saving Session...</span>
                          </>
                        ) : (
                          <span>Save Study Session</span>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Portal>
        );
      })()}

      {/* ==========================================
          MODAL: EDIT TOPIC DETAILS & MASTERY
          ========================================== */}
      {editingTopic && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-3 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setEditingTopic(null);
            }}
          >
            <div
              className="flex min-h-full items-center justify-center pt-12 sm:pt-16 pb-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setEditingTopic(null);
              }}
            >
              <div
                className="paper-modal w-full max-w-lg p-6 sm:p-7 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-150"
                style={{
                  background:
                    "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #4A7C51 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 100%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-heading)]">
                      {editingTopic.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Topic Mastery, Notes & Learning Resources
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingTopic(null)}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveTopicDetails} className="space-y-4">
                  {/* Direct Botanical Status Pills (avoids dark OS native select menu) */}
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                      Learning Status
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(STATUS_CONFIG) as TopicStatus[]).map((statusKey) => {
                        const cfg = STATUS_CONFIG[statusKey];
                        const StatusIcon = cfg.Icon;
                        const isSelected = topicStatus === statusKey;
                        const activeColor = STATUS_ACTIVE_COLORS[statusKey];
                        return (
                          <button
                            key={statusKey}
                            type="button"
                            onClick={() => setTopicStatus(statusKey)}
                            style={
                              isSelected
                                ? {
                                    backgroundColor: activeColor,
                                    color: "#FFFFFF",
                                    borderColor: activeColor,
                                  }
                                : undefined
                            }
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                              isSelected
                                ? "shadow-xs scale-[1.03]"
                                : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)] border-[var(--border-subtle)]"
                            }`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            <span>{cfg.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mastery Level */}
                  <RatingLevelPicker
                    label="Mastery Level"
                    value={topicConfidence}
                    onChange={setTopicConfidence}
                    variant="mastery"
                  />

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Personal Notes
                    </label>
                    <textarea
                      placeholder="Explain concepts in your own words..."
                      value={topicNotes}
                      onChange={(e) => setTopicNotes(e.target.value)}
                      rows={3}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Resources & Links
                    </label>
                    <input
                      type="text"
                      placeholder="Documentation links, books, videos..."
                      value={topicResources}
                      onChange={(e) => setTopicResources(e.target.value)}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Next Intended Action
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Revisit SYN cookies section"
                      value={topicNextStep}
                      onChange={(e) => setTopicNextStep(e.target.value)}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Planned Revision Date
                    </label>
                    <input
                      type="date"
                      value={topicRevisionDate}
                      onChange={(e) => setTopicRevisionDate(e.target.value)}
                      className="paper-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const id = editingTopic.id;
                        setEditingTopic(null);
                        handleDeleteTopic(id);
                      }}
                      className="text-xs font-bold text-[#E46458] hover:text-[#B83227] px-3 py-1.5 rounded-full hover:bg-[#E46458]/10 flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Topic</span>
                    </button>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingTopic(null)}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingTopic}
                        className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSavingTopic ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Save Changes</span>
                        )}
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

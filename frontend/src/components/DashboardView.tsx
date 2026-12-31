"use client";

import React, { useState, useEffect } from "react";
import { Subject, Goal, Api, User } from "../lib/api";
import { ActivityHeatmap } from "./ActivityHeatmap";
import {
  getActivityMap,
  computeStreakStats,
  getTodayReflection,
  saveDailyReflection,
  DailyReflection,
} from "../lib/activityStorage";
import {
  Zap,
  Plus,
  ArrowRight,
  CheckCircle2,
  PenLine,
  Check,
} from "lucide-react";
import {
  CardBooksSvg,
  CardPeakGoalSvg,
  CozyLeafSvg,
  CozyCalmSvg,
} from "./QuietIcons";

interface DashboardViewProps {
  user?: User | null;
  subjects: Subject[];
  goals: Goal[];
  onSelectTab: (tab: string) => void;
  onSelectSubject: (subject: Subject) => void;
  onSelectGoal: (goal: Goal) => void;
  onOpenCreateSubject: () => void;
  onOpenCreateGoal: () => void;
  loadingSubjectId?: string | null;
  loadingGoalId?: string | null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  subjects,
  goals,
  onSelectTab,
  onSelectSubject,
  onSelectGoal,
  onOpenCreateSubject,
  onOpenCreateGoal,
  loadingSubjectId,
  loadingGoalId,
}) => {
  const activeGoals = goals.filter((g) => g.status === "ACTIVE");
  const completedGoals = goals.filter((g) => g.status === "COMPLETED");
  const recentSubject = subjects.length > 0 ? subjects[0] : null;

  const totalCompletedTasks = goals.reduce((acc, g) => acc + (g.completedTasksCount || 0), 0);
  const totalTasks = goals.reduce((acc, g) => acc + (g.totalTasksCount || 0), 0);
  const taskProgressPct = totalTasks > 0 ? Math.round((totalCompletedTasks / totalTasks) * 100) : 0;

  const now = new Date();
  const currentYear = now.getFullYear();
  const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59, 999);
  const diffTime = endOfYear.getTime() - now.getTime();
  const daysRemainingInYear = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const [activityStats, setActivityStats] = useState({
    totalActiveDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalActivities: 0,
  });

  const [reflection, setReflection] = useState<DailyReflection | null>(null);
  const [isWritingReflection, setIsWritingReflection] = useState(false);
  const [isEditingReflection, setIsEditingReflection] = useState(false);
  const [wentWell, setWentWell] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [changeTomorrow, setChangeTomorrow] = useState("");
  const [reflectionSavedNotice, setReflectionSavedNotice] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const map = getActivityMap(user.id);
    setActivityStats(computeStreakStats(map));

    const today = getTodayReflection(user.id);
    if (today) {
      setReflection(today);
      setWentWell(today.wentWell);
      setDifficulty(today.difficulty);
      setChangeTomorrow(today.changeTomorrow);
    } else {
      setReflection(null);
      setWentWell("");
      setDifficulty("");
      setChangeTomorrow("");
    }
  }, [user?.id]);

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wentWell.trim() && !difficulty.trim() && !changeTomorrow.trim()) return;

    const saved = saveDailyReflection(
      {
        wentWell,
        difficulty,
        changeTomorrow,
      },
      user?.id
    );
    setReflection(saved);
    setIsWritingReflection(false);
    setIsEditingReflection(false);
    setReflectionSavedNotice(true);
    setTimeout(() => setReflectionSavedNotice(false), 3000);

    const map = getActivityMap(user?.id);
    setActivityStats(computeStreakStats(map));

    if (activeGoals.length > 0) {
      try {
        await Api.createDailyAction(activeGoals[0].id, {
          summary: "Daily Reflection",
          reflection: {
            wentWell: wentWell.trim() || undefined,
            difficulty: difficulty.trim() || undefined,
            nextChange: changeTomorrow.trim() || undefined,
          },
        });
      } catch {}
    }
  };

  return (
    <div className="space-y-4 pb-16 sm:pb-8">
      {/* 1. Seamless Blended Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[var(--surface-primary)]/85 via-[var(--surface-primary)]/50 to-transparent p-4 sm:px-7 sm:py-6 flex items-center justify-between gap-4 sm:gap-6">
        <div className="relative z-10 w-full max-w-2xl space-y-3">
          <h1 className="text-[1.85rem] sm:text-4xl lg:text-[2.75rem] leading-[1.08] font-black tracking-tight text-[var(--text-heading)]">
            Become better than yesterday.
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-snug">
            Every day is another opportunity to learn, build and improve.
          </p>

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center flex-wrap gap-2.5">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {recentSubject ? (
                <button
                  onClick={() => !loadingSubjectId && onSelectSubject(recentSubject)}
                  className="paper-btn-primary flex-1 sm:flex-initial justify-center px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-w-0"
                >
                  <span className="truncate">
                    {loadingSubjectId === recentSubject.id
                      ? "Opening..."
                      : `Resume ${recentSubject.name}`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              ) : (
                <button
                  onClick={onOpenCreateSubject}
                  className="paper-btn-primary flex-1 sm:flex-initial justify-center px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>New Subject</span>
                </button>
              )}

              <button
                onClick={() => onSelectTab("daily-tasks")}
                className="paper-btn-secondary flex-1 sm:flex-initial justify-center px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-bold cursor-pointer bg-[var(--surface-primary)]/85 border-transparent whitespace-nowrap"
              >
                Today&apos;s Tasks
              </button>
            </div>

            <div className="inline-flex items-baseline justify-between sm:justify-start gap-2.5 rounded-2xl sm:rounded-full bg-[var(--surface-primary)]/85 px-4 py-2 sm:py-1.5 shadow-2xs w-full sm:w-auto">
              <div className="inline-flex items-baseline gap-2">
                <span className="text-2xl sm:text-[1.75rem] font-black tracking-tight text-[var(--crimson)] leading-none">
                  {daysRemainingInYear}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-[var(--text-heading)]">
                  {daysRemainingInYear === 1 ? "day left" : "days left"}
                </span>
              </div>
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {currentYear}
              </span>
            </div>
          </div>
        </div>

        <img
          src="/trees/trees-trio.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block h-32 md:h-36 w-auto object-contain shrink-0"
        />
      </div>

      {/* 2. Soft Blended Metrics + Reflection Strip */}
      <div className="space-y-2.5 sm:space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onSelectTab("subjects")}
            className="paper-card relative overflow-hidden p-3 sm:p-4 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
          >
          <img
            src="/trees/trees-trio.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute -right-2 -bottom-1 h-16 w-auto object-contain opacity-30 [mask-image:radial-gradient(circle_at_bottom_right,black_35%,transparent_90%)]"
          />
            <div className="relative z-10 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
              <span>Subjects</span>
              <CardBooksSvg className="h-4 w-4 text-[var(--forest-green)]" />
            </div>
            <div className="relative z-10 text-2xl font-black text-[var(--text-heading)] mt-1">
              {subjects.length}
            </div>
            <div className="relative z-10 text-xs text-[var(--text-muted)] mt-0.5">
              {subjects.reduce((acc, s) => acc + (s.chapterCount || 0), 0)} tracked chapters
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("goals")}
            className="paper-card relative overflow-hidden p-3 sm:p-4 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <img
              src="/trees/tree-oak.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute -right-2 -bottom-1 h-16 w-auto object-contain opacity-25 [mask-image:radial-gradient(circle_at_bottom_right,black_35%,transparent_90%)]"
            />
            <div className="relative z-10 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
              <span>Goals</span>
              <CardPeakGoalSvg className="h-4 w-4 text-[var(--forest-green)]" />
            </div>
            <div className="relative z-10 text-2xl font-black text-[var(--text-heading)] mt-1">
              {activeGoals.length}
            </div>
            <div className="relative z-10 text-xs text-[var(--forest-green)] font-semibold mt-0.5">
              {completedGoals.length > 0 ? `${completedGoals.length} achieved` : "In progress"}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("activity")}
            className="paper-card relative overflow-hidden p-3 sm:p-4 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <img
              src="/trees/trees-moon-hill.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute -right-2 -bottom-1 h-16 w-auto object-contain opacity-25 [mask-image:radial-gradient(circle_at_bottom_right,black_35%,transparent_90%)]"
            />
            <div className="relative z-10 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
              <span>Streak</span>
              <Zap className="h-4 w-4 text-amber-500" />
            </div>
            <div className="relative z-10 text-2xl font-black text-[var(--forest-green)] mt-1">
              {activityStats.currentStreak > 0
                ? `${activityStats.currentStreak}d`
                : `${activityStats.totalActiveDays}d`}
            </div>
            <div className="relative z-10 text-xs text-[var(--text-muted)] mt-0.5">
              {activityStats.currentStreak > 0 ? "Daily streak" : "Active days"}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("daily-tasks")}
            className="paper-card relative overflow-hidden p-3 sm:p-4 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <img
              src="/trees/trees-forest-line.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute -right-2 -bottom-1 h-14 w-auto object-contain opacity-25 [mask-image:radial-gradient(circle_at_bottom_right,black_35%,transparent_90%)]"
            />
            <div className="relative z-10 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
              <span>Goal Tasks</span>
              <CheckCircle2 className="h-4 w-4 text-[var(--forest-green)]" />
            </div>
            <div className="relative z-10 text-2xl font-black text-[var(--text-heading)] mt-1">
              {totalTasks > 0 ? `${totalCompletedTasks} / ${totalTasks}` : `${totalCompletedTasks}`}
            </div>
            <div className="relative z-10 text-xs text-[var(--text-muted)] mt-0.5">
              {totalCompletedTasks > 0 ? `${taskProgressPct}% completed` : "View daily tasks"}
            </div>
          </button>
        </div>

        {/* Daily Reflection Soft Bar */}
        <div className="paper-card px-4 py-3">
          {reflection && !isEditingReflection ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CozyLeafSvg className="h-4 w-4 text-[var(--forest-green)]" />
                  <span className="text-xs font-bold text-[var(--text-heading)]">
                    Daily Reflection
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    · {new Date(reflection.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <button
                  onClick={() => setIsEditingReflection(true)}
                  className="text-xs font-bold text-[var(--forest-green)] hover:underline cursor-pointer"
                >
                  Edit
                </button>
              </div>

              {reflectionSavedNotice && (
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[var(--forest-green)] text-xs font-semibold flex items-center space-x-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>Today&apos;s reflection saved!</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3 text-xs pt-1">
                <div>
                  <span className="font-bold text-[var(--forest-green)] text-[11px] block">
                    Went well
                  </span>
                  <p className="text-[var(--text-secondary)] mt-0.5">{reflection.wentWell || "—"}</p>
                </div>
                <div>
                  <span className="font-bold text-amber-700 text-[11px] block">
                    In the way
                  </span>
                  <p className="text-[var(--text-secondary)] mt-0.5">{reflection.difficulty || "—"}</p>
                </div>
                <div>
                  <span className="font-bold text-[var(--crimson)] text-[11px] block">
                    Next change
                  </span>
                  <p className="text-[var(--text-secondary)] mt-0.5">{reflection.changeTomorrow || "—"}</p>
                </div>
              </div>
            </div>
          ) : isWritingReflection || isEditingReflection ? (
            <form onSubmit={handleSaveReflection} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CozyLeafSvg className="h-4 w-4 text-[var(--forest-green)]" />
                  <span className="text-xs font-bold text-[var(--text-heading)]">
                    Daily Reflection
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsWritingReflection(false);
                    setIsEditingReflection(false);
                  }}
                  className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--forest-green)] mb-1">
                    What went well today?
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Focused study session"
                    value={wentWell}
                    onChange={(e) => setWentWell(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">
                    What got in the way?
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Started late"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--crimson)] mb-1">
                    What to improve tomorrow?
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Start 30m at 9 AM"
                    value={changeTomorrow}
                    onChange={(e) => setChangeTomorrow(e.target.value)}
                    className="paper-input w-full p-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!wentWell.trim() && !difficulty.trim() && !changeTomorrow.trim()}
                  className="paper-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <PenLine className="h-3 w-3" />
                  <span>{reflection ? "Update Reflection" : "Save Reflection"}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--pale-sage)]/70 text-[var(--forest-green)] shrink-0">
                  <CozyCalmSvg className="h-4 w-4" />
                </span>
                <div className="text-xs text-[var(--text-secondary)] leading-relaxed sm:truncate">
                  <strong className="font-bold text-[var(--text-heading)] mr-1.5">
                    Daily Reflection:
                  </strong>
                  Take 1 minute to note what went well today.
                </div>
              </div>

              <button
                onClick={() => setIsWritingReflection(true)}
                className="paper-btn-secondary px-3.5 py-1.5 text-xs font-bold text-[var(--forest-green)] self-end sm:self-auto shrink-0 cursor-pointer inline-flex items-center gap-1.5"
              >
                <PenLine className="h-3 w-3" />
                <span>Reflect</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Soft Frosted Subjects & Goals Panels */}
      <div className="grid lg:grid-cols-2 gap-3 sm:gap-4">
        {/* Subjects Panel */}
        <div className="paper-card relative overflow-hidden p-3.5 sm:p-5 space-y-3">
          <img
            src="/trees/trees-forest-line.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-0 bottom-0 h-24 w-auto object-contain opacity-20 [mask-image:linear-gradient(to_top_left,black_25%,transparent_85%)]"
          />
          <div className="relative z-10 flex items-center justify-between pb-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--pale-sage)]/80 text-[var(--forest-green)]">
                <CardBooksSvg className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[var(--text-heading)]">
                  Learning Areas
                </h2>
                <p className="text-xs text-[var(--text-muted)]">Your active subjects</p>
              </div>
            </div>
            <button
              onClick={onOpenCreateSubject}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--crimson)] hover:underline cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Subject</span>
            </button>
          </div>

          {subjects.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <div className="text-xs font-bold text-[var(--text-heading)]">No subjects yet</div>
              <p className="text-xs text-[var(--text-muted)]">
                Add a subject to start tracking chapters and sessions.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {subjects.slice(0, 4).map((subject) => {
                const isLoading = loadingSubjectId === subject.id;
                return (
                  <div
                    key={subject.id}
                    onClick={() => !loadingSubjectId && onSelectSubject(subject)}
                    className={`cursor-pointer py-2.5 px-3 -mx-1 rounded-xl flex items-center justify-between gap-3 transition-colors hover:bg-[var(--surface-primary)]/80 ${
                      isLoading ? "bg-[var(--surface-primary)]/80" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--text-heading)] text-sm truncate">
                        {subject.name}
                        {isLoading && (
                          <span className="ml-2 text-xs text-[var(--crimson)] font-normal">
                            Opening...
                          </span>
                        )}
                      </div>
                      {subject.description && (
                        <div className="text-xs text-[var(--text-muted)] line-clamp-1 mt-0.5">
                          {subject.description}
                        </div>
                      )}
                    </div>
                    <div className="text-right text-xs shrink-0">
                      <span className="font-bold text-[var(--forest-green)]">
                        {subject.chapterCount || 0} ch
                      </span>
                      <span className="text-[var(--text-secondary)] ml-1.5">
                        · {subject.topicCount || 0} topics
                      </span>
                    </div>
                  </div>
                );
              })}

              {subjects.length > 4 && (
                <button
                  onClick={() => onSelectTab("subjects")}
                  className="inline-flex items-center justify-center gap-1 w-full text-center text-xs font-bold text-[var(--forest-green)] hover:underline pt-2 cursor-pointer"
                >
                  <span>View all {subjects.length} subjects</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Goals Panel */}
        <div className="paper-card relative overflow-hidden p-3.5 sm:p-5 space-y-3">
          <img
            src="/trees/tree-oak.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-2 bottom-0 h-28 w-auto object-contain opacity-20 [mask-image:linear-gradient(to_top_left,black_25%,transparent_85%)]"
          />
          <div className="relative z-10 flex items-center justify-between pb-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--pale-sage)]/80 text-[var(--forest-green)]">
                <CardPeakGoalSvg className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[var(--text-heading)]">
                  Active Goals
                </h2>
                <p className="text-xs text-[var(--text-muted)]">Outcomes and milestones</p>
              </div>
            </div>
            <button
              onClick={onOpenCreateGoal}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--crimson)] hover:underline cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Goal</span>
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <div className="text-xs font-bold text-[var(--text-heading)]">No goals yet</div>
              <p className="text-xs text-[var(--text-muted)]">
                Set clear outcomes and track milestones over time.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {goals.slice(0, 4).map((goal) => {
                const isLoading = loadingGoalId === goal.id;
                return (
                  <div
                    key={goal.id}
                    onClick={() => !loadingGoalId && onSelectGoal(goal)}
                    className={`cursor-pointer py-2.5 px-3 -mx-1 rounded-xl flex items-center justify-between gap-3 transition-colors hover:bg-[var(--surface-primary)]/80 ${
                      isLoading ? "bg-[var(--surface-primary)]/80" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--text-heading)] text-sm truncate">
                        {goal.title}
                        {isLoading && (
                          <span className="ml-2 text-xs text-[var(--crimson)] font-normal">
                            Opening...
                          </span>
                        )}
                      </div>
                      {goal.description && (
                        <div className="text-xs text-[var(--text-muted)] line-clamp-1 mt-0.5">
                          {goal.description}
                        </div>
                      )}
                    </div>
                    <span
                      className={`paper-badge px-2.5 py-0.5 text-[10px] font-bold shrink-0 ${
                        goal.status === "COMPLETED"
                          ? "bg-[var(--pale-sage)] text-[var(--forest-green)]"
                          : goal.status === "PAUSED"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-[var(--pale-sage)] text-[var(--forest-green)]"
                      }`}
                    >
                      {goal.status}
                    </span>
                  </div>
                );
              })}

              {goals.length > 4 && (
                <button
                  onClick={() => onSelectTab("goals")}
                  className="inline-flex items-center justify-center gap-1 w-full text-center text-xs font-bold text-[var(--forest-green)] hover:underline pt-2 cursor-pointer"
                >
                  <span>View all {goals.length} goals</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Activity Heatmap */}
      <ActivityHeatmap userId={user?.id} />
    </div>
  );
};

"use client";

import React from "react";
import { Subject, Goal } from "../lib/api";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { BookOpen, Target, Calendar } from "lucide-react";

interface ActivityViewProps {
  subjects: Subject[];
  goals: Goal[];
  userId?: string;
}

export const ActivityView: React.FC<ActivityViewProps> = ({ subjects, goals, userId }) => {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-black text-[var(--text-heading)] sm:text-2xl">Activity & Progress Log</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Cross-cutting evidence of your daily learning, goals, and consistency history.
        </p>
      </div>

      {/* Heatmap Grid */}
      <ActivityHeatmap userId={userId} />

      {/* Action Evidence List */}
      <div className="paper-card p-4 sm:p-5 space-y-3.5 border border-[var(--border-default)]">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--forest-green)]">
          Recent Action Evidence
        </h2>

        {subjects.length === 0 && goals.length === 0 ? (
          <div className="paper-card bg-[var(--surface-secondary)] p-5 text-center text-xs text-[var(--text-muted)] border border-[var(--border-default)]">
            No tracked activity log items yet. Start by creating subjects or goals!
          </div>
        ) : (
          <div className="space-y-2.5">
            {subjects.map((sub) => (
              <div
                key={sub.id}
                className="paper-card bg-[var(--surface-secondary)] p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-[var(--border-default)]"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pale-sage)] text-[var(--forest-green)] shrink-0">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-heading)] truncate">Subject Tracked: {sub.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {sub.chapterCount || 0} chapters, {sub.topicCount || 0} topics
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {new Date(sub.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}

            {goals.map((g) => (
              <div
                key={g.id}
                className="paper-card bg-[var(--surface-secondary)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-[var(--border-default)]"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFEAE8] text-[var(--crimson)] shrink-0">
                    <Target className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-heading)] truncate">Goal Created: {g.title}</div>
                    <div className="text-xs text-[var(--text-muted)]">Status: {g.status}</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {new Date(g.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

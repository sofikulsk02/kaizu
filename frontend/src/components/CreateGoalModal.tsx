"use client";

import React, { useState } from "react";
import { Api, GoalStatus } from "../lib/api";
import { X } from "lucide-react";
import { Portal } from "./Portal";

interface CreateGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateGoalModal: React.FC<CreateGoalModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [successDefinition, setSuccessDefinition] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [status, setStatus] = useState<GoalStatus>("ACTIVE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Goal title is required");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await Api.createGoal({
        title: title.trim(),
        description: description.trim() || undefined,
        category: category.trim() || undefined,
        successDefinition: successDefinition.trim() || undefined,
        targetDate: targetDate ? new Date(targetDate).toISOString() : undefined,
        status,
      });
      setTitle("");
      setDescription("");
      setCategory("");
      setSuccessDefinition("");
      setTargetDate("");
      setStatus("ACTIVE");
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to create goal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="flex min-h-full items-center justify-center pt-12 sm:pt-16 pb-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div
            className="paper-modal w-full max-w-md p-6 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl relative my-auto"
            style={{
              background:
                "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[var(--text-heading)]">Create Goal</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">What outcome do you want to achieve?</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-2xl bg-[#E46458]/12 p-3 text-xs font-semibold text-[#B83227] dark:text-[#F59B92]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Goal Outcome / Title <span className="text-[#E46458]">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Get selected for GSoC 2027, Master System Design"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Status
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "ACTIVE", label: "Active", color: "#225447" },
                    { key: "PAUSED", label: "Paused", color: "#C87638" },
                    { key: "COMPLETED", label: "Completed", color: "#4A7C51" },
                    { key: "STOPPED", label: "Stopped", color: "#E46458" },
                  ].map((item) => {
                    const active = status === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setStatus(item.key as GoalStatus)}
                        style={
                          active
                            ? { backgroundColor: item.color, color: "#FFFFFF", borderColor: item.color }
                            : undefined
                        }
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                          active
                            ? "shadow-xs"
                            : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-heading)] border-[var(--border-subtle)]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Category (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Career, Learning"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Target Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Reason / Description <span className="text-[var(--text-muted)] font-normal normal-case">(Optional)</span>
                </label>
                <textarea
                  placeholder="e.g. Build open-source experience and prepare a strong application."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Success Definition <span className="text-[var(--text-muted)] font-normal normal-case">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Submit a strong proposal and get accepted"
                  value={successDefinition}
                  onChange={(e) => setSuccessDefinition(e.target.value)}
                  className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Creating..." : "Create Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Portal>
  );
};

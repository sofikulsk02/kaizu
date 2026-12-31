"use client";

import React, { useState } from "react";
import { Api, Goal } from "../lib/api";
import { recordTodayActivity } from "../lib/activityStorage";
import { Zap, X, Check, ChevronDown } from "lucide-react";
import { Portal } from "./Portal";

interface QuickCaptureModalProps {
  isOpen: boolean;
  goals: Goal[];
  onClose: () => void;
  onSuccess: () => void;
}

export const QuickCaptureModal: React.FC<QuickCaptureModalProps> = ({
  isOpen,
  goals,
  onClose,
  onSuccess,
}) => {
  const [input, setInput] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [showGoalDropdown, setShowGoalDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [parsedFeedback, setParsedFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setLoading(true);
    setParsedFeedback(null);

    try {
      const res = await Api.quickCapture(input.trim(), selectedGoalId || undefined);
      recordTodayActivity(1);
      setParsedFeedback(
        `Logged: "${res.summary}" ${res.durationMinutes ? `(${res.durationMinutes} mins)` : ""}`
      );
      setInput("");
      setTimeout(() => {
        onSuccess();
        onClose();
        setParsedFeedback(null);
      }, 1000);
    } catch (err: any) {
      alert(err.message || "Failed to process quick capture");
    } finally {
      setLoading(false);
    }
  };

  const selectedGoal = goals.find((g) => g.id === selectedGoalId);
  const handleClose = () => {
    setShowGoalDropdown(false);
    onClose();
  };

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        <div
          className="flex min-h-full items-center justify-center pt-12 sm:pt-16 pb-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div
            className="paper-modal w-full max-w-lg p-6 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl relative my-auto"
            style={{
              background:
                "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #C87638 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #225447 12%) 100%)",
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (showGoalDropdown) setShowGoalDropdown(false);
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[var(--text-heading)] inline-flex items-center gap-2">
                  <Zap className="h-5 w-5 text-[#C87638]" />
                  <span>Quick Capture</span>
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Type naturally e.g. &quot;Studied Computer Networks for 45 mins&quot; or &quot;Read GSoC guide&quot;
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 hover:bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-heading)] transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {parsedFeedback && (
              <div className="rounded-2xl bg-[#4A7C51]/15 p-3 text-xs font-bold text-[#2D5933] dark:text-[#8FD199] inline-flex items-center gap-1.5 w-full">
                <Check className="h-4 w-4 shrink-0" />
                <span>{parsedFeedback}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                setShowGoalDropdown(false);
                handleSubmit(e);
              }}
              className="space-y-4 text-xs font-bold"
            >
              <div>
                <label className="block text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Natural Language Entry *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Practiced System Design for 1 hour"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="paper-input w-full rounded-2xl px-4 py-3 text-sm bg-[var(--surface-primary)]/90 font-normal"
                  autoFocus
                />
              </div>

              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <label className="block text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Link to Goal (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => setShowGoalDropdown((prev) => !prev)}
                  className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="truncate">
                    {selectedGoal ? selectedGoal.title : "Auto-detect or Primary Goal"}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                      showGoalDropdown ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showGoalDropdown && (
                  <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl max-h-48 overflow-y-auto py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGoalId("");
                        setShowGoalDropdown(false);
                      }}
                      className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                        selectedGoalId === ""
                          ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-heading)]"
                      }`}
                    >
                      <span className="truncate">Auto-detect or Primary Goal</span>
                      {selectedGoalId === "" && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                    {goals.map((g) => {
                      const active = selectedGoalId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            setSelectedGoalId(g.id);
                            setShowGoalDropdown(false);
                          }}
                          className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                              : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                          }`}
                        >
                          <span className="truncate">{g.title}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="paper-btn-primary rounded-full px-6 py-2 text-xs font-bold cursor-pointer"
                >
                  {loading ? "Capturing..." : "Log Effort"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Portal>
  );
};

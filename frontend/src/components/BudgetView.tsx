"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Api,
  BudgetOverview,
  BudgetGoal,
  BudgetEntryType,
} from "../lib/api";
import {
  Wallet,
  PiggyBank,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  X,
  TrendingDown,
  TrendingUp,
  SlidersHorizontal,
  Search,
  Calendar,
} from "lucide-react";
import { Portal } from "./Portal";

const ACCENT_PALETTE = ["#225447", "#2C6E7E", "#4A7C51", "#C87638", "#E46458"] as const;
const TREE_ASSETS = [
  "/trees/tree-oak.png",
  "/trees/trees-trio.png",
  "/trees/trees-moon-hill.png",
  "/trees/trees-forest-line.png",
] as const;

const GOAL_CATEGORIES = ["Tech", "Travel", "Emergency", "Lifestyle", "Education", "General"];
const EXPENSE_CATEGORIES = ["Food", "Rent & Bills", "Tech", "Subscriptions", "Travel", "Shopping", "Health", "Other"];
const INCOME_CATEGORIES = ["Salary", "Freelance", "Bonus", "Refund", "Other"];
const SAVING_CATEGORIES = ["Tech", "Savings", "Investment", "Emergency", "General"];
const CURRENCIES = ["₹", "$", "€", "£", "¥"];

// Process-local cache for instant tab switches
const budgetSessionCache = new Map<string, BudgetOverview>();

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getTodayDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function formatMoney(amount: number, currency: string): string {
  const locale = currency === "₹" ? "en-IN" : "en-US";
  const rounded = Math.round(amount * 100) / 100;
  return `${currency}${rounded.toLocaleString(locale, {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const BudgetView: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth);
  const [overview, setOverview] = useState<BudgetOverview | null>(
    () => budgetSessionCache.get(getCurrentMonth()) || null
  );
  const [loading, setLoading] = useState<boolean>(() => !budgetSessionCache.has(getCurrentMonth()));
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [txTypeFilter, setTxTypeFilter] = useState<"ALL" | BudgetEntryType>("ALL");
  const [txSearch, setTxSearch] = useState("");

  // Settings Modal
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsCurrency, setSettingsCurrency] = useState("₹");
  const [settingsBudget, setSettingsBudget] = useState("");
  const [settingsIncome, setSettingsIncome] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  // Create / Edit Savings Goal Modal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<BudgetGoal | null>(null);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Tech");
  const [goalTargetAmount, setGoalTargetAmount] = useState("");
  const [goalSavedAmount, setGoalSavedAmount] = useState("");
  const [goalMonthlyTarget, setGoalMonthlyTarget] = useState("");
  const [goalTargetDate, setGoalTargetDate] = useState("");
  const [goalNotes, setGoalNotes] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);

  // Contribute / Withdraw Modal for a specific Savings Goal
  const [contributingGoal, setContributingGoal] = useState<BudgetGoal | null>(null);
  const [contribMode, setContribMode] = useState<"ADD" | "WITHDRAW">("ADD");
  const [contribAmount, setContribAmount] = useState("");
  const [contribDate, setContribDate] = useState(getTodayDate);
  const [contribNote, setContribNote] = useState("");
  const [contribLogTx, setContribLogTx] = useState(true);
  const [savingContrib, setSavingContrib] = useState(false);

  // Add Monthly Transaction Modal
  const [showTxModal, setShowTxModal] = useState(false);
  const [txType, setTxType] = useState<BudgetEntryType>("EXPENSE");
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("Food");
  const [txDate, setTxDate] = useState(getTodayDate);
  const [txGoalId, setTxGoalId] = useState("");
  const [txNotes, setTxNotes] = useState("");
  const [showTxGoalDropdown, setShowTxGoalDropdown] = useState(false);
  const [savingTx, setSavingTx] = useState(false);

  const loadOverview = useCallback(
    async (month: string, background = false) => {
      if (!background && !budgetSessionCache.has(month)) {
        setLoading(true);
      }
      setError(null);
      try {
        const data = await Api.getBudgetOverview(month);
        budgetSessionCache.set(month, data);
        setOverview(data);
      } catch (err: any) {
        setError(err.message || "Failed to load budget data");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const cached = budgetSessionCache.get(selectedMonth);
    if (cached) {
      setOverview(cached);
      setLoading(false);
      loadOverview(selectedMonth, true);
    } else {
      loadOverview(selectedMonth, false);
    }
  }, [selectedMonth, loadOverview]);

  const currency = overview?.profile.currency || "₹";
  const goals = overview?.goals || [];
  const transactions = overview?.transactions || [];
  const summary = overview?.summary;

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txTypeFilter !== "ALL" && tx.type !== txTypeFilter) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.notes && tx.notes.toLowerCase().includes(q)) ||
        (tx.budgetGoal?.title.toLowerCase().includes(q) ?? false)
      );
    });
  }, [transactions, txTypeFilter, txSearch]);

  // --- Handlers ---
  const openSettings = () => {
    setSettingsCurrency(currency);
    setSettingsBudget(overview?.profile.monthlyBudget ? String(overview.profile.monthlyBudget) : "");
    setSettingsIncome(overview?.profile.monthlyIncome ? String(overview.profile.monthlyIncome) : "");
    setShowSettingsModal(true);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await Api.updateBudgetProfile({
        currency: settingsCurrency,
        monthlyBudget: settingsBudget ? Number(settingsBudget) : 0,
        monthlyIncome: settingsIncome ? Number(settingsIncome) : 0,
      });
      setShowSettingsModal(false);
      await loadOverview(selectedMonth);
    } catch (err: any) {
      setError(err.message || "Failed to save budget settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGoalTitle("");
    setGoalCategory("Tech");
    setGoalTargetAmount("");
    setGoalSavedAmount("");
    setGoalMonthlyTarget("");
    setGoalTargetDate("");
    setGoalNotes("");
    setShowGoalModal(true);
  };

  const openEditGoal = (g: BudgetGoal) => {
    setEditingGoal(g);
    setGoalTitle(g.title);
    setGoalCategory(g.category || "General");
    setGoalTargetAmount(String(g.targetAmount));
    setGoalSavedAmount(String(g.savedAmount));
    setGoalMonthlyTarget(g.monthlyTarget ? String(g.monthlyTarget) : "");
    setGoalTargetDate(g.targetDate ? g.targetDate.split("T")[0] : "");
    setGoalNotes(g.notes || "");
    setShowGoalModal(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim() || !goalTargetAmount) return;
    setSavingGoal(true);
    try {
      const payload = {
        title: goalTitle.trim(),
        category: goalCategory,
        targetAmount: Number(goalTargetAmount),
        savedAmount: goalSavedAmount ? Number(goalSavedAmount) : 0,
        monthlyTarget: goalMonthlyTarget ? Number(goalMonthlyTarget) : null,
        targetDate: goalTargetDate ? new Date(goalTargetDate).toISOString() : null,
        notes: goalNotes.trim() || null,
      };
      if (editingGoal) {
        await Api.updateBudgetGoal(editingGoal.id, payload);
      } else {
        await Api.createBudgetGoal(payload);
      }
      setShowGoalModal(false);
      await loadOverview(selectedMonth);
    } catch (err: any) {
      setError(err.message || "Failed to save savings goal");
    } finally {
      setSavingGoal(false);
    }
  };

  const handleDeleteGoal = async (id: string, title: string) => {
    if (!confirm(`Delete savings goal "${title}"? Past ledger entries will stay intact.`)) return;
    try {
      await Api.deleteBudgetGoal(id);
      await loadOverview(selectedMonth);
    } catch (err: any) {
      setError(err.message || "Failed to delete savings goal");
    }
  };

  const openContribute = (g: BudgetGoal) => {
    setContributingGoal(g);
    setContribMode("ADD");
    setContribAmount("");
    setContribDate(getTodayDate());
    setContribNote("");
    setContribLogTx(true);
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributingGoal || !contribAmount || Number(contribAmount) <= 0) return;
    setSavingContrib(true);
    try {
      const signed = contribMode === "ADD" ? Number(contribAmount) : -Number(contribAmount);
      await Api.contributeBudgetGoal(contributingGoal.id, {
        amount: signed,
        entryDate: contribDate,
        note: contribNote.trim() || null,
        logTransaction: contribMode === "ADD" ? contribLogTx : false,
      });
      setContributingGoal(null);
      await loadOverview(selectedMonth);
    } catch (err: any) {
      setError(err.message || "Failed to update savings");
    } finally {
      setSavingContrib(false);
    }
  };

  const openAddTransaction = (defaultType: BudgetEntryType = "EXPENSE") => {
    setTxType(defaultType);
    setTxTitle("");
    setTxAmount("");
    setTxCategory(
      defaultType === "EXPENSE" ? "Food" : defaultType === "SAVING" ? "Savings" : "Salary"
    );
    setTxDate(
      selectedMonth === getCurrentMonth() ? getTodayDate() : `${selectedMonth}-01`
    );
    setTxGoalId("");
    setTxNotes("");
    setShowTxGoalDropdown(false);
    setShowTxModal(true);
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txTitle.trim() || !txAmount || Number(txAmount) <= 0) return;
    setSavingTx(true);
    try {
      await Api.createBudgetTransaction({
        type: txType,
        title: txTitle.trim(),
        category: txCategory,
        amount: Number(txAmount),
        entryDate: txDate,
        budgetGoalId: txType === "SAVING" && txGoalId ? txGoalId : null,
        notes: txNotes.trim() || null,
      });
      setShowTxModal(false);
      // Jump to transaction's month if added for a different month
      const txMonth = txDate.slice(0, 7);
      if (txMonth !== selectedMonth) {
        setSelectedMonth(txMonth);
      } else {
        await loadOverview(selectedMonth);
      }
    } catch (err: any) {
      setError(err.message || "Failed to record transaction");
    } finally {
      setSavingTx(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    try {
      await Api.deleteBudgetTransaction(id);
      await loadOverview(selectedMonth);
    } catch (err: any) {
      setError(err.message || "Failed to delete transaction");
    }
  };

  const monthlyBudgetCap = overview?.profile.monthlyBudget || 0;
  const monthlySpent = summary?.monthlySpent || 0;
  const spentPct =
    monthlyBudgetCap > 0 ? Math.min(100, Math.round((monthlySpent / monthlyBudgetCap) * 100)) : 0;
  const isOverBudget = monthlyBudgetCap > 0 && monthlySpent > monthlyBudgetCap;

  const totalTarget = summary?.totalTargetAmount || 0;
  const totalSaved = summary?.totalSavedAmount || 0;
  const overallGoalPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  return (
    <div className="space-y-5 pb-10">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-heading)]">
            Budget &amp; Savings
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Track what you&apos;ve saved for big purchases (like your Mac) and keep monthly spending effortless.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          {/* Month Switcher Pill */}
          <div className="inline-flex items-center justify-between w-full sm:w-auto rounded-full bg-[var(--surface-primary)]/85 border border-[var(--border-subtle)] p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
              className="h-7 w-7 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-xs font-bold text-[var(--text-heading)] min-w-[125px] text-center">
              {formatMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
              className="h-7 w-7 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
              title="Next Month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={openSettings}
              className="paper-btn-secondary flex-1 sm:flex-initial justify-center rounded-full px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#2C6E7E]" />
              <span>Limits &amp; Currency</span>
            </button>

            <button
              type="button"
              onClick={() => openAddTransaction("EXPENSE")}
              className="paper-btn-primary flex-1 sm:flex-initial justify-center rounded-full px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Entry</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#E46458]/12 px-4 py-3 text-xs font-semibold text-[#B83227] dark:text-[#F59B92] flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Botanical Hero Financial Snapshot */}
      <div
        className="relative overflow-hidden rounded-3xl p-5 sm:p-6 shadow-xs"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--surface-primary) 86%, #225447 14%) 0%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%) 100%)",
        }}
      >
        <img
          src="/trees/trees-trio.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:block absolute right-5 bottom-0 h-36 w-auto object-contain opacity-30 dark:opacity-20"
        />

        <div className="relative z-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 md:pr-32">
          {/* Card 1: Saved Across Goals */}
          <div className="rounded-2xl bg-[var(--surface-primary)]/80 backdrop-blur-xs p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Total Goal Savings
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#225447]/15 text-[#1A4237] dark:text-[#82C9B5]">
                {overallGoalPct}%
              </span>
            </div>
            <div className="text-2xl font-extrabold text-[#1A4237] dark:text-[#82C9B5]">
              {formatMoney(totalSaved, currency)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              of {formatMoney(totalTarget, currency)} target budget
            </div>
          </div>

          {/* Card 2: Monthly Spending */}
          <div className="rounded-2xl bg-[var(--surface-primary)]/80 backdrop-blur-xs p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Spent This Month
              </span>
              {monthlyBudgetCap > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isOverBudget
                      ? "bg-[#E46458]/16 text-[#B83227] dark:text-[#F59B92]"
                      : "bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]"
                  }`}
                >
                  {spentPct}% of limit
                </span>
              )}
            </div>
            <div
              className={`text-2xl font-extrabold ${
                isOverBudget
                  ? "text-[#B83227] dark:text-[#F59B92]"
                  : "text-[var(--text-heading)]"
              }`}
            >
              {formatMoney(monthlySpent, currency)}
            </div>
            {monthlyBudgetCap > 0 ? (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-secondary)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${spentPct}%`,
                      backgroundColor: isOverBudget ? "#E46458" : "#2C6E7E",
                    }}
                  />
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {isOverBudget
                    ? `Over by ${formatMoney(monthlySpent - monthlyBudgetCap, currency)}`
                    : `${formatMoney(monthlyBudgetCap - monthlySpent, currency)} left of ${formatMoney(
                        monthlyBudgetCap,
                        currency
                      )}`}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={openSettings}
                className="text-[11px] font-bold text-[#2C6E7E] hover:underline cursor-pointer"
              >
                + Set monthly budget cap
              </button>
            )}
          </div>

          {/* Card 3: Added to Savings This Month */}
          <div className="rounded-2xl bg-[var(--surface-primary)]/80 backdrop-blur-xs p-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Saved This Month
            </div>
            <div className="text-2xl font-extrabold text-[#2D5933] dark:text-[#8FD199]">
              {formatMoney(summary?.monthlySaved || 0, currency)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Deposited into goals &amp; savings
            </div>
          </div>

          {/* Card 4: Monthly Income */}
          <div className="rounded-2xl bg-[var(--surface-primary)]/80 backdrop-blur-xs p-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Monthly Income
            </div>
            <div className="text-2xl font-extrabold text-[#8F4D1A] dark:text-[#F2BA85]">
              {formatMoney(
                (summary?.monthlyIncomeActual || 0) > 0
                  ? summary!.monthlyIncomeActual
                  : overview?.profile.monthlyIncome || 0,
                currency
              )}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              {(summary?.monthlyIncomeActual || 0) > 0
                ? "Logged this month"
                : overview?.profile.monthlyIncome
                ? "Base monthly income"
                : "Set base income or log entry"}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: SAVINGS GOALS / BUCKETS (e.g., MacBook Pro) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)] flex items-center gap-2">
              <PiggyBank className="h-5 w-5 text-[#225447] dark:text-[#82C9B5]" />
              <span>Savings Goals</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Dedicated targets for things you&apos;re saving toward (Mac, gear, travel, emergency fund).
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateGoal}
            className="paper-btn-primary rounded-full px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Savings Goal</span>
          </button>
        </div>

        {loading && goals.length === 0 ? (
          <div className="rounded-3xl bg-[var(--surface-primary)]/70 p-8 text-center text-xs text-[var(--text-muted)] animate-pulse">
            Loading your budget &amp; savings...
          </div>
        ) : goals.length === 0 ? (
          <div
            className="rounded-3xl p-8 text-center space-y-3"
            style={{
              background:
                "linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%), color-mix(in srgb, var(--surface-primary) 88%, #4A7C51 12%))",
            }}
          >
            <div className="flex justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#225447]/15 text-[#225447] dark:text-[#82C9B5]">
                <PiggyBank className="h-6 w-6" />
              </span>
            </div>
            <div className="font-extrabold text-sm text-[var(--text-heading)]">
              No savings goals added yet
            </div>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
              Create your first target like &quot;MacBook Pro&quot; with a target budget and update how much you&apos;ve saved whenever you put money aside.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={openCreateGoal}
                className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add First Goal (e.g. Mac)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((g, idx) => {
              const accent = ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100))
                  : 0;
              const remaining = Math.max(0, Math.round((g.targetAmount - g.savedAmount) * 100) / 100);
              const isFunded = g.savedAmount >= g.targetAmount;
              const monthsLeft =
                !isFunded && g.monthlyTarget && g.monthlyTarget > 0
                  ? Math.ceil(remaining / g.monthlyTarget)
                  : null;

              return (
                <div
                  key={g.id}
                  className="group relative overflow-hidden rounded-3xl p-5 space-y-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                  style={{
                    background: `linear-gradient(145deg, color-mix(in srgb, var(--surface-primary) 91%, ${accent} 9%) 0%, color-mix(in srgb, var(--surface-primary) 83%, ${accent} 17%) 100%)`,
                  }}
                >
                  <img
                    src={TREE_ASSETS[idx % TREE_ASSETS.length]}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute right-2 bottom-12 h-24 w-auto object-contain opacity-25 group-hover:opacity-40 transition-opacity"
                  />

                  <div className="relative z-10 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--surface-primary)]/85"
                            style={{ color: accent }}
                          >
                            {g.category}
                          </span>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white"
                            style={{ backgroundColor: isFunded ? "#4A7C51" : accent }}
                          >
                            {isFunded ? "Funded!" : `${pct}% saved`}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-heading)] mt-1.5 truncate">
                          {g.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditGoal(g)}
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-primary)]/80 cursor-pointer transition-colors"
                          title="Edit goal"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(g.id, g.title)}
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[#E46458] hover:bg-[#E46458]/10 cursor-pointer transition-colors"
                          title="Delete goal"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Saved vs Budget */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xl font-extrabold text-[var(--text-heading)]">
                          {formatMoney(g.savedAmount, currency)}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-muted)]">
                          of {formatMoney(g.targetAmount, currency)}
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-[var(--surface-primary)]/75 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isFunded ? "#4A7C51" : accent,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                        <span>
                          {isFunded
                            ? "Goal reached!"
                            : `${formatMoney(remaining, currency)} remaining`}
                        </span>
                        {monthsLeft !== null && (
                          <span>
                            ~{monthsLeft} mo{monthsLeft > 1 ? "s" : ""} at {formatMoney(g.monthlyTarget!, currency)}/mo
                          </span>
                        )}
                      </div>
                    </div>

                    {g.notes && (
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2">{g.notes}</p>
                    )}
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
                    {g.targetDate ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)]">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {new Date(g.targetDate).toLocaleDateString("en-US", {
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      onClick={() => openContribute(g)}
                      className="rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:opacity-95 active:scale-95 transition-all cursor-pointer inline-flex items-center gap-1"
                      style={{ backgroundColor: accent }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Update Savings</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: MONTHLY SPENDING BREAKDOWN & LEDGER */}
      <div className="grid gap-5 lg:grid-cols-3 items-start">
        {/* Category Breakdown */}
        <div
          className="rounded-3xl p-5 space-y-4 lg:col-span-1"
          style={{
            background:
              "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 88%, #2C6E7E 12%) 100%)",
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-heading)]">
                Spending Breakdown
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <Wallet className="h-4 w-4 text-[#2C6E7E]" />
          </div>

          {!summary || summary.categoryBreakdown.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-primary)]/65 p-5 text-center space-y-1.5">
              <p className="text-xs font-bold text-[var(--text-heading)]">No expenses logged yet</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Log your daily or monthly expenses to see category splits automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {summary.categoryBreakdown.map((item, idx) => {
                const barColor = ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[var(--text-heading)] truncate">{item.category}</span>
                      <span className="text-[var(--text-secondary)] shrink-0">
                        {formatMoney(item.amount, currency)} · {item.percentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--surface-primary)]/80 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Monthly Ledger */}
        <div
          className="rounded-3xl p-5 space-y-4 lg:col-span-2"
          style={{
            background:
              "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #225447 10%) 100%)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-heading)]">
                Monthly Cashflow Ledger
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Expenses, goal savings, and income in {formatMonthLabel(selectedMonth)}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {(["EXPENSE", "SAVING", "INCOME"] as BudgetEntryType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => openAddTransaction(t)}
                  className="px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--surface-primary)]/85 hover:bg-[var(--surface-primary)] text-[var(--text-heading)] shadow-2xs cursor-pointer transition-all"
                >
                  + {t === "EXPENSE" ? "Expense" : t === "SAVING" ? "Saving" : "Income"}
                </button>
              ))}
            </div>
          </div>

          {/* Search & Type Filter Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                placeholder="Search transactions by title, category, or goal..."
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                className="paper-input w-full rounded-full pl-9 pr-4 py-1.5 text-xs bg-[var(--surface-primary)]/85"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              {[
                { key: "ALL", label: "All", color: "#225447" },
                { key: "EXPENSE", label: "Expenses", color: "#E46458" },
                { key: "SAVING", label: "Savings", color: "#2C6E7E" },
                { key: "INCOME", label: "Income", color: "#4A7C51" },
              ].map((pill) => {
                const active = txTypeFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setTxTypeFilter(pill.key as any)}
                    style={active ? { backgroundColor: pill.color, color: "#FFFFFF" } : undefined}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all shrink-0 ${
                      active
                        ? "shadow-2xs"
                        : "bg-[var(--surface-primary)]/70 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface-primary)]/60 p-7 text-center space-y-2">
              <p className="text-xs font-bold text-[var(--text-heading)]">
                No entries for {formatMonthLabel(selectedMonth)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Track expenses, deposits to goals, or income to stay aware of every rupee.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredTransactions.map((tx) => {
                const isExpense = tx.type === "EXPENSE";
                const isSaving = tx.type === "SAVING";
                const badgeBg = isExpense
                  ? "bg-[#E46458]/15 text-[#B83227] dark:text-[#F59B92]"
                  : isSaving
                  ? "bg-[#2C6E7E]/15 text-[#1F5563] dark:text-[#86C9D9]"
                  : "bg-[#4A7C51]/18 text-[#2D5933] dark:text-[#8FD199]";
                const amountColor = isExpense
                  ? "text-[#B83227] dark:text-[#F59B92]"
                  : isSaving
                  ? "text-[#1F5563] dark:text-[#86C9D9]"
                  : "text-[#2D5933] dark:text-[#8FD199]";

                return (
                  <div
                    key={tx.id}
                    className="group flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 px-2.5 sm:px-3.5 py-2.5 rounded-2xl hover:bg-[var(--surface-primary)]/75 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${badgeBg}`}
                      >
                        {isExpense ? (
                          <TrendingDown className="h-4 w-4" />
                        ) : isSaving ? (
                          <PiggyBank className="h-4 w-4" />
                        ) : (
                          <TrendingUp className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-[var(--text-heading)] truncate">
                            {tx.title}
                          </span>
                          <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${badgeBg}`}>
                            {tx.category}
                          </span>
                          {tx.budgetGoal && (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-[#225447]/12 text-[#1A4237] dark:text-[#82C9B5] truncate max-w-[140px]">
                              → {tx.budgetGoal.title}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {new Date(`${tx.entryDate}T00:00:00`).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                          {tx.notes ? ` · ${tx.notes}` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs sm:text-sm font-extrabold ${amountColor}`}>
                        {isExpense ? "-" : "+"}
                        {formatMoney(tx.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[#E46458] hover:bg-[#E46458]/10 cursor-pointer transition-colors sm:opacity-60 group-hover:opacity-100"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* MODAL: BUDGET SETTINGS */}
      {showSettingsModal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowSettingsModal(false);
            }}
          >
            <div
              className="paper-modal w-full max-w-md p-6 space-y-5 rounded-3xl border border-[var(--border-subtle)] shadow-2xl"
              style={{
                background:
                  "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 100%)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[var(--text-heading)]">
                    Budget Limits &amp; Currency
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Configure your monthly spending cap and preferred currency
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Currency
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CURRENCIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSettingsCurrency(c)}
                        className={`h-9 px-4 rounded-full text-sm font-extrabold transition-all cursor-pointer border ${
                          settingsCurrency === c
                            ? "bg-[#225447] border-[#225447] text-white shadow-xs"
                            : "bg-[var(--surface-primary)]/80 text-[var(--text-heading)] border-[var(--border-subtle)]"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Monthly Spending Limit ({settingsCurrency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 25000"
                    value={settingsBudget}
                    onChange={(e) => setSettingsBudget(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Base Monthly Income ({settingsCurrency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 80000"
                    value={settingsIncome}
                    onChange={(e) => setSettingsIncome(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {savingSettings ? "Saving..." : "Save Settings"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: CREATE / EDIT SAVINGS GOAL */}
      {showGoalModal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGoalModal(false);
            }}
          >
            <div
              className="flex min-h-full items-center justify-center pt-10 pb-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowGoalModal(false);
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
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[var(--text-heading)]">
                      {editingGoal ? "Edit Savings Goal" : "New Savings Goal"}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Set a budget target for a specific item or fund
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGoalModal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveGoal} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                      What are you saving for? *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. MacBook Pro M4, Japan Trip, Emergency Fund"
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                      Category
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {GOAL_CATEGORIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setGoalCategory(c)}
                          className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                            goalCategory === c
                              ? "bg-[#225447] border-[#225447] text-white"
                              : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Target Budget ({currency}) *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        step="any"
                        placeholder="e.g. 180000"
                        value={goalTargetAmount}
                        onChange={(e) => setGoalTargetAmount(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Saved So Far ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="e.g. 45000"
                        value={goalSavedAmount}
                        onChange={(e) => setGoalSavedAmount(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Monthly Goal ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="e.g. 15000"
                        value={goalMonthlyTarget}
                        onChange={(e) => setGoalMonthlyTarget(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Target Date
                      </label>
                      <input
                        type="date"
                        value={goalTargetDate}
                        onChange={(e) => setGoalTargetDate(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Wait for student discount or back-to-school offer"
                      value={goalNotes}
                      onChange={(e) => setGoalNotes(e.target.value)}
                      className="paper-input w-full rounded-2xl px-4 py-2 text-sm bg-[var(--surface-primary)]/90"
                    />
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowGoalModal(false)}
                      className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingGoal}
                      className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                    >
                      {savingGoal ? "Saving..." : editingGoal ? "Save Changes" : "Create Goal"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: CONTRIBUTE / ADJUST GOAL SAVINGS */}
      {contributingGoal && (
        <Portal>
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setContributingGoal(null);
            }}
          >
            <div
              className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl"
              style={{
                background:
                  "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #4A7C51 10%) 100%)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[var(--text-heading)]">
                    {contributingGoal.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Saved {formatMoney(contributingGoal.savedAmount, currency)} of{" "}
                    {formatMoney(contributingGoal.targetAmount, currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setContributingGoal(null)}
                  className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleContribute} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setContribMode("ADD")}
                    className={`py-2 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                      contribMode === "ADD"
                        ? "bg-[#225447] border-[#225447] text-white"
                        : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                    }`}
                  >
                    + Add Savings
                  </button>
                  <button
                    type="button"
                    onClick={() => setContribMode("WITHDRAW")}
                    className={`py-2 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                      contribMode === "WITHDRAW"
                        ? "bg-[#E46458] border-[#E46458] text-white"
                        : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                    }`}
                  >
                    - Withdraw
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Quick Amount ({currency})
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {[500, 1000, 5000, 10000, 20000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setContribAmount(String(amt))}
                        className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer border ${
                          Number(contribAmount) === amt
                            ? "bg-[#2C6E7E] border-[#2C6E7E] text-white"
                            : "bg-[var(--surface-primary)]/85 text-[var(--text-heading)] border-[var(--border-subtle)]"
                        }`}
                      >
                        {formatMoney(amt, currency)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="Enter custom amount..."
                    value={contribAmount}
                    onChange={(e) => setContribAmount(e.target.value)}
                    className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={contribDate}
                      onChange={(e) => setContribDate(e.target.value)}
                      className="paper-input w-full rounded-2xl px-3.5 py-2 text-xs bg-[var(--surface-primary)]/90"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                      Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Dec paycheck"
                      value={contribNote}
                      onChange={(e) => setContribNote(e.target.value)}
                      className="paper-input w-full rounded-2xl px-3.5 py-2 text-xs bg-[var(--surface-primary)]/90"
                    />
                  </div>
                </div>

                {contribMode === "ADD" && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={contribLogTx}
                      onChange={(e) => setContribLogTx(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#225447]"
                    />
                    <span>Also record in this month&apos;s cashflow ledger</span>
                  </label>
                )}

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setContributingGoal(null)}
                    className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingContrib}
                    className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {savingContrib ? "Saving..." : contribMode === "ADD" ? "Add Savings" : "Withdraw"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* MODAL: ADD MONTHLY TRANSACTION */}
      {showTxModal && (() => {
        const cats =
          txType === "EXPENSE"
            ? EXPENSE_CATEGORIES
            : txType === "SAVING"
            ? SAVING_CATEGORIES
            : INCOME_CATEGORIES;
        const selectedGoal = goals.find((g) => g.id === txGoalId);
        const closeTx = () => {
          setShowTxGoalDropdown(false);
          setShowTxModal(false);
        };
        return (
          <Portal>
            <div
              className="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-xs p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeTx();
              }}
            >
              <div
                className="flex min-h-full items-center justify-center pt-10 pb-8"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeTx();
                }}
              >
                <div
                  className="paper-modal w-full max-w-md p-6 space-y-4 rounded-3xl border border-[var(--border-subtle)] shadow-2xl my-auto"
                  style={{
                    background:
                      "linear-gradient(155deg, var(--surface-primary) 0%, color-mix(in srgb, var(--surface-primary) 90%, #2C6E7E 10%) 55%, color-mix(in srgb, var(--surface-primary) 88%, #C87638 12%) 100%)",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (showTxGoalDropdown) setShowTxGoalDropdown(false);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-[var(--text-heading)]">
                        Record Budget Entry
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Log an expense, goal saving, or monthly income
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeTx}
                      className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--surface-primary)]/80 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateTransaction} className="space-y-3.5">
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { key: "EXPENSE", label: "Expense", color: "#E46458", defaultCat: "Food" },
                        { key: "SAVING", label: "Saving", color: "#2C6E7E", defaultCat: "Savings" },
                        { key: "INCOME", label: "Income", color: "#4A7C51", defaultCat: "Salary" },
                      ].map((t) => {
                        const active = txType === t.key;
                        return (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => {
                              setTxType(t.key as BudgetEntryType);
                              setTxCategory(t.defaultCat);
                            }}
                            style={
                              active
                                ? { backgroundColor: t.color, color: "#FFFFFF", borderColor: t.color }
                                : undefined
                            }
                            className={`py-2 rounded-2xl text-xs font-bold cursor-pointer border transition-all ${
                              active
                                ? "shadow-xs"
                                : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Description *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={
                          txType === "EXPENSE"
                            ? "e.g. Groceries, AWS bill, Coffee"
                            : txType === "SAVING"
                            ? "e.g. Monthly transfer for Mac"
                            : "e.g. Monthly Salary"
                        }
                        value={txTitle}
                        onChange={(e) => setTxTitle(e.target.value)}
                        className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                        autoFocus
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Amount ({currency}) *
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          step="any"
                          placeholder="e.g. 1200"
                          value={txAmount}
                          onChange={(e) => setTxAmount(e.target.value)}
                          className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Date
                        </label>
                        <input
                          type="date"
                          value={txDate}
                          onChange={(e) => setTxDate(e.target.value)}
                          className="paper-input w-full rounded-2xl px-3.5 py-2.5 text-xs bg-[var(--surface-primary)]/90"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                        Category
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {cats.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setTxCategory(c)}
                            className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                              txCategory === c
                                ? "bg-[#225447] border-[#225447] text-white"
                                : "bg-[var(--surface-primary)]/80 text-[var(--text-secondary)] border-[var(--border-subtle)]"
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    {txType === "SAVING" && goals.length > 0 && (
                      <div className="relative" onClick={(e) => e.stopPropagation()}>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                          Add to Savings Goal (Optional)
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowTxGoalDropdown((p) => !p)}
                          className="paper-input w-full rounded-2xl px-4 py-2.5 text-sm bg-[var(--surface-primary)]/90 font-semibold text-[var(--text-heading)] flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="truncate">
                            {selectedGoal ? selectedGoal.title : "General Savings (No specific goal)"}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                              showTxGoalDropdown ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {showTxGoalDropdown && (
                          <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] shadow-xl max-h-44 overflow-y-auto py-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTxGoalId("");
                                setShowTxGoalDropdown(false);
                              }}
                              className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                                txGoalId === ""
                                  ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)]"
                              }`}
                            >
                              <span>General Savings (No specific goal)</span>
                              {txGoalId === "" && <Check className="h-3.5 w-3.5" />}
                            </button>
                            {goals.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => {
                                  setTxGoalId(g.id);
                                  setShowTxGoalDropdown(false);
                                }}
                                className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                                  txGoalId === g.id
                                    ? "bg-[#225447]/12 text-[#225447] dark:text-[#82C9B5]"
                                    : "text-[var(--text-heading)] hover:bg-[var(--surface-secondary)]"
                                }`}
                              >
                                <span className="truncate">{g.title}</span>
                                {txGoalId === g.id && <Check className="h-3.5 w-3.5" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={closeTx}
                        className="paper-btn-secondary rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingTx}
                        className="paper-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {savingTx ? "Saving..." : "Save Entry"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Portal>
        );
      })()}
    </div>
  );
};

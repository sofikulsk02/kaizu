"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import {
  getActivityMap,
  recordTodayActivity,
  resetActivityHistory,
  computeStreakStats,
  getLocalDateString,
  ActivityStats,
} from "../lib/activityStorage";
import { Flame, Zap, Calendar } from "lucide-react";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

interface CellInfo {
  dateStr: string;
  dateObj: Date;
  count: number;
  level: number;
  formattedDate: string;
}

interface WeekInfo {
  weekIndex: number;
  days: (CellInfo | null)[];
  monthLabel?: string;
}

interface ActivityHeatmapProps {
  userId?: string;
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ userId }) => {
  const [activityMap, setActivityMap] = useState<Record<string, number>>({});
  const [stats, setStats] = useState<ActivityStats>({
    totalActiveDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalActivities: 0,
  });
  const [hoveredCell, setHoveredCell] = useState<CellInfo | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Record today's visit automatically on mount for this specific user
    const updatedMap = recordTodayActivity(1, userId);
    setActivityMap(updatedMap);
    setStats(computeStreakStats(updatedMap));
  }, [userId]);

  const handleResetHistory = () => {
    const freshMap = resetActivityHistory(userId);
    setActivityMap(freshMap);
    setStats(computeStreakStats(freshMap));
  };

  const todayInfo = useMemo(() => {
    const today = new Date();
    const dateStr = getLocalDateString(today);
    const count = activityMap[dateStr] || 0;
    const formattedDate = today.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return { count, formattedDate };
  }, [activityMap]);

  // Generate 52 weeks of days ending at the end of the current week (Saturday)
  const { weeks, monthHeaders } = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sun, 6 = Sat

    // Calculate end date (Saturday of current week)
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + (6 - dayOfWeek));

    // Calculate start date (52 weeks ago, starting on Sunday)
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - (52 * 7 - 1));

    const weeksList: WeekInfo[] = [];
    const monthLabelsList: { colIndex: number; label: string }[] = [];

    let currDate = new Date(startDate);

    for (let w = 0; w < 52; w++) {
      const daysInWeek: (CellInfo | null)[] = [];
      let monthStartingInThisWeek: string | null = null;

      for (let d = 0; d < 7; d++) {
        const dateStr = getLocalDateString(currDate);
        const count = activityMap[dateStr] || 0;

        let level = 0;
        if (count >= 4) level = 4;
        else if (count === 3) level = 3;
        else if (count === 2) level = 2;
        else if (count === 1) level = 1;

        // If the 1st of the month falls on this day, note it for this column
        if (currDate.getDate() === 1) {
          monthStartingInThisWeek = MONTH_NAMES[currDate.getMonth()];
        }

        const formattedDate = currDate.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        });

        // Only include dates up to today or end of week
        daysInWeek.push({
          dateStr,
          dateObj: new Date(currDate),
          count,
          level,
          formattedDate,
        });

        currDate.setDate(currDate.getDate() + 1);
      }

      if (monthStartingInThisWeek) {
        const lastHeader = monthLabelsList[monthLabelsList.length - 1];
        if (!lastHeader || w - lastHeader.colIndex >= 2) {
          monthLabelsList.push({ colIndex: w, label: monthStartingInThisWeek });
        }
      }

      weeksList.push({
        weekIndex: w,
        days: daysInWeek,
      });
    }

    // If first label is >= 3 columns away, label week 0 with its starting month
    if (monthLabelsList.length > 0 && monthLabelsList[0].colIndex >= 3) {
      const firstWeekMonth = weeksList[0]?.days[0]?.dateObj.getMonth() ?? 0;
      monthLabelsList.unshift({ colIndex: 0, label: MONTH_NAMES[firstWeekMonth] });
    }

    return { weeks: weeksList, monthHeaders: monthLabelsList };
  }, [activityMap]);

  // Auto-scroll to show recent/today activity by default on mount/load
  useEffect(() => {
    const scrollToLatest = () => {
      if (scrollRef.current) {
        scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
      }
    };
    scrollToLatest();
    const timer = setTimeout(scrollToLatest, 150);
    return () => clearTimeout(timer);
  }, [weeks]);

  return (
    <div className="paper-card relative overflow-hidden p-3.5 sm:p-5 space-y-3">
      {/* Top Header & Inline Streak Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base font-black text-[var(--text-heading)] sm:text-lg">
            Consistency & Activity
          </h2>
        </div>

        <div className="inline-flex flex-wrap items-center gap-2 sm:gap-3 rounded-2xl sm:rounded-full bg-[var(--surface-primary)]/75 px-3 py-1.5 text-[11px] sm:text-xs font-bold self-start md:self-auto">
          <span className="inline-flex items-center gap-1 text-[var(--crimson)]">
            <Flame className="h-3.5 w-3.5" />
            <span>{stats.currentStreak}d streak</span>
          </span>
          <span className="text-[var(--border-strong)]">·</span>
          <span className="inline-flex items-center gap-1 text-[var(--text-heading)]">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            <span>{stats.longestStreak}d best</span>
          </span>
          <span className="text-[var(--border-strong)]">·</span>
          <span className="inline-flex items-center gap-1 text-[var(--forest-green)]">
            <Calendar className="h-3.5 w-3.5" />
            <span>{stats.totalActiveDays} active</span>
          </span>
        </div>
      </div>

      {/* Grid + Right Reeds Row */}
      <div className="relative pt-0.5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 lg:gap-6">
        <div className="min-w-0 flex-1 w-full max-w-full">
          {/* Tooltip Header / Dynamic Indicator */}
        <div className="min-h-[26px] flex items-center justify-between text-xs mb-1.5 gap-2">
          <div className="font-bold text-[var(--text-heading)] transition-all flex-1 min-w-0">
            {hoveredCell ? (
              <span className="inline-flex items-center flex-wrap gap-1.5">
                <span className="bg-[var(--pale-sage)] px-2 py-0.5 text-[11px] text-[var(--forest-green)] font-extrabold rounded">
                  {hoveredCell.count > 0 ? `${hoveredCell.count} ${hoveredCell.count === 1 ? "activity" : "activities"}` : "No activity"}
                </span>
                <span className="text-[var(--text-muted)] text-[11px] font-semibold">{hoveredCell.formattedDate}</span>
              </span>
            ) : (
              <span className="inline-flex items-center flex-wrap gap-1.5">
                <span className="bg-[var(--pale-sage)] px-2 py-0.5 text-[11px] text-[var(--forest-green)] font-extrabold rounded">
                  Today: {todayInfo.count > 0 ? `${todayInfo.count} ${todayInfo.count === 1 ? "activity" : "activities"}` : "No activity"}
                </span>
                <span className="text-[var(--text-muted)] text-[11px] font-semibold">{todayInfo.formattedDate}</span>
              </span>
            )}
          </div>

        </div>

        {/* Scrollable Heatmap Table */}
        <div
          ref={scrollRef}
          className="overflow-x-auto pb-2 custom-scrollbar rounded-md"
        >
          <div className="inline-block min-w-max pr-1">
            {/* Month Labels Header Row — full visible 3-letter labels like GitHub */}
            <div className="flex text-[10px] font-bold text-[var(--text-muted)] mb-1 pl-8 select-none h-4 relative">
              {weeks.map((w, i) => {
                const header = monthHeaders.find((m) => m.colIndex === i);
                return (
                  <div key={i} className="w-[15px] shrink-0 text-left relative">
                    {header ? (
                      <span className="absolute left-0 top-0 whitespace-nowrap overflow-visible">
                        {header.label}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Grid Body with Day Labels on Left */}
            <div className="flex">
              {/* Day Labels Column */}
              <div className="flex flex-col justify-between text-[10px] font-bold text-[var(--text-muted)] pr-2 select-none h-[98px] shrink-0">
                <span className="h-[12px] leading-[12px]"></span>
                <span className="h-[12px] leading-[12px]">Mon</span>
                <span className="h-[12px] leading-[12px]"></span>
                <span className="h-[12px] leading-[12px]">Wed</span>
                <span className="h-[12px] leading-[12px]"></span>
                <span className="h-[12px] leading-[12px]">Fri</span>
                <span className="h-[12px] leading-[12px]"></span>
              </div>

              {/* 52 Columns of 7 Days */}
              <div className="flex space-x-[3px]">
                {weeks.map((week) => (
                  <div key={week.weekIndex} className="flex flex-col space-y-[3px]">
                    {week.days.map((cell, dayIdx) => {
                      if (!cell) return <div key={dayIdx} className="w-[12px] h-[12px]" />;
                      const isSelected = hoveredCell?.dateStr === cell.dateStr;
                      return (
                        <div
                          key={cell.dateStr}
                          onClick={() => setHoveredCell(cell)}
                          onMouseEnter={() => setHoveredCell(cell)}
                          onMouseLeave={() => setHoveredCell(null)}
                          className={`activity-cell activity-level-${cell.level} cursor-pointer transition-all ${
                            isSelected ? "ring-2 ring-[var(--crimson)] scale-125 z-10" : ""
                          }`}
                          title={`${cell.count > 0 ? `${cell.count} activities` : "No activity"} on ${cell.formattedDate}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        </div>

        {/* Twin reeds (second horizontally flipped) filling the open right space */}
        <div className="hidden lg:flex flex-1 items-end justify-center -mb-3">
          <img
            src="/trees/reeds-grass.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none h-40 w-auto object-contain opacity-85"
          />
          <img
            src="/trees/reeds-grass.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none h-36 w-auto object-contain -ml-6 -scale-x-100 opacity-75"
          />
        </div>
      </div>

      {/* Full-Width Bottom Legend Bar */}
      <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2 text-xs font-semibold text-[var(--text-muted)]">
        <span>Less</span>
        <div className="flex items-center space-x-1">
          <div className="activity-cell activity-level-0" title="No activity" />
          <div className="activity-cell activity-level-1" title="Low activity" />
          <div className="activity-cell activity-level-2" title="Medium activity" />
          <div className="activity-cell activity-level-3" title="High activity" />
          <div className="activity-cell activity-level-4" title="Maximum activity" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
};

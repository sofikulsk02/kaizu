"use client";

import React from "react";
import {
  NavDashboardSvg,
  NavDailyTasksSvg,
  NavSubjectsSvg,
  NavGoalsSvg,
  NavProjectsSvg,
  NavThoughtsSvg,
  NavSecuritySvg,
  NavBudgetSvg,
  NavBucketListSvg,
  NavActivitySvg,
  NavSettingsSvg,
} from "./QuietIcons";

interface SidebarProps {
  isOpen: boolean;
  onToggleSidebar: () => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggleSidebar,
  activeTab,
  onSelectTab,
}) => {
  const navItems = [
    { id: "dashboard", label: "Dashboard", Icon: NavDashboardSvg },
    { id: "daily-tasks", label: "Daily Tasks", Icon: NavDailyTasksSvg },
    { id: "subjects", label: "Subjects", Icon: NavSubjectsSvg },
    { id: "goals", label: "Goals", Icon: NavGoalsSvg },
    { id: "projects", label: "Projects", Icon: NavProjectsSvg },
    { id: "thoughts", label: "Thoughts", Icon: NavThoughtsSvg },
    { id: "security", label: "Security", Icon: NavSecuritySvg },
    { id: "budget", label: "Budget", Icon: NavBudgetSvg },
    { id: "bucket-list", label: "Bucket List", Icon: NavBucketListSvg },
    { id: "activity", label: "Activity", Icon: NavActivitySvg },
    { id: "settings", label: "Settings", Icon: NavSettingsSvg },
  ];

  const handleNavClick = (tabId: string) => {
    onSelectTab(tabId);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      onToggleSidebar();
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/30 backdrop-blur-[2px] md:hidden transition-opacity"
          onClick={onToggleSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed left-0 top-14 sm:top-16 bottom-0 z-20 overflow-y-auto transition-all duration-300 ease-in-out border-r border-[var(--border-default)] bg-[var(--sidebar-bg)]/95 backdrop-blur-sm ${
          isOpen
            ? "w-60 p-4 sm:p-5 opacity-100 translate-x-0"
            : "w-60 p-4 sm:p-5 -translate-x-full md:w-0 md:p-0 md:translate-x-0 md:opacity-0 md:overflow-hidden md:pointer-events-none md:border-r-0"
        }`}
      >
        <div className="flex items-center justify-between mb-3 px-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--sidebar-text)] opacity-75">
            Workspace
          </span>
        </div>

        <nav className="flex flex-col space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const ItemIcon = item.Icon;

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-sm transition-all duration-150 whitespace-nowrap cursor-pointer select-none active:scale-[0.98] ${
                  isActive
                    ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-text)] font-bold shadow-2xs"
                    : "text-[var(--sidebar-text)] hover:bg-[var(--sidebar-active-bg)]/45 hover:text-[var(--sidebar-active-text)] font-medium"
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0 ${
                      isActive
                        ? "bg-[var(--surface-primary)] text-[var(--crimson)] shadow-2xs"
                        : "text-[var(--sidebar-text)] opacity-80 group-hover:opacity-100 group-hover:text-[var(--sidebar-active-text)]"
                    }`}
                  >
                    <ItemIcon className="h-4 w-4" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </div>
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

"use client";

import React from "react";
import { PanelLeftClose, PanelLeft } from "lucide-react";
import { PineBrandSvg } from "./QuietIcons";

interface NavbarProps {
  activeUser: { id: string; name: string; email: string };
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenQuickAdd?: () => void;
  onSelectTab: (tab: string) => void;
  onToggleSettings?: () => void;
  isSettingsOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeUser,
  isSidebarOpen,
  onToggleSidebar,
  onSelectTab,
  onToggleSettings,
  isSettingsOpen = false,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex h-14 sm:h-16 items-center justify-between px-2.5 sm:px-5 lg:px-6 bg-[var(--bg-main)]/85 backdrop-blur-md transition-colors border-b border-[var(--border-default)]">
      <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0">
        {/* Sidebar Toggle */}
        <button
          onClick={onToggleSidebar}
          title={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
          aria-label={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
          className="flex h-9 w-9 items-center justify-center rounded-full text-sm text-[var(--text-heading)] transition shrink-0 paper-btn-secondary cursor-pointer active:scale-95"
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.7} />
          ) : (
            <PanelLeft className="h-4 w-4" strokeWidth={1.7} />
          )}
        </button>

        {/* Minimal Pine Brand Mark */}
        <div
          onClick={() => onSelectTab("dashboard")}
          className="flex cursor-pointer items-center space-x-2.5 transition hover:opacity-85 min-w-0"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-primary)] text-[var(--forest-green)] border border-[var(--border-default)] shadow-2xs shrink-0 select-none">
            <PineBrandSvg className="h-5 w-5" />
          </div>
          <div className="flex items-center min-w-0">
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--text-heading)] leading-none">
              Kaizu
            </span>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        <button
          onClick={onToggleSettings || (() => onSelectTab("settings"))}
          title={isSettingsOpen ? "Close Settings" : `${activeUser.name} - Settings & Appearance`}
          aria-label="Settings and Profile"
          className="group flex items-center space-x-2.5 cursor-pointer focus:outline-none"
        >
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-full bg-[var(--forest-green)] text-white font-bold text-sm shadow-2xs shrink-0 select-none transition-all active:scale-95 ${
              isSettingsOpen
                ? "ring-2 ring-[var(--crimson)] ring-offset-2 ring-offset-[var(--bg-main)] scale-105"
                : "group-hover:ring-2 group-hover:ring-[var(--forest-green)]/40 group-hover:ring-offset-2 group-hover:ring-offset-[var(--bg-main)]"
            }`}
          >
            {activeUser.name ? activeUser.name.charAt(0).toUpperCase() : "R"}
          </div>
          <span className="hidden sm:inline font-semibold text-xs max-w-[120px] truncate text-[var(--text-heading)] group-hover:text-[var(--forest-green)] transition-colors select-none">
            {activeUser.name}
          </span>
        </button>
      </div>
    </header>
  );
};

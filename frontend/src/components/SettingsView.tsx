"use client";

import React, { useState, useEffect } from "react";
import { clearAuth, getJwtToken, Api, User } from "../lib/api";
import { THEMES, getActiveThemeId, applyTheme } from "../lib/theme";
import { Sun, Moon, Check, Globe } from "lucide-react";

interface SettingsViewProps {
  onUserChanged: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onUserChanged }) => {
  const jwtToken = getJwtToken();

  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<string>("quiet-mist");

  useEffect(() => {
    setSelectedThemeId(getActiveThemeId());
    Api.getMe()
      .then((u) => setActiveUser(u))
      .catch(() => setActiveUser(null));
  }, [jwtToken]);

  const handleSelectTheme = (themeId: string) => {
    setSelectedThemeId(themeId);
    applyTheme(themeId);
  };

  const handleGoogleLogin = async () => {
    setLoadingGoogle(true);
    try {
      const res = await Api.getGoogleAuthUrl();
      if (res.url) {
        window.location.href = res.url;
      }
    } catch (err: any) {
      alert(err.message || "Failed to initiate Google Login.");
      setLoadingGoogle(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    onUserChanged();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-black text-[var(--text-heading)] sm:text-3xl">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Minimal workspace appearance and account session.
        </p>
      </div>

      {/* Minimal 2-mode Appearance Switcher */}
      <div className="paper-card p-6 space-y-4 border border-[var(--border-default)]">
        <div>
          <h2 className="text-base font-extrabold text-[var(--text-heading)]">Appearance</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Switch between daytime Light Mist and nighttime Soft Dark Pine.
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {THEMES.map((theme) => {
            const isSelected = selectedThemeId === theme.id;
            const Icon = theme.category === "dark" ? Moon : Sun;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectTheme(theme.id)}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelected
                    ? "bg-[var(--surface-primary)] border-[var(--forest-green)] ring-2 ring-[var(--forest-green)]/25 shadow-sm"
                    : "bg-[var(--surface-secondary)] border-[var(--border-default)] hover:border-[var(--forest-green)]/50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10"
                      style={{ backgroundColor: theme.colors[1], color: theme.colors[0] }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[var(--text-heading)]">
                        {theme.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {theme.tagline}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pale-sage)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--forest-green)]">
                      <Check className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </div>

                {/* Swatch bar */}
                <div className="flex items-center space-x-1.5 pt-1">
                  {theme.colors.map((hex, i) => (
                    <span
                      key={i}
                      className="h-3.5 w-6 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                      title={`${theme.labels[i]}: ${hex}`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Account Section */}
      <div className="paper-card p-6 space-y-4 border border-[var(--border-default)]">
        <div className="flex items-center space-x-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-secondary)] text-[var(--text-heading)] border border-[var(--border-default)]">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[var(--text-heading)]">Account</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Protected single-owner Google OAuth session.
            </p>
          </div>
        </div>

        {activeUser && jwtToken ? (
          <div className="rounded-xl bg-[var(--surface-secondary)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[var(--border-default)]">
            <div className="flex items-center space-x-3.5">
              {activeUser.avatarUrl ? (
                <img
                  src={activeUser.avatarUrl}
                  alt={activeUser.name}
                  className="h-11 w-11 rounded-full border border-[var(--border-default)]"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--forest-green)] text-base font-bold text-white">
                  {activeUser.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="font-bold text-[var(--text-heading)] text-sm">
                  {activeUser.name}
                </div>
                <div className="text-xs text-[var(--text-muted)]">{activeUser.email}</div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="paper-btn-secondary px-4 py-2 text-xs font-bold text-red-600 border-red-200 hover:bg-red-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            onClick={handleGoogleLogin}
            disabled={loadingGoogle}
            className="paper-btn-primary px-5 py-2.5 text-xs font-bold cursor-pointer"
          >
            {loadingGoogle ? "Connecting..." : "Sign in with Google"}
          </button>
        )}
      </div>
    </div>
  );
};

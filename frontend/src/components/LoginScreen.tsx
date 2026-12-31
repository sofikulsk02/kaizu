"use client";

import React, { useState, useEffect } from "react";
import { Api, setActiveUserId, setJwtToken } from "../lib/api";
import { getActiveThemeId, applyTheme } from "../lib/theme";
import { ShieldAlert, Lock, ArrowRight } from "lucide-react";
import { PineBrandSvg, CozyCalmSvg, CozyNotebookSvg, CozyLeafSvg } from "./QuietIcons";

interface LoginScreenProps {
  onLoginSuccess: () => void;
  initialError?: string | null;
}

const OWNER_DEV_ACCOUNT = {
  id: "00000000-0000-0000-0000-000000000001",
  name: "Rajib Sk",
  email: "rajibsk563@gmail.com",
};

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  initialError = null,
}) => {
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingDev, setLoadingDev] = useState(false);
  const [authError, setAuthError] = useState<string | null>(initialError);

  useEffect(() => {
    const savedTheme = getActiveThemeId();
    applyTheme(savedTheme);
  }, []);

  useEffect(() => {
    if (initialError) {
      setAuthError(initialError);
    }
  }, [initialError]);

  const handleGoogleLogin = async () => {
    setLoadingGoogle(true);
    setAuthError(null);
    try {
      const res = await Api.getGoogleAuthUrl();
      if (res.url) {
        window.location.href = res.url;
      }
    } catch (err: any) {
      setAuthError(
        err.message ||
          "Failed to initiate Google Login. Make sure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are configured in backend .env"
      );
      setLoadingGoogle(false);
    }
  };

  const handleLocalDevLogin = async () => {
    setLoadingDev(true);
    setAuthError(null);
    try {
      const res = await Api.createDevUser(OWNER_DEV_ACCOUNT);
      if (res.token) {
        setJwtToken(res.token);
      }
      if (res.user?.id) {
        setActiveUserId(res.user.id);
      }
      onLoginSuccess();
    } catch (err: any) {
      setAuthError(err.message || "Access denied. This app is for personal use only.");
    } finally {
      setLoadingDev(false);
    }
  };

  const isLocalHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-b from-[var(--bg-gradient-top)] to-[var(--bg-gradient-bottom)] font-sans">
      {/* Cozy Watercolor Pine Forest Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-0 flex items-end justify-center overflow-hidden select-none opacity-85"
      >
        <img
          src="/trees/trees-forest-line.png"
          alt=""
          className="h-44 sm:h-60 w-auto max-w-none object-contain"
        />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 max-w-6xl w-full mx-auto">
        <div className="flex items-center space-x-2 text-[var(--text-heading)]">
          <PineBrandSvg className="h-5 w-5 text-[var(--forest-green)]" />
          <span className="text-sm font-extrabold tracking-tight">Kaizu</span>
        </div>

        <div className="inline-flex items-center space-x-1.5 rounded-full bg-[var(--surface-primary)]/85 border border-[var(--border-default)] px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
          <Lock className="h-3 w-3 text-[var(--forest-green)]" />
          <span>Personal Space</span>
        </div>
      </header>

      {/* Centered Calm Hero & Sign-in */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-24 sm:pb-32 pt-2">
        <div className="w-full max-w-lg text-center space-y-6">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--text-heading)] leading-[1.12]">
              Where Calm Meets
              <br />
              Consistent Focus.
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              A quiet personal sanctuary for daily tasks, learning subjects, long-term goals, thoughts, and encrypted credentials.
            </p>
          </div>

          {/* 3 Minimal Feature Callouts matching the reference layout */}
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-1">
            <div className="flex flex-col items-center space-y-1.5 px-2 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-primary)]/90 border border-[var(--border-default)] text-[var(--text-heading)]">
                <CozyCalmSvg className="h-4 w-4" />
              </div>
              <div className="text-[11px] font-bold text-[var(--text-heading)]">Daily Flow</div>
              <div className="text-[10px] text-[var(--text-muted)] leading-snug hidden sm:block">
                Plan tasks day by day
              </div>
            </div>

            <div className="flex flex-col items-center space-y-1.5 px-2 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-primary)]/90 border border-[var(--border-default)] text-[var(--text-heading)]">
                <CozyNotebookSvg className="h-4 w-4" />
              </div>
              <div className="text-[11px] font-bold text-[var(--text-heading)]">Deep Notes</div>
              <div className="text-[10px] text-[var(--text-muted)] leading-snug hidden sm:block">
                Subjects, goals & vault
              </div>
            </div>

            <div className="flex flex-col items-center space-y-1.5 px-2 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-primary)]/90 border border-[var(--border-default)] text-[var(--text-heading)]">
                <CozyLeafSvg className="h-4 w-4" />
              </div>
              <div className="text-[11px] font-bold text-[var(--text-heading)]">Gentle Pace</div>
              <div className="text-[10px] text-[var(--text-muted)] leading-snug hidden sm:block">
                A little better daily
              </div>
            </div>
          </div>

          {/* Auth Error Alert */}
          {authError && (
            <div className="max-w-sm mx-auto rounded-2xl border border-red-300 bg-red-50/95 px-4 py-3 text-left text-xs text-red-800 flex items-start space-x-2.5 shadow-xs">
              <ShieldAlert className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-red-900">Access Restricted</div>
                <p className="leading-relaxed">{authError}</p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              onClick={handleGoogleLogin}
              disabled={loadingGoogle}
              className="paper-btn-primary px-6 py-3 text-xs sm:text-sm flex items-center justify-center space-x-2.5 cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.26 21.3 7.37 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{loadingGoogle ? "Connecting..." : "Continue with Google"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {isLocalHost && (
              <button
                type="button"
                onClick={handleLocalDevLogin}
                disabled={loadingDev}
                className="paper-btn-secondary px-5 py-3 text-xs font-bold cursor-pointer"
              >
                {loadingDev ? "Signing in..." : "Local Owner Sign In"}
              </button>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 pb-4 text-center text-[11px] font-medium text-[var(--text-heading)]/70">
        Private personal workspace · Owner only
      </footer>
    </div>
  );
};

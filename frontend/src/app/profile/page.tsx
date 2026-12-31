"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Folder, Palette, LogOut, LogIn, ArrowRight, Check } from "lucide-react";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { useAuthStore } from "@/stores/authStore";
import { useBriefStore } from "@/stores/briefStore";
import { useThemeStore, THEMES } from "@/stores/themeStore";

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { projects } = useBriefStore();
  const { theme } = useThemeStore();

  const currentTheme = THEMES.find((t) => t.id === theme) || THEMES[0];
  const accountLabel = !user
    ? "GUEST SESSION"
    : user.email && !user.email.includes("demo")
      ? "GOOGLE ACCOUNT"
      : "DEMO ACCOUNT";

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <WorkspaceShell title="Profile">
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <div
            className="font-mono text-xs font-bold uppercase tracking-widest flex items-center gap-2"
            style={{ color: "var(--color-primary)" }}
          >
            <span>—</span>
            <span>Account Settings</span>
          </div>
          <h1 className="font-heading text-4xl font-black tracking-tight">Profile</h1>
          <p className="text-sm text-muted">
            Manage your identity, appearance, and local workspace.
          </p>
        </div>

        {/* Identity Banner Card */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 sm:p-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-5 relative z-10">
            <div
              className="w-16 h-16 rounded-full border-2 flex items-center justify-center shrink-0 bg-elevated"
              style={{
                borderColor: "var(--color-primary)",
                color: "var(--color-primary)",
              }}
            >
              <User className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h2 className="font-heading text-2xl font-black tracking-tight">
                {user?.display_name || "Guest"}
              </h2>
              <p className="text-sm text-muted">
                {user?.email || "Not signed in"}
              </p>
              <div className="flex items-center gap-2 pt-1 font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: "var(--color-primary)" }}
                />
                <span>{accountLabel}</span>
              </div>
            </div>
          </div>

          {/* Right Decorative Verified Mark */}
          <div className="hidden sm:flex items-center justify-center relative pr-4">
            <div
              className="w-12 h-12 rounded-xl border flex items-center justify-center bg-background/60"
              style={{
                borderColor: "var(--color-primary)",
                color: "var(--color-primary)",
              }}
            >
              <Check className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Workspace & Actions */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              <Folder className="w-3.5 h-3.5" />
              Saved Projects
            </div>
            <div className="font-heading text-3xl font-black">{projects.length}</div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline pt-1"
              style={{ color: "var(--color-primary)" }}
            >
              View projects <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              <Palette className="w-3.5 h-3.5" />
              Active Theme
            </div>
            <div className="font-heading text-2xl font-black">{currentTheme.name}</div>
            <Link
              href="/new"
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline pt-1"
              style={{ color: "var(--color-primary)" }}
            >
              New request <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
                Session
              </div>
              <p className="text-xs text-muted">
                {user
                  ? "Sign out of your current workspace session."
                  : "Sign in to sync and manage your workspace."}
              </p>
            </div>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-elevated px-4 py-2.5 text-xs font-bold text-foreground hover:opacity-90 transition-opacity"
              >
                <LogOut className="w-4 h-4" />
                Log out
              </button>
            ) : (
              <Link
                href="/login"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold hover:opacity-95 transition-opacity"
                style={{
                  backgroundColor: "var(--color-primary)",
                  color: "var(--color-on-primary)",
                }}
              >
                <LogIn className="w-4 h-4" />
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}

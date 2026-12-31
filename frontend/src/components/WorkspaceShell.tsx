"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import {
  ChevronDown,
  FolderOpen,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  X,
} from "lucide-react";
import { ThemeSelector } from "@/components/ThemeSelector";
import { SnowToggle } from "@/components/SnowToggle";
import { UnvagueLogo } from "@/components/UnvagueLogo";
import { auth } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import { useBriefStore } from "@/stores/briefStore";

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Home", href: "/", icon: Home },
      { label: "Projects", href: "/projects", icon: FolderOpen },
    ],
  },
];

export function WorkspaceShell({
  children,
  title: titleProp,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { projects, activeProjectId, analysis, loadProject } = useBriefStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("unvague-sidebar") === "collapsed");
  }, []);

  const title = titleProp
    ? titleProp
    : pathname === "/new"
      ? "New request"
      : pathname === "/projects"
        ? "Projects"
        : analysis?.project_title || "";
  const unresolvedCount = analysis ? analysis.unclear.length + analysis.missing.length : 0;
  const activeProject = projects.find((project) => project.id === activeProjectId);

  const toggleSidebar = () => {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem("unvague-sidebar", next ? "collapsed" : "expanded");
      return next;
    });
  };

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    logout();
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          aria-label="Close workspace navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-surface transition-all duration-200 ${
          collapsed ? "w-64 lg:w-[76px]" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-border ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 font-heading text-base font-black tracking-tight"
            title="UNVAGUE home"
          >
            <UnvagueLogo className="h-8 w-8 shrink-0" />
            {!collapsed && <span className="truncate">UNVAGUE</span>}
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-muted hover:bg-elevated lg:hidden"
            aria-label="Close workspace navigation"
          >
            <X size={16} />
          </button>
        </div>

        {!collapsed && projects.length > 0 && (
          <div className="border-b border-border px-4 py-4">
            <label
              htmlFor="active-brief"
              className="mb-2 block px-1 font-mono text-[10px] font-bold uppercase tracking-widest text-muted"
            >
              Active brief
            </label>
            <div className="relative">
              <select
                id="active-brief"
                value={activeProjectId ?? ""}
                onChange={(event) => {
                  const id = event.target.value;
                  if (!id) return;
                  loadProject(id);
                  router.push("/analysis");
                  setMobileOpen(false);
                }}
                className="h-10 w-full appearance-none rounded-lg border border-border bg-background pl-3 pr-8 text-xs font-semibold text-foreground outline-none focus:border-primary"
              >
                <option value="" disabled>
                  Choose a saved brief
                </option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              />
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-6 overflow-y-auto p-3" aria-label="Workspace navigation">
          {navigation.map((section) => (
            <div key={section.label} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 font-mono text-[9px] font-bold tracking-[0.16em] text-muted">
                  {section.label}
                </div>
              )}
              {section.items.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <div key={item.href}>
                    <div className="flex items-center">
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        className={`flex flex-1 h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                          active ? "text-foreground" : "text-muted hover:bg-elevated hover:text-foreground"
                        } ${collapsed ? "justify-center px-0" : ""}`}
                        style={
                          active
                            ? {
                                backgroundColor: "color-mix(in srgb, var(--color-primary) 14%, transparent)",
                                boxShadow: "inset 2px 0 0 var(--color-primary)",
                              }
                            : undefined
                        }
                      >
                        <Icon size={17} className={active ? "text-primary" : ""} />
                        {!collapsed && <span className="flex-1">{item.label}</span>}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      <div className={`min-h-screen min-w-0 transition-[padding] duration-200 ${collapsed ? "lg:pl-[76px]" : "lg:pl-64"}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-muted hover:bg-elevated hover:text-foreground lg:hidden"
              aria-label="Open workspace navigation"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <div className="truncate font-heading text-lg font-bold tracking-tight">{title}</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <SnowToggle />
            <ThemeSelector />
            {user && (
              <Link
                href="/profile"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: "var(--color-primary)",
                  color: "var(--color-on-primary)",
                }}
                title={`${user.display_name || user.email} — View profile`}
                aria-label={`${user.display_name || user.email} — View profile`}
              >
                <User size={15} />
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-elevated hover:text-foreground sm:px-3"
              title="Log out"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>
        <main className="min-h-[calc(100vh-4rem)]">{children}</main>
      </div>
    </div>
  );
}

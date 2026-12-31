"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Folder,
  FolderOpen,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { useBriefStore, type ProjectStatus } from "@/stores/briefStore";
import { useAuthStore } from "@/stores/authStore";

export default function ProjectsFolderPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { projects, loadProject, renameProject, updateProjectStatus, deleteProject } =
    useBriefStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [user, router]);

  if (!user) return null;

  const handleOpen = (id: string) => {
    loadProject(id);
    router.push("/analysis");
  };

  const startRename = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const saveRename = (id: string) => {
    if (editName.trim()) {
      renameProject(id, editName);
    }
    setEditingId(null);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <WorkspaceShell>
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest">
              <span
                className="px-2 py-0.5 border border-border inline-flex items-center gap-1"
                style={{
                  backgroundColor: "var(--color-primary)",
                  color: "var(--color-on-primary)",
                }}
              >
                <Folder className="w-3 h-3" /> Folder
              </span>
              <span className="text-muted">
                {projects.length} {projects.length === 1 ? "Project" : "Projects"}
              </span>
            </div>
            <h1 className="font-heading text-4xl sm:text-5xl font-black tracking-tight">
              Previous Projects
            </h1>
            <p className="text-sm sm:text-base text-muted max-w-2xl">
              Your saved client requests, AI analyses, and project briefs are stored here.
            </p>
          </div>

          <Link
            href="/new"
            className="neo-btn px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-on-primary)",
            }}
          >
            <Plus className="w-4 h-4" />
            New Project
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="neo-card p-12 text-center space-y-4">
            <FolderOpen className="w-10 h-10 mx-auto text-muted" />
            <h2 className="font-heading text-2xl font-black">No saved projects yet.</h2>
            <p className="text-sm text-muted max-w-md mx-auto">
              Create your first project brief to store the client request and its AI analysis here.
            </p>
            <Link
              href="/new"
              className="neo-btn px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-on-primary)",
              }}
            >
              <Plus className="w-4 h-4" />
              Create First Project
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => {
              const status: ProjectStatus = project.status ?? "active";
              const isEditing = editingId === project.id;

              const statusStyles: Record<ProjectStatus, string> = {
                active: "bg-confirmed text-foreground",
                in_review: "bg-unclear text-foreground",
                on_hold: "bg-missing text-foreground",
                completed: "bg-elevated text-foreground",
                archived: "bg-elevated text-muted",
              };

              const confirmedCount = project.analysis.confirmed.length;
              const unclearCount = project.analysis.unclear.length;
              const missingCount = project.analysis.missing.length;
              const totalCount = Math.max(1, confirmedCount + unclearCount + missingCount);

              return (
                <motion.div
                  key={project.id}
                  whileHover={{ y: -8, scale: 1.03 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  onClick={() => {
                    if (!isEditing) handleOpen(project.id);
                  }}
                  className="rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between gap-5 transition-colors hover:border-white/25 hover:shadow-xl cursor-pointer"
                >
                  <div className="space-y-4">
                    {/* Top row: Folder icon + Actions */}
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="w-9 h-9 rounded-xl border border-border bg-elevated flex items-center justify-center shrink-0"
                        style={{ color: "var(--color-primary)" }}
                      >
                        <FolderOpen className="w-4 h-4" />
                      </div>

                      {!isEditing && (
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            aria-label="Project status"
                            value={status}
                            onChange={(e) =>
                              updateProjectStatus(project.id, e.target.value as ProjectStatus)
                            }
                            className={`font-mono text-[10px] font-bold uppercase px-2 py-1 rounded-md border border-border cursor-pointer focus:outline-none ${statusStyles[status]}`}
                          >
                            <option value="active">Active</option>
                            <option value="in_review">In Review</option>
                            <option value="on_hold">On Hold</option>
                            <option value="completed">Completed</option>
                            <option value="archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => startRename(project.id, project.name)}
                            className="w-8 h-8 rounded-lg border border-border bg-elevated flex items-center justify-center text-muted hover:text-foreground transition-colors"
                            title="Rename project"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProject(project.id)}
                            className="w-8 h-8 rounded-lg border border-border bg-elevated flex items-center justify-center text-muted hover:text-rose-400 transition-colors"
                            title="Delete project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Title & Request Preview */}
                    <div className="space-y-2">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveRename(project.id);
                              if (e.key === "Escape") setEditingId(null);
                            }}
                            autoFocus
                            className="w-full rounded-lg border border-border bg-background px-2.5 py-1 text-sm font-bold focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => saveRename(project.id)}
                            className="p-1.5 rounded-lg border border-border bg-elevated"
                            title="Save name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg border border-border bg-elevated"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <h3
                          className="font-heading font-bold text-lg leading-snug line-clamp-2"
                          title={project.name}
                        >
                          {project.name}
                        </h3>
                      )}

                      <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                        {project.originalRequest}
                      </p>
                    </div>

                    {/* Segmented Progress Bar + Counts */}
                    <div className="space-y-2 pt-1">
                      <div className="flex h-1.5 w-full gap-1 overflow-hidden rounded-full bg-elevated">
                        {confirmedCount > 0 && (
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${(confirmedCount / totalCount) * 100}%` }}
                          />
                        )}
                        {unclearCount > 0 && (
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${(unclearCount / totalCount) * 100}%` }}
                          />
                        )}
                        {missingCount > 0 && (
                          <div
                            className="h-full rounded-full bg-rose-400"
                            style={{ width: `${(missingCount / totalCount) * 100}%` }}
                          />
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                        <span>
                          <strong className="text-emerald-400">{confirmedCount}</strong> Confirmed
                        </span>
                        <span>
                          <strong className="text-amber-400">{unclearCount}</strong> Unclear
                        </span>
                        <span>
                          <strong className="text-rose-400">{missingCount}</strong> Missing
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Date + Open */}
                  <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDate(project.createdAt || project.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpen(project.id)}
                      className="rounded-xl border border-border bg-elevated px-3.5 py-1.5 text-xs font-bold text-foreground inline-flex items-center gap-1 hover:opacity-90 transition-opacity"
                    >
                      Open <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
    </WorkspaceShell>
  );
}

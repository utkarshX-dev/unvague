"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
import { BriefHeader } from "@/components/BriefHeader";
import { useBriefStore } from "@/stores/briefStore";
import { useAuthStore } from "@/stores/authStore";

export default function ProjectsFolderPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { projects, activeProjectId, loadProject, renameProject, deleteProject } =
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
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <BriefHeader />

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
              const isActive = project.id === activeProjectId;
              const isEditing = editingId === project.id;

              return (
                <div
                  key={project.id}
                  className="neo-card flex flex-col justify-between bg-surface"
                >
                  <div>
                    <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <FolderOpen className="w-4 h-4 shrink-0 text-muted" />
                        {isEditing ? (
                          <div className="flex items-center gap-1 flex-1 min-w-0">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveRename(project.id);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              autoFocus
                              className="w-full border border-border bg-background px-2 py-0.5 text-xs font-bold focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveRename(project.id)}
                              className="p-1 hover:bg-background border border-border"
                              title="Save name"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 hover:bg-background border border-border"
                              title="Cancel"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <h3
                            className="font-heading font-black text-base truncate"
                            title={project.name}
                          >
                            {project.name}
                          </h3>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex items-center gap-1 shrink-0">
                          {isActive && (
                            <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 border border-border bg-confirmed">
                              Active
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => startRename(project.id, project.name)}
                            className="p-1.5 hover:bg-background border border-transparent hover:border-border"
                            title="Rename project"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProject(project.id)}
                            className="p-1.5 hover:bg-missing border border-transparent hover:border-border"
                            title="Delete project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="p-5 space-y-4">
                      <p className="text-xs text-muted line-clamp-3 leading-relaxed">
                        {project.originalRequest}
                      </p>

                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px] font-bold uppercase">
                        <span className="px-2 py-0.5 border border-border bg-confirmed">
                          {project.analysis.confirmed.length} Confirmed
                        </span>
                        <span className="px-2 py-0.5 border border-border bg-unclear">
                          {project.analysis.unclear.length} Unclear
                        </span>
                        <span className="px-2 py-0.5 border border-border bg-missing">
                          {project.analysis.missing.length} Missing
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-border flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-muted inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(project.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpen(project.id)}
                      className="neo-btn px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                      style={{
                        backgroundColor: "var(--color-primary)",
                        color: "var(--color-on-primary)",
                      }}
                    >
                      Open <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

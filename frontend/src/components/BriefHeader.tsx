"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { ArrowUpRight, Folder, LogOut } from "lucide-react";
import { ThemeSelector } from "./ThemeSelector";
import { UnvagueLogo } from "./UnvagueLogo";
import { useAuthStore } from "@/stores/authStore";
import { auth } from "@/lib/firebase";

export function BriefHeader() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    logout();
    router.push("/login");
  };

  return (
    <header className="border-b-2 border-border bg-surface px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-40">
      <Link href="/" className="flex items-center gap-2 font-heading font-black text-xl tracking-tight">
        <UnvagueLogo className="w-8 h-8" />
        <span>UNVAGUE.</span>
      </Link>

      <div className="flex items-center gap-3 sm:gap-4">
        <span className="hidden md:inline font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
          AI Project Scoping
        </span>
        <ThemeSelector />
        {user ? (
          <>
            <Link
              href="/projects"
              className="neo-btn bg-surface px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Folder className="w-3.5 h-3.5" />
              <span>Projects</span>
            </Link>
            <Link
              href="/new"
              className="neo-btn bg-surface px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
            >
              New brief <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="neo-btn bg-surface px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
              title={`Signed in as ${user.email}`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="neo-btn px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
            style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
          >
            Sign In <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </header>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithPopup } from "firebase/auth";
import { ShieldCheck, Loader2, AlertTriangle, UserCheck } from "lucide-react";
import { BriefHeader } from "@/components/BriefHeader";
import { auth, googleProvider, isFirebaseClientConfigured } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuthStore();
  const [email, setEmail] = useState("demo@unvague.dev");
  const [password, setPassword] = useState("demo1234");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    if (!isFirebaseClientConfigured || !auth) {
      setError("Firebase Client SDK is not configured in frontend/.env.local.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const token = await cred.user.getIdToken();
      const res = await fetch(`${API_BASE}/auth/session`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail?.message || "Backend session verification failed.");
      }
      const data = await res.json();
      setUser({
        id: data.user.id,
        email: data.user.email,
        display_name: data.user.display_name,
        photo_url: data.user.photo_url,
        is_demo: false,
      });
      router.push("/projects");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/auth/demo-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail?.message || "Demo login failed.");
      }
      const data = await res.json();
      setUser({
        id: data.user.id,
        email: data.user.email,
        display_name: data.user.display_name,
        is_demo: true,
      });
      router.push("/projects");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <BriefHeader />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md neo-card p-8 space-y-6">
          <div className="space-y-1 border-b-2 border-border pb-4">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
              Authentication Required
            </div>
            <h1 className="font-heading text-3xl font-black tracking-tight">
              Sign in to UNVAGUE.
            </h1>
          </div>

          {error && (
            <div className="border-2 border-border bg-missing p-3 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full neo-btn py-3 px-4 text-sm font-bold inline-flex items-center justify-center gap-2"
            style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            Continue with Google
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border" />
            <span className="px-3 font-mono text-[10px] font-bold uppercase text-muted">
              Or Demo Credentials (MongoDB)
            </span>
            <div className="flex-grow border-t border-border" />
          </div>

          <form onSubmit={handleDemoLogin} className="space-y-3">
            <div className="space-y-1">
              <label className="font-mono text-[10px] font-bold uppercase">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-2 border-border bg-surface px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-mono text-[10px] font-bold uppercase">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border-2 border-border bg-surface px-3 py-2 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full neo-btn bg-surface py-2.5 px-4 text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" /> Sign in with Demo Account
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

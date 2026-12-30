import { BriefHeader } from "@/components/BriefHeader";
import { Footer } from "@/components/Footer";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <BriefHeader />
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-14 space-y-6">
        <div className="border-b-2 border-border pb-4 space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
            Legal &amp; Trust
          </div>
          <h1 className="font-heading text-4xl font-black tracking-tight">Terms of Service</h1>
        </div>
        <div className="neo-card p-6 space-y-4 text-sm leading-relaxed">
          <p>
            UNVAGUE generates draft project scope documents. All AI-extracted requirements,
            deliverables, and client questions require human review and client confirmation before
            development begins.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

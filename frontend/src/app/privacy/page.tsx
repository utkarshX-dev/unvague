import { BriefHeader } from "@/components/BriefHeader";
import { Footer } from "@/components/Footer";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <BriefHeader />
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-14 space-y-6">
        <div className="border-b-2 border-border pb-4 space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
            Legal &amp; Trust
          </div>
          <h1 className="font-heading text-4xl font-black tracking-tight">Privacy Policy</h1>
        </div>
        <div className="neo-card p-6 space-y-4 text-sm leading-relaxed">
          <p>
            UNVAGUE processes client requests solely to extract structured requirements, detect
            ambiguity, and generate editable project briefs.
          </p>
          <h2 id="ai-ethics" className="font-heading text-lg font-bold pt-2">
            AI &amp; Evidence Policy
          </h2>
          <p>
            We never fabricate client requirements or source quotations. Confirmed findings are
            validated deterministically against your original request text, and unresolved items are
            marked &ldquo;To be confirmed.&rdquo;
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

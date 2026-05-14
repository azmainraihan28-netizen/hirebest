import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowLeft } from "lucide-react";
import hirebestIcon from "@/assets/hirebest-icon.png";

export const Route = createFileRoute("/privacy-policy")({
  component: PrivacyPolicy,
  head: () => ({
    meta: [
      { title: "Privacy Policy — HireBest" },
      { name: "description", content: "How HireBest collects, uses, and protects your data and the candidate information you upload." },
      { property: "og:title", content: "Privacy Policy — HireBest" },
      { property: "og:description", content: "How HireBest handles your data." },
      { property: "og:url", content: "https://hirebest.online/privacy-policy" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/privacy-policy" }],
  }),
});

function PrivacyPolicy() {
  return <LegalLayout title="Privacy Policy" updated="May 9, 2026">
    <p>We comply with GDPR (EU) and CCPA (California) — users in those regions may request data access or deletion via <a href="mailto:privacy@hirebest.app">privacy@hirebest.app</a>.</p>
    <p>This Privacy Policy explains how HireBest ("we", "us", "our") collects, uses, and protects information when you use our AI-powered CV screening service.</p>

    <h2>1. Information we collect</h2>
    <ul>
      <li><strong>Account data:</strong> name, email, password hash, and company name when you sign up.</li>
      <li><strong>Job descriptions and candidate CVs</strong> that you or your team upload.</li>
      <li><strong>Usage data:</strong> pages viewed, screenings run, browser type, IP address, and device identifiers.</li>
      <li><strong>Billing data:</strong> if you purchase a plan, we collect billing contact details. We do not store full card numbers.</li>
    </ul>

    <h2>2. How we use information</h2>
    <ul>
      <li>To run AI screening and produce match scores, categories, and reasoning.</li>
      <li>To operate, secure, and improve the service.</li>
      <li>To contact you about your account, support requests, and billing.</li>
      <li>To comply with legal obligations.</li>
    </ul>

    <h2>3. Candidate data</h2>
    <p>You are the controller of any CVs and candidate data you upload; HireBest acts as a processor on your behalf. You confirm you have a lawful basis (such as candidate consent or legitimate interest) to process this data and to share it with us. We retain candidate data only as long as needed to provide the service or as you instruct.</p>

    <h2>4. AI processing</h2>
    <p>Screening uses third-party large language models to score candidates. Inputs are sent to these providers under data-processing agreements. We do not allow these providers to train their models on your data.</p>

    <h2>5. Sharing</h2>
    <p>We share data only with infrastructure providers (hosting, database, email, AI inference) strictly to operate the service, or when required by law. We never sell personal data.</p>

    <h2>6. Security</h2>
    <p>Data is encrypted in transit (TLS) and at rest. Access is limited to authorized staff. No system is 100% secure; we will notify you promptly of any breach affecting your data.</p>

    <h2>7. Your rights</h2>
    <p>You may request access, correction, export, or deletion of your personal data by emailing us. Candidates can request the same through the recruiter who uploaded their CV; we'll assist where required by law.</p>

    <h2>8. Cookies</h2>
    <p>We use essential cookies for authentication and a minimal set of analytics cookies to understand usage. You can disable non-essential cookies in your browser.</p>

    <h2>9. International transfers</h2>
    <p>Data may be processed in countries other than your own. We use standard contractual clauses where required.</p>

    <h2>10. Changes</h2>
    <p>We may update this policy. Material changes will be notified by email or in-app.</p>

    <h2>11. Contact</h2>
    <p>Questions? Email <a href="mailto:hello@hireloop.app">hello@hireloop.app</a>.</p>
  </LegalLayout>;
}

export function LegalLayout({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-primary/15 blur-[120px]" />
      </div>

      <header className="border-b border-border/40 backdrop-blur sticky top-0 z-30 bg-background/70">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={32} height={32} className="h-8 w-8 object-contain" draggable={false} />
            <span className="font-extrabold text-lg tracking-tight leading-none"><span className="text-foreground">Hire</span><span className="text-primary">Best</span></span>
          </Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-14 md:py-20">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: {updated}</p>
        <article className="mt-10 space-y-4 text-muted-foreground leading-relaxed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-foreground [&_h2]:mt-10 [&_h2]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_a]:text-primary [&_a]:underline [&_strong]:text-foreground">
          {children}
        </article>
      </main>

      <LegalFooter />
    </div>
  );
}

export function LegalFooter() {
  return (
    <footer className="border-t border-border/40 mt-12">
      <div className="mx-auto max-w-7xl px-6 py-8 text-sm text-muted-foreground flex flex-col md:flex-row gap-4 items-center justify-between">
        <span>© {new Date().getFullYear()} HireBest. All rights reserved.</span>
        <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center">
          <Link to="/privacy-policy" className="hover:text-foreground">Privacy Policy</Link>
          <Link to="/terms-and-conditions" className="hover:text-foreground">Terms & Conditions</Link>
          <Link to="/refund-policy" className="hover:text-foreground">Refund Policy</Link>
        </div>
      </div>
    </footer>
  );
}

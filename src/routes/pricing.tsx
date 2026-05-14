import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, CheckCircle2, ArrowLeft, Zap } from "lucide-react";
import hirebestIcon from "@/assets/hirebest-icon.png";

const TIER_TO_PLAN: Record<string, string> = {
  Basic: "basic",
  Advanced: "advanced",
  "Custom Integrated": "custom",
  "Monthly Retainer": "retainer",
};

export const Route = createFileRoute("/pricing")({
  component: Pricing,
  head: () => ({
    meta: [
      { title: "Pricing — HireBest" },
      {
        name: "description",
        content:
          "Four flexible tiers — from a one-time basic build to fully integrated ATS deployments and monthly retainers.",
      },
      { property: "og:title", content: "HireBest Pricing — Basic, Advanced, Custom & Retainer" },
      { property: "og:description", content: "One-time builds and monthly support for AI-powered CV screening." },
      { property: "og:url", content: "https://hirebest.online/pricing" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/pricing" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "Are these prices final?", acceptedAnswer: { "@type": "Answer", text: "Each tier shows a range. The exact quote depends on scope, integrations, and branding requirements." } },
            { "@type": "Question", name: "Can I upgrade later?", acceptedAnswer: { "@type": "Answer", text: "Yes. Start with Basic or Advanced and upgrade to Custom Integrated whenever you're ready." } },
            { "@type": "Question", name: "Do you offer ongoing support?", acceptedAnswer: { "@type": "Answer", text: "Yes — the Monthly Retainer covers maintenance, new features, and priority support after launch." } },
            { "@type": "Question", name: "Need something custom?", acceptedAnswer: { "@type": "Answer", text: "Reach out — we tailor scope, integrations, and timelines for larger teams." } },
          ],
        }),
      },
    ],
  }),
});

type Tier = {
  name: string;
  tagline: string;
  price: string;
  cadence: string;
  note: string;
  badge?: string;
  highlighted?: boolean;
  bestFor?: string;
  features: string[];
  ctaLabel: string;
};

const TIERS: Tier[] = [
  {
    name: "Basic",
    tagline: "Lean, self-hosted screener",
    price: "$400",
    cadence: "/ year",
    note: "Billed yearly — standalone HTML build",
    bestFor: "Independent recruiters, small consultancies, freelance HR pros",
    features: [
      "HTML app with PDF upload",
      "Smart AI scoring",
      "CSV export of results",
      "Runs locally on the client's laptop",
    ],
    ctaLabel: "Get Basic",
  },
  {
    name: "Advanced",
    tagline: "Multi-user, branded workspace",
    price: "$900",
    cadence: "/ year",
    note: "Billed yearly — includes everything in Basic",
    badge: "Most popular",
    highlighted: true,
    features: [
      "Everything in Basic",
      "Save multiple Job Descriptions",
      "Screening history per JD",
      "Login system (multi-user)",
      "Custom company branding (logo, colors)",
      "Bulk upload — 50+ PDFs at once",
    ],
    ctaLabel: "Get Advanced",
  },
  {
    name: "Custom Integrated",
    tagline: "Full ATS + database integration",
    price: "$1,300",
    cadence: "/ year",
    note: "Billed yearly — build time: 1–2 weeks",
    features: [
      "Everything in Advanced",
      "API integration",
      "Role-based dashboard (Admin, Recruiter, Viewer)",
      "Database storage (PostgreSQL or MongoDB)",
      "Email notification when shortlist is ready",
      "Custom workflow per client",
    ],
    ctaLabel: "Talk to us",
  },
  {
    name: "Monthly Retainer",
    tagline: "Ongoing care for live deployments",
    price: "$200",
    cadence: "/ month",
    note: "Best for Advanced & Custom clients post-launch",
    features: [
      "Maintenance and bug fixes",
      "1–2 new feature additions per month",
      "Priority Slack & email support",
      "Quarterly client review calls",
    ],
    ctaLabel: "Start Retainer",
  },
];

function Pricing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  function handleCheckout(tier: string) {
    const planKey = TIER_TO_PLAN[tier] ?? "advanced";
    navigate({ to: "/checkout", search: { plan: planKey } });
  }

  return (
    <div className="min-h-screen bg-background text-foreground antialiased overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 h-[480px] w-[480px] rounded-full bg-accent-foreground/15 blur-[120px]" />
      </div>

      <header className="border-b border-border/40 backdrop-blur sticky top-0 z-30 bg-background/70">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={32} height={32} className="h-8 w-8 object-contain" draggable={false} />
            <span className="font-extrabold text-lg tracking-tight leading-none"><span className="text-foreground">Hire</span><span className="text-primary">Best</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Dashboard</Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button size="sm" variant="outline">
                  Sign in
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto"
        >
          <Badge variant="secondary" className="mb-4">
            Pricing
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            From a quick screener to a <span className="text-primary">fully integrated ATS</span>
          </h1>
          <p className="mt-4 text-muted-foreground text-lg">
            Pick a yearly plan, then optionally add a monthly retainer for ongoing support.
          </p>
        </motion.div>

        <div className="mt-12 grid md:grid-cols-2 xl:grid-cols-4 gap-6">
          {TIERS.map((tier) => (
            <PlanCard key={tier.name} tier={tier} onCta={() => handleCheckout(tier.name)} />
          ))}
        </div>

        <div className="mt-10 text-center text-sm text-muted-foreground">
          Prices in USD; starting points — final quote depends on scope.
        </div>

        <section className="mt-20 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-8">Questions?</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Faq
              q="Are these prices final?"
              a="Each tier shows a range. The exact quote depends on scope, integrations, and branding requirements."
            />
            <Faq
              q="Can I upgrade later?"
              a="Yes. Start with Basic or Advanced and upgrade to Custom Integrated whenever you're ready."
            />
            <Faq
              q="Do you offer ongoing support?"
              a="Yes — the Monthly Retainer covers maintenance, new features, and priority support after launch."
            />
            <Faq
              q="Need something custom?"
              a="Reach out — we tailor scope, integrations, and timelines for larger teams."
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 py-8 text-sm text-muted-foreground">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <span>© {new Date().getFullYear()} HireBest. All rights reserved.</span>
          <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center">
            <Link to="/privacy-policy" className="hover:text-foreground">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-foreground">
              Terms & Conditions
            </Link>
            <Link to="/refund-policy" className="hover:text-foreground">
              Refund Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function PlanCard({ tier, onCta }: { tier: Tier; onCta: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Card
        className={`relative p-7 h-full flex flex-col transition ${
          tier.highlighted ? "border-primary shadow-xl ring-2 ring-primary/20" : "border-border"
        }`}
      >
        {tier.badge && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Badge className="bg-primary text-primary-foreground shadow">
              <Zap className="h-3 w-3 mr-1" /> {tier.badge}
            </Badge>
          </div>
        )}
        <div>
          <h3 className="text-xl font-bold">{tier.name}</h3>
          <p className="text-sm text-muted-foreground mt-1">{tier.tagline}</p>
        </div>
        <div className="mt-5 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-3xl font-bold tracking-tight">{tier.price}</span>
          <span className="text-muted-foreground text-sm">{tier.cadence}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">{tier.note}</p>

        <Button size="lg" className="mt-5 w-full" variant={tier.highlighted ? "default" : "outline"} onClick={onCta}>
          {tier.ctaLabel}
        </Button>

        {tier.bestFor && (
          <p className="mt-5 text-xs uppercase tracking-wide text-muted-foreground">
            Best for
            <span className="block normal-case tracking-normal text-sm text-foreground/80 mt-1">{tier.bestFor}</span>
          </p>
        )}

        <ul className="mt-6 space-y-2.5">
          {tier.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </Card>
    </motion.div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <Card className="p-5">
      <p className="font-medium">{q}</p>
      <p className="text-sm text-muted-foreground mt-1">{a}</p>
    </Card>
  );
}
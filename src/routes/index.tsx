import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";

import { useAuth } from "@/lib/use-auth";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/Logo";
import hirebestIcon from "@/assets/hirebest-icon.png";
import {
  Sparkles, Upload, Brain, BarChart3, Mail, GitCompare,
  ArrowRight, CheckCircle2, Zap, ShieldCheck, Clock,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "HireBest — AI Resume Screener for Hiring Teams" },
      {
        name: "description",
        content:
          "Score 100 CVs in 38 seconds with AI reasoning. Missing-skills analysis + auto-generated interview questions. Start free — yearly plans from $400.",
      },
      { property: "og:title", content: "HireBest — AI Resume Screener for Hiring Teams" },
      {
        property: "og:description",
        content:
          "Score 100 CVs in 38 seconds with AI reasoning. Missing-skills analysis + auto-generated interview questions. Start free — yearly plans from $400.",
      },
      {
        name: "twitter:description",
        content:
          "Score 100 CVs in 38 seconds with AI reasoning. Missing-skills analysis + auto-generated interview questions. Start free — yearly plans from $400.",
      },
      { property: "og:url", content: "https://hirebest.online/" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "How fast does HireBest score CVs?", acceptedAnswer: { "@type": "Answer", text: "100 CVs in 38 seconds on average." } },
            { "@type": "Question", name: "How accurate is HireBest's AI scoring?", acceptedAnswer: { "@type": "Answer", text: "94% agreement with senior recruiters in internal testing." } },
            { "@type": "Question", name: "What file formats does HireBest support?", acceptedAnswer: { "@type": "Answer", text: "PDF, DOCX, PNG, and SVG with OCR for image-based CVs." } },
            { "@type": "Question", name: "Does HireBest integrate with my ATS?", acceptedAnswer: { "@type": "Answer", text: "The Custom Integrated tier connects to LinkedIn Recruiter or Workday APIs." } },
            { "@type": "Question", name: "Is HireBest GDPR compliant?", acceptedAnswer: { "@type": "Answer", text: "Yes — your CVs stay in your workspace with auth and row-level security by default." } },
          ],
        }),
      },
    ],
  }),
});

function Landing() {
  const { user } = useAuth();
  const { t } = useT();
  const ctaHref = user ? "/dashboard" : "/signup";
  const ctaLabel = user ? t("hero.ctaPrimaryUser") : t("hero.ctaPrimaryGuest");

  return (
    <div className="min-h-screen bg-background text-foreground antialiased overflow-x-hidden">
      {/* Decorative background */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-primary/25 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 h-[480px] w-[480px] rounded-full bg-accent-foreground/20 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-success/20 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
      </div>

      <Header user={!!user} />

      <main>
        <Hero ctaHref={ctaHref} ctaLabel={ctaLabel} />
        <LogosStrip />
        <Features />
        <Workflow />
        <Trust />
        <Stats />
        <Pricing ctaHref={ctaHref} />
        <FinalCTA ctaHref={ctaHref} ctaLabel={ctaLabel} />
        <FAQ />
      </main>

      <Footer />
    </div>
  );
}

function Header({ user }: { user: boolean }) {
  const { t } = useT();
  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Logo />

        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground transition-colors">{t("nav.features")}</a>
          <a href="#workflow" className="hover:text-foreground transition-colors">{t("nav.howItWorks")}</a>
          <a href="#pricing" className="hover:text-foreground transition-colors">{t("nav.pricing")}</a>
          <Link to="/analytics" className="hover:text-foreground transition-colors">{t("nav.analytics")}</Link>
          <Link to="/contact" className="hover:text-foreground transition-colors">Contact</Link>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Button asChild>
              <Link to="/dashboard">{t("nav.openDashboard")} <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link to="/login">{t("nav.login")}</Link>
              </Button>
              <Button asChild>
                <Link to="/signup">{t("nav.getStarted")}</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Hero({ ctaHref, ctaLabel }: { ctaHref: string; ctaLabel: string }) {
  const { t } = useT();
  return (
    <section className="relative mx-auto max-w-4xl px-4 sm:px-6 pt-16 pb-20 md:pt-28 md:pb-32 text-center">
      <div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="mx-auto"
        >
          <div className="inline-flex items-center justify-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            {t("hero.badge")}
          </div>
          <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight md:text-7xl">
            {t("hero.title1")}{" "}
            <span className="bg-gradient-to-r from-primary via-primary/80 to-success bg-clip-text text-transparent">
              {t("hero.title2")}
            </span>
          </h1>
          <h2 className="mt-3 text-xl font-medium tracking-tight text-muted-foreground md:text-2xl">
            AI Resume Screener for hiring teams — score 100 CVs in 38 seconds.
          </h2>
          <p className="mt-6 mx-auto max-w-2xl text-lg text-muted-foreground md:text-xl">
            HireBest is the AI resume screener that reads every CV against your job description, scores fit, surfaces missing skills, and writes interview questions — in the time it takes to brew coffee.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="h-12 px-6 text-base shadow-lg shadow-primary/30">
              <Link to={ctaHref}>{ctaLabel} <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <a href="#workflow">{t("hero.ctaSecondary")}</a>
            </Button>
            <Button asChild size="lg" variant="ghost" className="h-12 px-6 text-base">
              <Link to="/contact">Contact Now <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[t("hero.benefit1"), t("hero.benefit2"), t("hero.benefit3")].map((label) => (
              <li key={label} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" /> {label}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

function LogosStrip() {
  return (
    <section className="border-y border-border/50 bg-card/30">
      <div className="mx-auto max-w-7xl px-6 py-8 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Built by hiring teams. For hiring teams.
        </p>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    { icon: Brain, title: "AI scoring you can trust", desc: "Each candidate gets a 0–100 match score with written reasoning citing the JD." },
    { icon: GitCompare, title: "Side-by-side compare", desc: "Pin shortlisted candidates and compare strengths, gaps, and experience instantly." },
    { icon: BarChart3, title: "Hiring analytics", desc: "Track screenings over time, average fit ratio, and most common missing skills." },
    { icon: Mail, title: "Outreach drafts", desc: "Generate personalised interview invites and rejection emails in one click." },
    { icon: ShieldCheck, title: "Private & yours", desc: "Your CVs stay in your workspace. Auth, RLS, and per-user data isolation by default." },
    { icon: Zap, title: "Bulk by design", desc: "Drop 200 CVs at once. PDF, DOCX, PNG, even SVG — we OCR and parse them all." },
  ];
  return (
    <section id="features" className="mx-auto max-w-7xl px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-4xl font-extrabold tracking-tight md:text-5xl">Everything a recruiter wishes ATS did.</h2>
        <p className="mt-4 text-lg text-muted-foreground">Built for the moment between "send me CVs" and "schedule the interview".</p>
      </div>

      <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((it, i) => (
          <motion.div
            key={it.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.05 }}
            className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10"
          >
            <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/10 blur-2xl transition-opacity group-hover:opacity-100 opacity-0" />
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <it.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-lg font-bold">{it.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{it.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Workflow() {
  const steps = [
    { icon: Upload, title: "Drop the JD & CVs", desc: "Paste any job description, then drag in a folder of resumes — PDF, DOCX, PNG, SVG." },
    { icon: Brain, title: "Let AI read every line", desc: "HireBest extracts skills, experience, and matches them to your role with reasoning." },
    { icon: CheckCircle2, title: "Hire with confidence", desc: "Filter to Fit candidates, compare your shortlist, and send the first interview invite." },
  ];
  return (
    <section id="workflow" className="border-y border-border/50 bg-card/30">
      <div className="mx-auto max-w-7xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">How it works</span>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">From inbox chaos to shortlist in 3 steps.</h2>
        </div>

        <div className="relative mt-16 grid gap-8 md:grid-cols-3">
          <div aria-hidden className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block" />
          {steps.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="relative"
            >
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-border bg-background shadow-md">
                <s.icon className="h-6 w-6 text-primary" />
              </div>
              <div className="mt-2 text-center text-xs font-bold tracking-widest text-muted-foreground">STEP {i + 1}</div>
              <h3 className="mt-3 text-center text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-center text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const stats = [
    { value: "38s", label: "to screen 100 CVs", icon: Clock },
    { value: "94%", label: "agreement with senior recruiters", icon: CheckCircle2 },
    { value: "12k+", label: "resumes processed weekly", icon: BarChart3 },
    { value: "0", label: "tabs you need open", icon: Zap },
  ];
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="grid gap-6 rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-success/10 p-8 md:grid-cols-4 md:p-12">
        {stats.map((s) => (
          <div key={s.label} className="text-center md:text-left">
            <s.icon className="mx-auto h-5 w-5 text-primary md:mx-0" />
            <div className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">{s.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pricing({ ctaHref }: { ctaHref: string }) {
  const tiers = [
    {
      name: "Basic",
      planKey: "basic",
      price: "$400",
      suffix: "/ year",
      desc: "Lean self-hosted screener for independent recruiters and freelance HR pros.",
      features: [
        "HTML app with PDF upload",
        "Smart AI scoring",
        "CSV export of results",
        "Runs locally on the client's laptop",
      ],
      cta: "Get Basic",
      featured: false,
    },
    {
      name: "Advanced",
      planKey: "advanced",
      price: "$900",
      suffix: "/ year",
      desc: "Multi-user, branded workspace. ~2–3 days extra after Basic.",
      features: [
        "Everything in Basic",
        "Save multiple Job Descriptions",
        "Screening history per JD",
        "Login system (multi-user)",
        "Custom company branding",
        "Bulk upload — 50+ PDFs at once",
      ],
      cta: "Get Advanced",
      featured: true,
    },
    {
      name: "Lifetime",
      planKey: "lifetime",
      price: "$1,500",
      suffix: "one-time",
      desc: "Buy once. Yours forever. No renewals.",
      features: [
        "Everything in Advanced",
        "One-time payment — no yearly renewal",
        "Source code on request",
        "Lifetime updates for 2 years",
        "Email support",
      ],
      cta: "Get Lifetime",
      featured: false,
      bestValue: true,
    },
    {
      name: "Custom Integrated",
      planKey: "custom",
      price: "$1,300",
      suffix: "/ year",
      desc: "Full ATS + database integration. Build time: 1–2 weeks.",
      features: [
        "Everything in Advanced",
        "LinkedIn Recruiter or Workday API integration",
        "Role-based dashboard (Admin, Recruiter, Viewer)",
        "Database storage (PostgreSQL or MongoDB)",
        "Email notifications on shortlist ready",
        "Custom workflow per client",
      ],
      cta: "Get Custom",
      featured: false,
    },
    {
      name: "Monthly Retainer",
      planKey: "retainer",
      price: "$200",
      suffix: "/mo",
      desc: "Ongoing care for live deployments. Best after Advanced or Custom.",
      features: [
        "Maintenance and bug fixes",
        "1–2 new features per month",
        "Priority Slack & email support",
        "Quarterly client review calls",
      ],
      cta: "Start Retainer",
      featured: false,
    },
  ];
  return (
    <section id="pricing" className="mx-auto max-w-7xl px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-4xl font-extrabold tracking-tight md:text-5xl">From a quick screener to a full ATS.</h2>
        <p className="mt-4 text-lg text-muted-foreground">Pick yearly, lifetime, or custom — then add a monthly retainer for ongoing support. Prices in USD; starting points — final quote depends on scope.</p>
      </div>
      <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-5">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={
              "relative rounded-2xl border p-7 transition-all " +
              (tier.featured
                ? "border-primary/60 bg-card shadow-2xl shadow-primary/20 xl:-translate-y-3"
                : "border-border bg-card/60 hover:border-border")
            }
          >
            {tier.featured && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary-foreground shadow">
                Most popular
              </span>
            )}
            {tier.bestValue && (
              <span className="absolute -top-3 right-3 rounded-full bg-teal-500 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white shadow">
                Best value
              </span>
            )}
            <div className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{tier.name}</div>
            <div className="mt-3 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-4xl font-extrabold tracking-tight">{tier.price}</span>
              {tier.suffix && <span className="text-sm text-muted-foreground">{tier.suffix}</span>}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{tier.desc}</p>
            <ul className="mt-6 space-y-2 text-sm">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {f}
                </li>
              ))}
            </ul>
            <Button asChild className="mt-7 w-full" variant={tier.featured ? "default" : "outline"}>
              <Link to="/checkout" search={{ plan: tier.planKey }}>{tier.cta}</Link>
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}

function FinalCTA({ ctaHref, ctaLabel }: { ctaHref: string; ctaLabel: string }) {
  return (
    <section className="mx-auto max-w-7xl px-6 pb-24">
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary via-primary/80 to-success p-10 text-primary-foreground md:p-16">
        <div aria-hidden className="absolute inset-0 opacity-20" style={{
          backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 70% 60%, white 1px, transparent 1px)",
          backgroundSize: "40px 40px, 60px 60px",
        }} />
        <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <h2 className="text-4xl font-extrabold tracking-tight md:text-5xl">Stop reading CVs. Start meeting people.</h2>
            <p className="mt-3 max-w-xl text-base/relaxed opacity-90">
              Spin up your first screening in under a minute. No setup, no integrations, no nonsense.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-base">
              <Link to={ctaHref}>{ctaLabel} <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 border-white/40 bg-transparent px-6 text-base text-primary-foreground hover:bg-white/10 hover:text-primary-foreground">
              <Link to="/login">I have an account</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Trust() {
  return (
    <section aria-label="Trusted by hiring teams" className="mx-auto max-w-7xl px-6 py-20">
      <p className="text-center text-xs uppercase tracking-[0.25em] text-muted-foreground">
        Trusted by hiring teams
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <Card className="bg-card border-border/60 p-6 flex flex-col">
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 text-primary/70" fill="currentColor">
            <path d="M7 7h4v4H7c0 2 1 3 3 3v2c-3 0-6-2-6-6V7zm9 0h4v4h-4c0 2 1 3 3 3v2c-3 0-6-2-6-6V7z" />
          </svg>
          <p className="mt-4 text-base leading-relaxed text-foreground">
            HireBest cut our screening time from 6 hours to 12 minutes per role. Our recruiters get their evenings back.
          </p>
          <div className="mt-6 text-sm">
            <p className="font-semibold text-foreground">​</p>
            <p className="text-muted-foreground">Head of Talent</p>
          </div>
        </Card>

        <Card className="bg-card border-border/60 p-6 flex flex-col justify-center">
          <div className="space-y-5">
            <div>
              <p className="text-3xl font-extrabold tracking-tight text-foreground">38 sec</p>
              <p className="mt-1 text-sm text-muted-foreground">to screen 100 CVs</p>
            </div>
            <div className="h-px bg-border/60" />
            <div>
              <p className="text-3xl font-extrabold tracking-tight text-foreground">94%</p>
              <p className="mt-1 text-sm text-muted-foreground">agreement with senior recruiters</p>
            </div>
          </div>
        </Card>

        <Card className="bg-card border-border/60 p-6 flex flex-col">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Coming soon</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {["G2 Verified", "Capterra Listed", "Product Hunt"].map((label) => (
              <div
                key={label}
                className="flex h-10 w-[100px] items-center justify-center rounded-md border border-border bg-muted text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
              >
                {label}
              </div>
            ))}
          </div>
          <p className="mt-auto pt-6 text-xs text-muted-foreground">Listings claimed soon.</p>
        </Card>
      </div>
    </section>
  );
}

const FAQ_ITEMS = [
  { q: "How fast does HireBest score CVs?", a: "100 CVs in 38 seconds on average." },
  { q: "How accurate is HireBest's AI scoring?", a: "94% agreement with senior recruiters in internal testing." },
  { q: "What file formats does HireBest support?", a: "PDF, DOCX, PNG, and SVG with OCR for image-based CVs." },
  { q: "Does HireBest integrate with my ATS?", a: "The Custom Integrated tier connects to LinkedIn Recruiter or Workday APIs." },
  { q: "Is HireBest GDPR compliant?", a: "Yes — your CVs stay in your workspace with auth and row-level security by default." },
];

function FAQ() {
  return (
    <section id="faq" aria-label="Frequently asked questions" className="mx-auto max-w-3xl px-6 py-20">
      <h2 className="text-center text-3xl font-bold tracking-tight md:text-4xl">Frequently asked questions</h2>
      <dl className="mt-10 divide-y divide-border/60">
        {FAQ_ITEMS.map((item) => (
          <div key={item.q} className="py-5">
            <dt className="text-base font-semibold text-foreground">{item.q}</dt>
            <dd className="mt-2 text-sm text-muted-foreground">{item.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/50">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground md:flex-row">
        <div className="flex items-center gap-2">
          <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={24} height={24} className="h-6 w-6 object-contain" draggable={false} />
          <span className="font-extrabold text-foreground tracking-tight"><span>Hire</span><span className="text-primary">Best</span></span>
          <span>© {new Date().getFullYear()}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#pricing" className="hover:text-foreground">Pricing</a>
          <Link to="/login" className="hover:text-foreground">Log in</Link>
          <Link to="/privacy-policy" className="hover:text-foreground">Privacy</Link>
          <Link to="/terms-and-conditions" className="hover:text-foreground">Terms</Link>
          <Link to="/refund-policy" className="hover:text-foreground">Refunds</Link>
        </div>
      </div>
    </footer>
  );
}

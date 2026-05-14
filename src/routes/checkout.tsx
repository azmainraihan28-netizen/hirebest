import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { z } from "zod";
import { Sparkles, ArrowLeft, CheckCircle2, Loader2, Mail, Building2, User, Phone, MessageSquare } from "lucide-react";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { notifyCheckoutRequest } from "@/lib/notify.functions";
import hirebestIcon from "@/assets/hirebest-icon.png";

type CheckoutSearch = { plan?: string };

export const Route = createFileRoute("/checkout")({
  validateSearch: (search: Record<string, unknown>): CheckoutSearch => ({
    plan: typeof search.plan === "string" ? search.plan : undefined,
  }),
  component: Checkout,
  head: () => ({
    meta: [
      { title: "Checkout — HireBest" },
      { name: "description", content: "Complete your HireBest order. We'll reach out to confirm payment details and kick off the build." },
      { property: "og:title", content: "Checkout — HireBest" },
      { property: "og:description", content: "Reserve your HireBest plan in minutes." },
      { property: "og:url", content: "https://hirebest.online/checkout" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/checkout" }],
  }),
});

type PlanInfo = {
  id: string;
  name: string;
  tagline: string;
  price: string;
  cadence: string;
  note: string;
  features: string[];
};

const PLANS: Record<string, PlanInfo> = {
  basic: {
    id: "basic",
    name: "Basic",
    tagline: "Lean, self-hosted screener",
    price: "$400",
    cadence: "/ year",
    note: "Billed yearly — standalone HTML build",
    features: ["HTML app with PDF upload", "Smart AI scoring", "CSV export of results", "Runs locally on the client's laptop"],
  },
  advanced: {
    id: "advanced",
    name: "Advanced",
    tagline: "Multi-user, branded workspace",
    price: "$900",
    cadence: "/ year",
    note: "Billed yearly — includes everything in Basic",
    features: ["Everything in Basic", "Save multiple Job Descriptions", "Login system (multi-user)", "Custom company branding", "Bulk upload — 50+ PDFs at once"],
  },
  lifetime: {
    id: "lifetime",
    name: "Lifetime",
    tagline: "Buy once. Yours forever. No renewals.",
    price: "$1,500",
    cadence: "one-time",
    note: "One-time payment — no yearly renewal",
    features: ["Everything in Advanced", "One-time payment — no yearly renewal", "Source code on request", "Lifetime updates for 2 years", "Email support"],
  },
  custom: {
    id: "custom",
    name: "Custom Integrated",
    tagline: "Full ATS + database integration",
    price: "$1,300",
    cadence: "/ year",
    note: "Billed yearly — build time: 1–2 weeks",
    features: ["Everything in Advanced", "LinkedIn Recruiter or Workday API integration", "Role-based dashboard", "Database storage", "Email notifications", "Custom workflow per client"],
  },
  retainer: {
    id: "retainer",
    name: "Monthly Retainer",
    tagline: "Ongoing care for live deployments",
    price: "$200",
    cadence: "/ month",
    note: "Best for Advanced & Custom clients post-launch",
    features: ["Maintenance and bug fixes", "1–2 new features per month", "Priority Slack & email support", "Quarterly review calls"],
  },
};

const checkoutSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

function Checkout() {
  const { plan: planParam } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();

  const planKey = (planParam ?? "advanced").toLowerCase();
  const plan = PLANS[planKey] ?? PLANS.advanced;

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [accepted, setAccepted] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: "",
    email: user?.email ?? "",
    company: "",
    phone: "",
    notes: "",
  });

  const otherPlans = useMemo(() => Object.values(PLANS).filter((p) => p.id !== plan.id), [plan.id]);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setAcceptError(null);

    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as string;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    if (!accepted) {
      setAcceptError("Please accept the Terms & Conditions to continue.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from("checkout_requests").insert({
      user_id: user?.id ?? null,
      plan: plan.name,
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      company: parsed.data.company || null,
      phone: parsed.data.phone || null,
      notes: parsed.data.notes || null,
    });
    setSubmitting(false);

    if (error) {
      toast.error("Couldn't submit your order", { description: error.message });
      return;
    }

    setSubmitted(true);
    toast.success("Order received — we'll be in touch shortly.");

    // Fire-and-forget admin notification (non-blocking)
    notifyCheckoutRequest({
      data: {
        plan: plan.name,
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        company: parsed.data.company || null,
        phone: parsed.data.phone || null,
        notes: parsed.data.notes || null,
      },
    }).catch((err) => console.error("admin notify failed", err));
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
          <Link to="/pricing" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Back to pricing
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12 md:py-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-2xl"
        >
          <Badge variant="secondary" className="mb-3">Checkout</Badge>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Reserve your <span className="text-primary">{plan.name}</span> plan
          </h1>
          <p className="mt-3 text-muted-foreground">
            Tell us a bit about you and we'll send a payment link (bank transfer, UPI, or invoice) within one business day.
          </p>
        </motion.div>

        <div className="mt-10 grid lg:grid-cols-[1fr_380px] gap-8">
          {/* Form */}
          <Card className="p-6 md:p-8 order-2 lg:order-1">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="mx-auto h-14 w-14 rounded-full bg-primary/10 grid place-items-center">
                  <CheckCircle2 className="h-7 w-7 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Order received</h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Thanks {form.full_name.split(" ")[0]}! We've logged your request for the <strong>{plan.name}</strong> plan and will email <strong>{form.email}</strong> with payment details shortly.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                  <Button variant="outline" onClick={() => navigate({ to: "/" })}>Back home</Button>
                  {user ? (
                    <>
                      <Button variant="outline" onClick={() => navigate({ to: "/orders" })}>Track order status</Button>
                      <Button onClick={() => navigate({ to: "/dashboard" })}>Go to dashboard</Button>
                    </>
                  ) : (
                    <Button onClick={() => navigate({ to: "/signup" })}>
                      Create account & access dashboard
                    </Button>
                  )}
                </div>
                {!user && (
                  <p className="text-xs text-muted-foreground pt-1">
                    Use the same email (<strong>{form.email}</strong>) so we can match your order to your account.
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                <h2 className="text-lg font-semibold">Your details</h2>

                <Field id="full_name" label="Full name" icon={<User className="h-4 w-4" />} error={errors.full_name}>
                  <Input
                    id="full_name"
                    value={form.full_name}
                    onChange={(e) => update("full_name", e.target.value)}
                    placeholder="Jane Doe"
                    maxLength={100}
                    autoComplete="name"
                    required
                  />
                </Field>

                <Field id="email" label="Email" icon={<Mail className="h-4 w-4" />} error={errors.email}>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    placeholder="jane@company.com"
                    maxLength={255}
                    autoComplete="email"
                    required
                  />
                </Field>

                <div className="grid sm:grid-cols-2 gap-5">
                  <Field id="company" label="Company" icon={<Building2 className="h-4 w-4" />} error={errors.company} optional>
                    <Input
                      id="company"
                      value={form.company}
                      onChange={(e) => update("company", e.target.value)}
                      placeholder="Acme Inc."
                      maxLength={120}
                      autoComplete="organization"
                    />
                  </Field>
                  <Field id="phone" label="Phone" icon={<Phone className="h-4 w-4" />} error={errors.phone} optional>
                    <Input
                      id="phone"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      maxLength={40}
                      autoComplete="tel"
                    />
                  </Field>
                </div>

                <Field id="notes" label="Anything we should know?" icon={<MessageSquare className="h-4 w-4" />} error={errors.notes} optional>
                  <Textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    placeholder="Integrations, branding, timelines…"
                    rows={4}
                    maxLength={1000}
                  />
                </Field>

                <div className="rounded-lg border border-border/60 bg-muted/20 p-4 space-y-2">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="accept-terms"
                      checked={accepted}
                      onCheckedChange={(v) => {
                        const next = v === true;
                        setAccepted(next);
                        if (next) setAcceptError(null);
                      }}
                      className="mt-0.5"
                    />
                    <Label htmlFor="accept-terms" className="text-sm font-normal leading-relaxed cursor-pointer">
                      I have read and agree to the{" "}
                      <Link to="/terms-and-conditions" target="_blank" className="text-primary underline underline-offset-2 hover:no-underline">
                        Terms &amp; Conditions
                      </Link>
                      ,{" "}
                      <Link to="/privacy-policy" target="_blank" className="text-primary underline underline-offset-2 hover:no-underline">
                        Privacy Policy
                      </Link>
                      , and{" "}
                      <Link to="/refund-policy" target="_blank" className="text-primary underline underline-offset-2 hover:no-underline">
                        Refund Policy
                      </Link>
                      .
                    </Label>
                  </div>
                  {acceptError && <p className="text-xs text-destructive pl-7">{acceptError}</p>}
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={submitting || !accepted}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                    </>
                  ) : (
                    `Place order — ${plan.name}`
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  No card needed. We'll email you a secure payment link (bank transfer, UPI, or invoice).
                </p>
              </form>
            )}
          </Card>

          {/* Order summary */}
          <aside className="order-1 lg:order-2 space-y-4">
            <Card className="p-6 border-primary/30 bg-card/60 backdrop-blur sticky top-20">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Order summary</p>
              <h3 className="mt-2 text-xl font-bold">{plan.name}</h3>
              <p className="text-sm text-muted-foreground">{plan.tagline}</p>

              <div className="mt-4 flex items-baseline gap-1.5 flex-wrap">
                <span className="text-2xl font-bold tracking-tight">{plan.price}</span>
                <span className="text-muted-foreground text-sm">{plan.cadence}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{plan.note}</p>

              <ul className="mt-5 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-5 border-t border-border/60">
                <p className="text-xs text-muted-foreground mb-2">Want a different plan?</p>
                <div className="flex flex-wrap gap-2">
                  {otherPlans.map((p) => (
                    <Link
                      key={p.id}
                      to="/checkout"
                      search={{ plan: p.id }}
                      className="text-xs px-2.5 py-1 rounded-md border border-border hover:border-primary hover:text-primary transition-colors"
                    >
                      {p.name}
                    </Link>
                  ))}
                </div>
              </div>
            </Card>
          </aside>
        </div>
      </main>

      <footer className="border-t border-border/40 py-8 text-sm text-muted-foreground">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <span>© {new Date().getFullYear()} HireBest. All rights reserved.</span>
          <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center">
            <Link to="/privacy-policy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/terms-and-conditions" className="hover:text-foreground">Terms & Conditions</Link>
            <Link to="/refund-policy" className="hover:text-foreground">Refund Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Field({
  id,
  label,
  icon,
  children,
  error,
  optional,
}: {
  id: string;
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  error?: string;
  optional?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-sm">
        {icon}
        {label}
        {optional && <span className="text-muted-foreground font-normal">(optional)</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
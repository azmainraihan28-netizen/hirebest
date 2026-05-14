import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import hirebestIcon from "@/assets/hirebest-icon.png";
import {
  Sparkles, ArrowLeft, Loader2, Clock, CheckCircle2, PackageCheck,
  XCircle, Mail, Building2, Phone, Package, Inbox,
} from "lucide-react";

export const Route = createFileRoute("/orders")({
  component: Orders,
  head: () => ({
    meta: [
      { title: "My Orders — HireBest" },
      { name: "description", content: "Check the status of your HireBest checkout requests: pending, approved, or completed." },
      { property: "og:title", content: "My Orders — HireBest" },
      { property: "og:description", content: "Track your HireBest checkout requests and order status." },
      { property: "og:url", content: "https://hirebest.online/orders" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/orders" }],
  }),
});

type Order = {
  id: string;
  plan: string;
  full_name: string;
  email: string;
  company: string | null;
  phone: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

const STATUS_META: Record<string, { label: string; icon: typeof Clock; tone: string; description: string }> = {
  pending: {
    label: "Pending review",
    icon: Clock,
    tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
    description: "We've received your request and will reach out shortly with payment details.",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    tone: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
    description: "Your order is approved. Work has started — expect updates by email.",
  },
  completed: {
    label: "Completed",
    icon: PackageCheck,
    tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    description: "Delivered. Thanks for choosing HireBest!",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    tone: "bg-destructive/15 text-destructive border-destructive/30",
    description: "This request was cancelled. Reach out if this looks wrong.",
  },
};

function statusInfo(status: string) {
  return STATUS_META[status.toLowerCase()] ?? STATUS_META.pending;
}

function Orders() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    let alive = true;
    (async () => {
      const { data, error } = await supabase
        .from("checkout_requests")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!alive) return;
      if (error) setError(error.message);
      else setOrders((data ?? []) as Order[]);
    })();
    return () => { alive = false; };
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-primary/15 blur-[120px]" />
      </div>

      <header className="border-b border-border/40 backdrop-blur sticky top-0 z-30 bg-background/70">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={32} height={32} className="h-8 w-8 object-contain" draggable={false} />
            <span className="font-extrabold text-lg tracking-tight leading-none"><span className="text-foreground">Hire</span><span className="text-primary">Best</span></span>
          </Link>
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Badge variant="secondary" className="mb-3">Orders</Badge>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Your checkout requests</h1>
          <p className="mt-3 text-muted-foreground max-w-2xl">
            Track the progress of every order you've submitted. Statuses update as our team reviews and ships your build.
          </p>
        </motion.div>

        <div className="mt-10 space-y-4">
          {orders === null && !error ? (
            <Card className="p-10 flex items-center justify-center text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2 text-primary" /> Loading your orders…
            </Card>
          ) : error ? (
            <Card className="p-8 border-destructive/40">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-destructive mt-0.5" />
                <div>
                  <h3 className="font-semibold">Couldn't load orders</h3>
                  <p className="text-sm text-muted-foreground mt-1">{error}</p>
                </div>
              </div>
            </Card>
          ) : orders && orders.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="mx-auto h-14 w-14 rounded-full bg-muted grid place-items-center mb-4">
                <Inbox className="h-7 w-7 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold">No orders yet</h2>
              <p className="text-muted-foreground mt-2 max-w-md mx-auto">
                You haven't submitted a checkout request. Pick a plan that fits and we'll take it from there.
              </p>
              <div className="mt-6">
                <Button asChild>
                  <Link to="/pricing">View pricing</Link>
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {orders!.map((o) => {
                const s = statusInfo(o.status);
                const Icon = s.icon;
                return (
                  <Card key={o.id} className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Package className="h-3.5 w-3.5" />
                          <span>Order #{o.id.slice(0, 8)}</span>
                          <span>·</span>
                          <span>{new Date(o.created_at).toLocaleString()}</span>
                        </div>
                        <h3 className="text-lg font-semibold mt-1">{o.plan} plan</h3>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${s.tone}`}>
                        <Icon className="h-3.5 w-3.5" />
                        {s.label}
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground mt-3">{s.description}</p>

                    <div className="mt-4 grid sm:grid-cols-2 gap-2 text-sm">
                      <DetailRow icon={<Mail className="h-3.5 w-3.5" />} label={o.email} />
                      {o.company && <DetailRow icon={<Building2 className="h-3.5 w-3.5" />} label={o.company} />}
                      {o.phone && <DetailRow icon={<Phone className="h-3.5 w-3.5" />} label={o.phone} />}
                    </div>

                    {o.notes && (
                      <div className="mt-4 rounded-md bg-muted/50 p-3 text-sm">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Notes</p>
                        <p className="text-foreground/90 whitespace-pre-wrap">{o.notes}</p>
                      </div>
                    )}

                    {o.updated_at !== o.created_at && (
                      <p className="text-xs text-muted-foreground mt-4">
                        Last updated {new Date(o.updated_at).toLocaleString()}
                      </p>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-border/40 py-8 text-sm text-muted-foreground mt-12">
        <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row gap-4 items-center justify-between">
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

function DetailRow({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <span className="shrink-0">{icon}</span>
      <span className="truncate text-foreground/90">{label}</span>
    </div>
  );
}
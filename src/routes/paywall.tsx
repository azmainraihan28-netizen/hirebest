import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Loader2, Lock, Mail, CheckCircle2, LogOut, KeyRound } from "lucide-react";
import { useT } from "@/lib/i18n";
import { BrandLoader } from "@/components/BrandLoader";

export const Route = createFileRoute("/paywall")({
  component: Paywall,
  head: () => ({
    meta: [
      { title: "Upgrade your plan — HireBest" },
      { name: "description", content: "You've reached the free trial limit on HireBest. Upgrade to keep screening candidates." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Upgrade your plan — HireBest" },
      { property: "og:description", content: "Upgrade your HireBest plan." },
      { property: "og:url", content: "https://hirebest.online/paywall" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/paywall" }],
  }),
});

function Paywall() {
  const { user, loading, signOut } = useAuth();
  const nav = useNavigate();
  const { t } = useT();
  const [checking, setChecking] = useState(true);
  const [usage, setUsage] = useState<{ used: number; limit: number; plan: string | null } | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      nav({ to: "/login" });
      return;
    }
    (async () => {
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("is_active, plan, screening_limit")
        .eq("user_id", user.id)
        .maybeSingle();
      const active = !!sub?.is_active;
      if (active && sub?.plan && sub.plan !== "free") {
        nav({ to: "/dashboard" });
        return;
      }
      // Fetch usage for free / inactive users
      const { count } = await supabase
        .from("candidates")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);
      let limit = (sub as { screening_limit?: number | null } | null)?.screening_limit ?? null;
      if (limit === null) {
        const { data: setting } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "default_free_screening_limit")
          .maybeSingle();
        limit = Number(setting?.value ?? 50) || 50;
      }
      setUsage({ used: count ?? 0, limit, plan: sub?.plan ?? null });
      setChecking(false);
      // If still has free credits and active, redirect to dashboard
      if (active && (count ?? 0) < limit) nav({ to: "/dashboard" });
    })();
  }, [user, loading, nav]);

  if (loading || checking) {
    return <BrandLoader fullScreen />;
  }

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-background via-background to-muted/30 p-6">
      <Card className="max-w-lg w-full p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-primary/10 grid place-items-center">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("paywall.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("paywall.subtitle")}</p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <Feature text="Unlimited CV screenings" />
          <Feature text="AI-powered candidate analysis" />
          <Feature text="Interview question generator" />
          <Feature text="Analytics & history" />
        </div>

        {usage && (
          <div className="rounded-lg border bg-muted/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{t("paywall.usedLabel")}</span>
              <span className="text-muted-foreground">{usage.used} / {usage.limit} {t("paywall.usedSuffix")}</span>
            </div>
            <Progress value={Math.min(100, (usage.used / usage.limit) * 100)} />
            <p className="text-xs text-muted-foreground">
              {usage.used >= usage.limit
                ? t("paywall.limitReached")
                : `${usage.limit - usage.used} ${t("dash.screeningsLeft")}`}
            </p>
          </div>
        )}

        <RedeemForm
          onSuccess={() => nav({ to: "/dashboard" })}
        />

        <div className="rounded-lg border bg-muted/40 p-4 text-sm space-y-2">
          <p className="font-medium">Need a code?</p>
          <p className="text-muted-foreground">
            Contact us with your account email and we&apos;ll send you an access code.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <Mail className="h-4 w-4 text-primary" />
            <a href="mailto:sales@hireloop.app?subject=Request%20access%20code" className="text-primary underline-offset-4 hover:underline">
              sales@hireloop.app
            </a>
          </div>
          <p className="text-xs text-muted-foreground pt-2">
            Your account: <span className="font-mono">{user?.email}</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={async () => { await signOut(); nav({ to: "/login" }); }}>
            <LogOut className="h-4 w-4 mr-1" /> {t("paywall.signOut")}
          </Button>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">{t("paywall.backHome")}</Link>
        </div>
      </Card>
    </div>
  );
}

function Feature({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
      <span>{text}</span>
    </div>
  );
}

function RedeemForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useT();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    if (trimmed.length > 64) {
      toast.error("Code is too long");
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.rpc("redeem_access_code", { _code: trimmed });
    setSubmitting(false);

    if (error) {
      toast.error("Could not redeem code", { description: error.message });
      return;
    }
    const result = data as { ok: boolean; error?: string; plan?: string } | null;
    if (!result?.ok) {
      const map: Record<string, string> = {
        not_authenticated: "Please sign in again.",
        invalid_code: "That code doesn't look right.",
        not_found: "Code not recognised.",
        already_used: "This code has already been redeemed.",
        expired: "This code has expired.",
      };
      toast.error(map[result?.error ?? ""] ?? "Could not redeem code");
      return;
    }
    toast.success("Access unlocked!", { description: `Plan: ${result.plan}` });
    onSuccess();
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <label className="text-sm font-medium flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-primary" /> {t("paywall.haveCode")}
      </label>
      <div className="flex gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="XXXX-XXXX"
          maxLength={64}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
        />
        <Button type="submit" disabled={submitting || !code.trim()}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("paywall.redeem")}
        </Button>
      </div>
    </form>
  );
}

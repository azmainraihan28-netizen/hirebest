import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/use-auth";
import { toast } from "sonner";
import hirebestIcon from "@/assets/hirebest-icon.png";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({
    meta: [
      { title: "Log in — HireBest" },
      { name: "description", content: "Log in to your HireBest workspace to manage candidates, screenings, and hiring analytics." },
      { property: "og:title", content: "Log in — HireBest" },
      { property: "og:description", content: "Access your HireBest workspace." },
      { property: "og:url", content: "https://hirebest.online/login" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/login" }],
  }),
});

function LoginPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) nav({ to: "/dashboard" }); }, [user, nav]);

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error(error.message);
    else nav({ to: "/dashboard" });
  }

  async function handleGoogle() {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) toast.error("Google sign-in failed");
    else if (!result.redirected) nav({ to: "/dashboard" });
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground">
        <div className="flex items-center gap-3 text-xl font-extrabold tracking-tight">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 backdrop-blur-sm ring-1 ring-white/20"><img src={hirebestIcon} alt="" width={28} height={28} className="h-7 w-7 object-contain" /></span>
          HireBest
        </div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Screen 100 CVs in the time it takes to read 3.</h2>
          <p className="mt-4 text-lg opacity-80">AI-powered resume screening for modern HR teams. Fit, Maybe, Skip — at a glance.</p>
        </div>
        <p className="text-sm opacity-70">© HireBest</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-8">
          <h1 className="text-2xl font-bold">{t("auth.loginTitle")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("auth.loginSubtitle")}</p>
          <Button variant="outline" className="w-full mt-6" onClick={handleGoogle}>{t("auth.continueGoogle")}</Button>
          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={handleEmail} className="space-y-3">
            <div><Label htmlFor="e">{t("auth.email")}</Label><Input id="e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><Label htmlFor="p">{t("auth.password")}</Label><Input id="p" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <Button type="submit" disabled={busy} className="w-full">{busy ? "…" : t("auth.signIn")}</Button>
          </form>
          <p className="text-sm text-muted-foreground mt-4 text-center">
            {t("auth.noAccount")} <Link to="/signup" className="text-primary font-medium">{t("auth.signUp")}</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

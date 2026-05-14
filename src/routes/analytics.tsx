import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { BrandLoader } from "@/components/BrandLoader";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowLeft, Loader2, TrendingUp, Target, AlertCircle, Users } from "lucide-react";
import hirebestIcon from "@/assets/hirebest-icon.png";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — HireBest" },
      { name: "description", content: "Screening history, fit ratios, and the most common skill gaps across all your screenings." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Analytics — HireBest" },
      { property: "og:description", content: "Screening history and skill-gap insights." },
      { property: "og:url", content: "https://hirebest.online/analytics" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/analytics" }],
  }),
  component: AnalyticsPage,
});

type Screening = { id: string; title: string; created_at: string };
type Candidate = {
  screening_id: string;
  category: "Fit" | "Maybe" | "Skip" | null;
  missing_skills: string[] | null;
  status: string;
  created_at: string;
};

const COLORS = {
  fit: "var(--success)",
  maybe: "var(--warning)",
  skip: "var(--destructive)",
  primary: "var(--primary)",
};

function AnalyticsPage() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => { if (!loading && !user) nav({ to: "/login" }); }, [user, loading, nav]);

  const [busy, setBusy] = useState(true);
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);

  useEffect(() => {
    if (!user) return;
    let cancel = false;
    (async () => {
      setBusy(true);
      const [s, c] = await Promise.all([
        supabase.from("screenings").select("id,title,created_at").order("created_at", { ascending: true }),
        supabase.from("candidates").select("screening_id,category,missing_skills,status,created_at").eq("status", "done"),
      ]);
      if (cancel) return;
      setScreenings((s.data ?? []) as Screening[]);
      setCandidates(((c.data ?? []) as unknown) as Candidate[]);
      setBusy(false);
    })();
    return () => { cancel = true; };
  }, [user]);

  const stats = useMemo(() => {
    const fit = candidates.filter((x) => x.category === "Fit").length;
    const maybe = candidates.filter((x) => x.category === "Maybe").length;
    const skip = candidates.filter((x) => x.category === "Skip").length;
    const total = candidates.length;
    const fitRatio = total ? Math.round((fit / total) * 100) : 0;
    return { total, fit, maybe, skip, fitRatio, screenings: screenings.length };
  }, [candidates, screenings]);

  const overTime = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of screenings) {
      const d = new Date(s.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    const entries = [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
    return entries.map(([date, count]) => {
      const d = new Date(date);
      const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      return { date: label, screenings: count };
    });
  }, [screenings]);

  const fitByScreening = useMemo(() => {
    const byScreen = new Map<string, { fit: number; total: number }>();
    for (const c of candidates) {
      const cur = byScreen.get(c.screening_id) ?? { fit: 0, total: 0 };
      cur.total += 1;
      if (c.category === "Fit") cur.fit += 1;
      byScreen.set(c.screening_id, cur);
    }
    return screenings
      .filter((s) => byScreen.has(s.id))
      .slice(-10)
      .map((s) => {
        const v = byScreen.get(s.id)!;
        return {
          name: s.title.length > 18 ? s.title.slice(0, 18) + "…" : s.title,
          ratio: v.total ? Math.round((v.fit / v.total) * 100) : 0,
        };
      });
  }, [candidates, screenings]);

  const topMissing = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of candidates) {
      for (const raw of c.missing_skills ?? []) {
        const skill = String(raw).trim();
        if (!skill) continue;
        const key = skill.toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const display = new Map<string, string>();
    for (const c of candidates) {
      for (const raw of c.missing_skills ?? []) {
        const skill = String(raw).trim();
        if (!skill) continue;
        const key = skill.toLowerCase();
        if (!display.has(key)) display.set(key, skill);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([key, count]) => ({ skill: display.get(key) ?? key, count }));
  }, [candidates]);

  const distribution = [
    { name: "Fit", value: stats.fit, color: COLORS.fit },
    { name: "Maybe", value: stats.maybe, color: COLORS.maybe },
    { name: "Skip", value: stats.skip, color: COLORS.skip },
  ].filter((d) => d.value > 0);

  if (loading || !user) {
    return <BrandLoader fullScreen />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b px-6 py-3 flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur z-10">
        <div className="flex items-center gap-3">
          <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={32} height={32} className="h-8 w-8 object-contain" draggable={false} />
          <h1 className="font-semibold">Analytics</h1>
        </div>
        <Button asChild variant="outline" size="sm"><Link to="/dashboard"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Screenings</Link></Button>
      </header>

      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {busy ? (
          <div className="flex items-center justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : screenings.length === 0 ? (
          <Card className="p-12 text-center">
            <Sparkles className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <h2 className="text-lg font-semibold">No data yet</h2>
            <p className="text-sm text-muted-foreground mt-1">Run your first screening to see analytics here.</p>
            <Button asChild className="mt-4"><Link to="/dashboard">Start a screening</Link></Button>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <KpiCard label="Screenings" value={stats.screenings} icon={<TrendingUp className="h-4 w-4" />} tone="primary" />
              <KpiCard label="Candidates analyzed" value={stats.total} icon={<Users className="h-4 w-4" />} tone="primary" />
              <KpiCard label="Avg Fit ratio" value={`${stats.fitRatio}%`} icon={<Target className="h-4 w-4" />} tone="success" />
              <KpiCard label="Avg gaps / candidate" value={stats.total ? (candidates.reduce((s, c) => s + (c.missing_skills?.length ?? 0), 0) / stats.total).toFixed(1) : "0"} icon={<AlertCircle className="h-4 w-4" />} tone="warning" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-5 lg:col-span-2">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Screenings over time</h3>
                  <span className="text-xs text-muted-foreground">{overTime.length} active days</span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overTime}>
                      <defs>
                        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.4} />
                          <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                      <Area type="monotone" dataKey="screenings" stroke={COLORS.primary} strokeWidth={2} fill="url(#g1)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="font-semibold mb-3">Outcome distribution</h3>
                <div className="h-64">
                  {distribution.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center pt-20">No analyzed candidates.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={distribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>
                          {distribution.map((d) => <Cell key={d.name} fill={d.color} />)}
                        </Pie>
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="p-5">
                <h3 className="font-semibold mb-1">Fit ratio per screening</h3>
                <p className="text-xs text-muted-foreground mb-3">Last {fitByScreening.length} screenings</p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fitByScreening}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="name" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                      <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} domain={[0, 100]} unit="%" />
                      <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} formatter={(v: number) => [`${v}%`, "Fit ratio"]} />
                      <Bar dataKey="ratio" fill={COLORS.fit} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="font-semibold mb-1">Most common skill gaps</h3>
                <p className="text-xs text-muted-foreground mb-3">Across all candidates</p>
                <div className="h-64">
                  {topMissing.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center pt-20">No skill gaps recorded.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topMissing} layout="vertical" margin={{ left: 12 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="skill" type="category" width={110} stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                        <Bar dataKey="count" fill={COLORS.primary} radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function KpiCard({ label, value, icon, tone }: { label: string; value: string | number; icon: React.ReactNode; tone: "primary" | "success" | "warning" }) {
  const bg = tone === "success" ? "bg-success/15 text-success" : tone === "warning" ? "bg-warning/15 text-warning" : "bg-primary/15 text-primary";
  return (
    <Card className="p-4 flex items-center justify-between">
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold mt-1 tabular-nums">{value}</p>
      </div>
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${bg}`}>{icon}</div>
    </Card>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useServerFn } from "@tanstack/react-start";
import { grantAdminByEmail, revokeAdmin } from "@/lib/admin.functions";
import { toast } from "sonner";
import { Loader2, Shield, Search, ArrowLeft, Plus, Copy, Trash2, Users, KeyRound, BarChart3, UserPlus, ShieldCheck, ScrollText } from "lucide-react";
import { BrandLoader } from "@/components/BrandLoader";

export const Route = createFileRoute("/admin")({ component: Admin });

type Row = {
  user_id: string;
  email: string | null;
  display_name: string | null;
  is_active: boolean;
  plan: string | null;
  expires_at: string | null;
  activated_at: string | null;
  screenings_used: number;
  screening_limit: number | null;
};

type AccessCode = {
  id: string;
  code: string;
  plan: string;
  duration_days: number;
  is_used: boolean;
  used_by: string | null;
  used_at: string | null;
  expires_at: string | null;
  created_at: string;
};

function Admin() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { nav({ to: "/login" }); return; }
    (async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      setIsAdmin(!!data);
      setChecking(false);
    })();
  }, [user, loading, nav]);

  if (loading || checking) {
    return <BrandLoader fullScreen />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="max-w-md w-full p-8 text-center space-y-3">
          <Shield className="h-10 w-10 mx-auto text-muted-foreground" />
          <h1 className="text-xl font-bold">Admins only</h1>
          <p className="text-sm text-muted-foreground">Your account doesn't have admin access.</p>
          <Link to="/dashboard"><Button variant="outline" size="sm">Back to dashboard</Button></Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-primary" />
            <h1 className="font-bold">Admin Panel</h1>
          </div>
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Tabs defaultValue="subs">
          <TabsList>
            <TabsTrigger value="subs"><Users className="h-4 w-4 mr-1" /> Subscriptions</TabsTrigger>
            <TabsTrigger value="codes"><KeyRound className="h-4 w-4 mr-1" /> Access Codes</TabsTrigger>
            <TabsTrigger value="roles"><ShieldCheck className="h-4 w-4 mr-1" /> Admins</TabsTrigger>
            <TabsTrigger value="stats"><BarChart3 className="h-4 w-4 mr-1" /> Stats</TabsTrigger>
            <TabsTrigger value="audit"><ScrollText className="h-4 w-4 mr-1" /> Audit Log</TabsTrigger>
          </TabsList>
          <TabsContent value="subs" className="mt-6"><SubscriptionsTab /></TabsContent>
          <TabsContent value="codes" className="mt-6"><CodesTab /></TabsContent>
          <TabsContent value="roles" className="mt-6"><RolesTab currentUserId={user!.id} /></TabsContent>
          <TabsContent value="stats" className="mt-6"><StatsTab /></TabsContent>
          <TabsContent value="audit" className="mt-6"><AuditTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

/* ───────── Subscriptions Tab ───────── */
function SubscriptionsTab() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [defaultLimit, setDefaultLimit] = useState<number>(50);
  const [defaultLimitInput, setDefaultLimitInput] = useState<string>("50");
  const [savingDefault, setSavingDefault] = useState(false);

  async function load() {
    setLoading(true);
    const { data: profiles } = await supabase.from("profiles").select("id, email, display_name");
    const { data: subs } = await supabase.from("subscriptions").select("user_id, is_active, plan, expires_at, activated_at, screening_limit");
    const { data: cands } = await supabase.from("candidates").select("user_id");
    const { data: setting } = await supabase.from("app_settings").select("value").eq("key", "default_free_screening_limit").maybeSingle();
    const def = Number(setting?.value ?? 50) || 50;
    setDefaultLimit(def);
    setDefaultLimitInput(String(def));

    const subMap = new Map((subs ?? []).map((s) => [s.user_id, s]));
    const usageMap = new Map<string, number>();
    (cands ?? []).forEach((c) => usageMap.set(c.user_id, (usageMap.get(c.user_id) ?? 0) + 1));

    const merged: Row[] = (profiles ?? []).map((p) => {
      const s = subMap.get(p.id);
      return {
        user_id: p.id,
        email: p.email,
        display_name: p.display_name,
        is_active: !!s?.is_active,
        plan: s?.plan ?? null,
        expires_at: s?.expires_at ?? null,
        activated_at: s?.activated_at ?? null,
        screenings_used: usageMap.get(p.id) ?? 0,
        screening_limit: (s as { screening_limit?: number | null } | undefined)?.screening_limit ?? null,
      };
    });
    merged.sort((a, b) => Number(b.is_active) - Number(a.is_active) || (a.email ?? "").localeCompare(b.email ?? ""));
    setRows(merged);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function saveDefaultLimit() {
    const n = Math.max(0, Math.floor(Number(defaultLimitInput)));
    if (!Number.isFinite(n)) return toast.error("Enter a valid number");
    setSavingDefault(true);
    const { error } = await supabase.from("app_settings").upsert({ key: "default_free_screening_limit", value: n as unknown as string, updated_at: new Date().toISOString() }, { onConflict: "key" });
    setSavingDefault(false);
    if (error) return toast.error("Failed", { description: error.message });
    toast.success(`Default free limit set to ${n}`);
    setDefaultLimit(n);
  }

  async function setLimit(row: Row, raw: string) {
    const trimmed = raw.trim();
    const value = trimmed === "" ? null : Math.max(0, Math.floor(Number(trimmed)));
    if (value !== null && !Number.isFinite(value)) return toast.error("Enter a valid number");
    setBusy(row.user_id);
    const { error } = await supabase.from("subscriptions").upsert({
      user_id: row.user_id,
      screening_limit: value,
      plan: row.plan ?? "free",
      is_active: row.is_active,
      activated_at: row.activated_at ?? new Date().toISOString(),
    }, { onConflict: "user_id" });
    setBusy(null);
    if (error) return toast.error("Failed", { description: error.message });
    toast.success(value === null ? "Override cleared" : `Limit set to ${value}`);
    load();
  }

  async function toggle(row: Row, next: boolean) {
    setBusy(row.user_id);
    const payload = {
      user_id: row.user_id,
      is_active: next,
      plan: next ? (row.plan && row.plan !== "free" ? row.plan : "pro") : "free",
      activated_at: next ? new Date().toISOString() : row.activated_at,
    };
    const { error } = await supabase.from("subscriptions").upsert(payload, { onConflict: "user_id" });
    setBusy(null);
    if (error) return toast.error("Failed", { description: error.message });
    toast.success(next ? "Upgraded to Pro" : "Reverted to Free");
    load();
  }

  async function setPlan(row: Row, plan: string) {
    setBusy(row.user_id);
    const { error } = await supabase.from("subscriptions").upsert({
      user_id: row.user_id, plan, is_active: true,
      activated_at: row.activated_at ?? new Date().toISOString(),
    }, { onConflict: "user_id" });
    setBusy(null);
    if (error) return toast.error("Failed", { description: error.message });
    toast.success(`Plan set to ${plan}`);
    load();
  }

  const filtered = rows.filter((r) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (r.email ?? "").toLowerCase().includes(s) || (r.display_name ?? "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <div className="text-sm font-medium">Default free screening limit</div>
          <div className="text-xs text-muted-foreground">Applied to free users without a per-user override.</div>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Input type="number" min={0} className="w-28 h-9" value={defaultLimitInput} onChange={(e) => setDefaultLimitInput(e.target.value)} />
          <Button size="sm" onClick={saveDefaultLimit} disabled={savingDefault || Number(defaultLimitInput) === defaultLimit}>
            {savingDefault ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </div>
      </Card>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by email or name…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      <Card className="divide-y">
        {loading && <div className="p-8 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>}
        {!loading && filtered.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No users found.</div>}
        {filtered.map((row) => {
          const effective = row.screening_limit ?? defaultLimit;
          const exhausted = row.plan === "free" && row.screenings_used >= effective;
          return (
          <div key={row.user_id} className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate">{row.display_name || row.email || row.user_id}</span>
                {row.plan === "free" && <Badge variant="outline">Free</Badge>}
                {row.plan && row.plan !== "free" && row.is_active && <Badge variant="default" className="capitalize">{row.plan}</Badge>}
                {!row.is_active && <Badge variant="secondary">Inactive</Badge>}
                {exhausted && <Badge variant="destructive">Limit reached</Badge>}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {row.email}
                <> · {row.screenings_used} screenings used</>
                {row.plan === "free" && <> / {effective}{row.screening_limit !== null && " (override)"}</>}
                {row.expires_at && <> · expires {new Date(row.expires_at).toLocaleDateString()}</>}
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {busy === row.user_id && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              <PerUserLimit row={row} defaultLimit={defaultLimit} disabled={busy === row.user_id} onSave={(v) => setLimit(row, v)} />
              <Select value={row.plan ?? "free"} onValueChange={(v) => setPlan(row, v)} disabled={busy === row.user_id}>
                <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="pro_monthly">Pro Monthly</SelectItem>
                  <SelectItem value="pro_yearly">Pro Yearly</SelectItem>
                  <SelectItem value="lifetime">Lifetime</SelectItem>
                  <SelectItem value="beta">Beta</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Active</span>
                <Switch checked={row.is_active} disabled={busy === row.user_id} onCheckedChange={(v) => toggle(row, v)} />
              </div>
            </div>
          </div>
        );})}
      </Card>
    </div>
  );
}

function PerUserLimit({ row, defaultLimit, disabled, onSave }: { row: Row; defaultLimit: number; disabled: boolean; onSave: (v: string) => void }) {
  const [val, setVal] = useState<string>(row.screening_limit !== null ? String(row.screening_limit) : "");
  useEffect(() => { setVal(row.screening_limit !== null ? String(row.screening_limit) : ""); }, [row.screening_limit]);
  const original = row.screening_limit !== null ? String(row.screening_limit) : "";
  const dirty = val !== original;
  return (
    <div className="flex items-center gap-1">
      <Input
        type="number"
        min={0}
        placeholder={`${defaultLimit}`}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        className="w-20 h-8"
        title="Per-user screening limit (blank = use default)"
        disabled={disabled}
      />
      <Button size="sm" variant="outline" className="h-8" disabled={disabled || !dirty} onClick={() => onSave(val)}>Save</Button>
    </div>
  );
}

/* ───────── Access Codes Tab ───────── */
function CodesTab() {
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [plan, setPlan] = useState("pro_monthly");
  const [days, setDays] = useState(30);
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("access_codes").select("*").order("created_at", { ascending: false });
    setCodes((data ?? []) as AccessCode[]);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function gen() {
    const s = "XXXX-XXXX".replace(/X/g, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]);
    setCode(s);
  }

  async function create() {
    const c = code.trim();
    if (!c) return toast.error("Enter or generate a code");
    setCreating(true);
    const { error } = await supabase.from("access_codes").insert({ code: c, plan, duration_days: days });
    setCreating(false);
    if (error) return toast.error("Failed", { description: error.message });
    toast.success("Code created");
    setCode("");
    load();
  }

  async function revoke(id: string) {
    if (!confirm("Delete this code?")) return;
    const { error } = await supabase.from("access_codes").delete().eq("id", id);
    if (error) return toast.error("Failed", { description: error.message });
    toast.success("Deleted");
    load();
  }

  return (
    <div className="space-y-6">
      <Card className="p-4 space-y-3">
        <h3 className="font-semibold flex items-center gap-2"><Plus className="h-4 w-4" /> Create access code</h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <div className="sm:col-span-2 flex gap-2">
            <Input placeholder="Code (e.g. PRO-ABC123)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="font-mono" />
            <Button type="button" variant="outline" onClick={gen}>Generate</Button>
          </div>
          <Select value={plan} onValueChange={setPlan}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pro_monthly">Pro Monthly</SelectItem>
              <SelectItem value="pro_yearly">Pro Yearly</SelectItem>
              <SelectItem value="lifetime">Lifetime</SelectItem>
              <SelectItem value="beta">Beta</SelectItem>
            </SelectContent>
          </Select>
          <Input type="number" min={1} value={days} onChange={(e) => setDays(parseInt(e.target.value) || 30)} placeholder="Duration (days)" />
        </div>
        <Button onClick={create} disabled={creating || !code.trim()}>
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create code"}
        </Button>
      </Card>

      <Card className="divide-y">
        {loading && <div className="p-8 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>}
        {!loading && codes.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No codes yet.</div>}
        {codes.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-medium">{c.code}</span>
                <Badge variant="outline" className="capitalize">{c.plan}</Badge>
                <Badge variant="secondary">{c.duration_days}d</Badge>
                {c.is_used ? <Badge variant="destructive">Used</Badge> : <Badge variant="default">Active</Badge>}
              </div>
              <div className="text-xs text-muted-foreground">
                Created {new Date(c.created_at).toLocaleDateString()}
                {c.used_at && <> · Used {new Date(c.used_at).toLocaleDateString()}</>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(c.code); toast.success("Copied"); }}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => revoke(c.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ───────── Stats Tab ───────── */
function StatsTab() {
  const [stats, setStats] = useState<{ total: number; active: number; free: number; paid: number; codesUsed: number; screenings: number } | null>(null);

  useEffect(() => {
    (async () => {
      const [{ count: total }, { data: subs }, { count: codesUsed }, { count: screenings }] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("subscriptions").select("is_active, plan"),
        supabase.from("access_codes").select("id", { count: "exact", head: true }).eq("is_used", true),
        supabase.from("candidates").select("id", { count: "exact", head: true }),
      ]);
      const active = (subs ?? []).filter((s) => s.is_active).length;
      const free = (subs ?? []).filter((s) => s.plan === "free").length;
      const paid = (subs ?? []).filter((s) => s.is_active && s.plan && s.plan !== "free").length;
      setStats({ total: total ?? 0, active, free, paid, codesUsed: codesUsed ?? 0, screenings: screenings ?? 0 });
    })();
  }, []);

  if (!stats) return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;

  const items = [
    { label: "Total users", value: stats.total },
    { label: "Active", value: stats.active },
    { label: "Free tier", value: stats.free },
    { label: "Paid", value: stats.paid },
    { label: "Codes redeemed", value: stats.codesUsed },
    { label: "CV screenings", value: stats.screenings },
  ];
  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
      {items.map((i) => (
        <Card key={i.label} className="p-5">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">{i.label}</div>
          <div className="text-3xl font-bold mt-1">{i.value}</div>
        </Card>
      ))}
    </div>
  );
}

/* ───────── Roles Tab ───────── */
type AdminRow = { user_id: string; email: string | null; display_name: string | null; created_at: string };

function RolesTab({ currentUserId }: { currentUserId: string }) {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const grant = useServerFn(grantAdminByEmail);
  const revoke = useServerFn(revokeAdmin);

  async function load() {
    setLoading(true);
    const { data: roles } = await supabase
      .from("user_roles")
      .select("user_id, created_at")
      .eq("role", "admin")
      .order("created_at", { ascending: true });
    const ids = (roles ?? []).map((r) => r.user_id);
    if (ids.length === 0) { setAdmins([]); setLoading(false); return; }
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, email, display_name")
      .in("id", ids);
    const profMap = new Map((profs ?? []).map((p) => [p.id, p]));
    setAdmins((roles ?? []).map((r) => {
      const p = profMap.get(r.user_id);
      return { user_id: r.user_id, email: p?.email ?? null, display_name: p?.display_name ?? null, created_at: r.created_at };
    }));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const v = email.trim();
    if (!v) return;
    setBusy(true);
    try {
      const res = await grant({ data: { email: v } });
      if (!res.ok) {
        toast.error(res.message ?? "Failed to grant admin");
      } else {
        toast.success(`Granted admin to ${res.email}`);
        setEmail("");
        load();
      }
    } catch (err) {
      toast.error("Failed", { description: (err as Error).message });
    } finally { setBusy(false); }
  }

  async function remove(row: AdminRow) {
    if (row.user_id === currentUserId) {
      toast.error("You can't revoke your own admin role.");
      return;
    }
    if (!confirm(`Revoke admin from ${row.email ?? row.user_id}?`)) return;
    try {
      const res = await revoke({ data: { userId: row.user_id } });
      if (!res.ok) { toast.error(res.message ?? "Failed"); return; }
      toast.success("Admin revoked");
      load();
    } catch (err) {
      toast.error("Failed", { description: (err as Error).message });
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-4 space-y-3">
        <h3 className="font-semibold flex items-center gap-2"><UserPlus className="h-4 w-4" /> Grant admin access</h3>
        <p className="text-xs text-muted-foreground">
          The user must already have signed up. Enter their account email below.
        </p>
        <form onSubmit={add} className="flex gap-2">
          <Input
            type="email"
            placeholder="user@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={255}
            autoComplete="off"
          />
          <Button type="submit" disabled={busy || !email.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Grant"}
          </Button>
        </form>
      </Card>

      <Card className="divide-y">
        <div className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wide">Current admins</div>
        {loading && <div className="p-8 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>}
        {!loading && admins.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No admins yet.</div>}
        {admins.map((a) => (
          <div key={a.user_id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">{a.display_name || a.email || a.user_id}</span>
                <Badge variant="default">admin</Badge>
                {a.user_id === currentUserId && <Badge variant="outline">you</Badge>}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {a.email} · since {new Date(a.created_at).toLocaleDateString()}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => remove(a)}
              disabled={a.user_id === currentUserId}
              title={a.user_id === currentUserId ? "Can't revoke yourself" : "Revoke admin"}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ───────── Audit Log Tab ───────── */
type AuditEntry = {
  id: string;
  user_id: string;
  filename: string;
  status: string;
  match_score: number | null;
  category: string | null;
  created_at: string;
  screening_id: string;
};
type AuditUserAgg = {
  user_id: string;
  email: string | null;
  display_name: string | null;
  total: number;
  done: number;
  failed: number;
  last_at: string;
};

function AuditTab() {
  const [byUser, setByUser] = useState<AuditUserAgg[]>([]);
  const [recent, setRecent] = useState<(AuditEntry & { email: string | null; display_name: string | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"users" | "recent">("users");

  async function load() {
    setLoading(true);
    const { data: cands } = await supabase
      .from("candidates")
      .select("id, user_id, filename, status, match_score, category, created_at, screening_id")
      .order("created_at", { ascending: false })
      .limit(2000);
    const ids = Array.from(new Set((cands ?? []).map((c) => c.user_id)));
    const { data: profs } = ids.length
      ? await supabase.from("profiles").select("id, email, display_name").in("id", ids)
      : { data: [] };
    const profMap = new Map((profs ?? []).map((p) => [p.id, p]));

    // Per-user aggregate
    const map = new Map<string, AuditUserAgg>();
    for (const c of cands ?? []) {
      const p = profMap.get(c.user_id);
      const cur = map.get(c.user_id) ?? {
        user_id: c.user_id,
        email: p?.email ?? null,
        display_name: p?.display_name ?? null,
        total: 0, done: 0, failed: 0,
        last_at: c.created_at,
      };
      cur.total += 1;
      if (c.status === "done") cur.done += 1;
      else if (c.status === "failed") cur.failed += 1;
      if (c.created_at > cur.last_at) cur.last_at = c.created_at;
      map.set(c.user_id, cur);
    }
    const agg = Array.from(map.values()).sort((a, b) => b.total - a.total);
    setByUser(agg);

    // Recent feed (latest 200)
    setRecent((cands ?? []).slice(0, 200).map((c) => {
      const p = profMap.get(c.user_id);
      return { ...(c as AuditEntry), email: p?.email ?? null, display_name: p?.display_name ?? null };
    }));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const filteredUsers = byUser.filter((u) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (u.email ?? "").toLowerCase().includes(s) || (u.display_name ?? "").toLowerCase().includes(s);
  });
  const filteredRecent = recent.filter((r) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (r.email ?? "").toLowerCase().includes(s)
      || (r.display_name ?? "").toLowerCase().includes(s)
      || (r.filename ?? "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="inline-flex rounded-md border bg-card">
          <button
            onClick={() => setView("users")}
            className={`px-3 py-1.5 text-sm rounded-l-md ${view === "users" ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
          >By user</button>
          <button
            onClick={() => setView("recent")}
            className={`px-3 py-1.5 text-sm rounded-r-md ${view === "recent" ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
          >Recent activity</button>
        </div>
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
        </Button>
      </div>

      <Card className="divide-y">
        {loading && <div className="p-8 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>}

        {!loading && view === "users" && (
          <>
            {filteredUsers.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No activity yet.</div>}
            {filteredUsers.map((u) => (
              <div key={u.user_id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{u.display_name || u.email || u.user_id}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {u.email} · last activity {new Date(u.last_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="default">{u.total} total</Badge>
                  <Badge variant="secondary">{u.done} done</Badge>
                  {u.failed > 0 && <Badge variant="destructive">{u.failed} failed</Badge>}
                </div>
              </div>
            ))}
          </>
        )}

        {!loading && view === "recent" && (
          <>
            {filteredRecent.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No activity yet.</div>}
            {filteredRecent.map((r) => (
              <div key={r.id} className="p-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{r.display_name || r.email || r.user_id}</span>
                    <span className="text-muted-foreground truncate font-mono text-xs">{r.filename}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  {r.match_score !== null && <Badge variant="outline">{r.match_score}%</Badge>}
                  {r.category && <Badge variant="secondary">{r.category}</Badge>}
                  {r.status === "done"
                    ? <Badge variant="default">done</Badge>
                    : <Badge variant="destructive">{r.status}</Badge>}
                </div>
              </div>
            ))}
          </>
        )}
      </Card>

      {!loading && (
        <p className="text-xs text-muted-foreground">
          Showing {view === "users" ? filteredUsers.length : filteredRecent.length} of {view === "users" ? byUser.length : recent.length} ({view === "recent" ? "latest 200" : "all-time"}).
        </p>
      )}
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { analyzeCandidate, type CandidateAnalysis } from "@/lib/analyze.functions";
import { parseFile, inspectImageQuality } from "@/lib/parse-files";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import {
  Upload, FileText, X, Sparkles, Loader2, LogOut, Plus, Search,
  Download, Mail, History, Sun, Moon, CheckCircle2, AlertCircle, XCircle, ChevronRight, GitCompare, TrendingUp, Package,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { generateInterviewQuestions, type InterviewQuestion } from "@/lib/interview.functions";
import { useT } from "@/lib/i18n";
import { BrandLoader } from "@/components/BrandLoader";
import hirebestIcon from "@/assets/hirebest-icon.png";

export const Route = createFileRoute("/dashboard")({
  component: Home,
  head: () => ({
    meta: [
      { title: "Dashboard — HireBest" },
      { name: "description", content: "Run new CV screenings and review your recent shortlists in your HireBest workspace." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Dashboard — HireBest" },
      { property: "og:description", content: "Your HireBest workspace." },
      { property: "og:url", content: "https://hirebest.online/dashboard" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/dashboard" }],
  }),
});

type UploadedFile = { id: string; file: File; size: number; status: "pending" | "parsing" | "ready" | "error"; text?: string; error?: string };

type CandidateRow = {
  id: string;
  filename: string;
  status: string;
  error_message: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  experience_years: number | null;
  matched_skills: string[];
  missing_skills: string[];
  match_score: number | null;
  category: "Fit" | "Maybe" | "Skip" | null;
  reasoning: string | null;
  highlights: string | null;
  raw_text?: string | null;
};

type Screening = { id: string; title: string; created_at: string };

const MAX_FILE_MB = 10;
const BATCH = 5;

function Home() {
  const { user, loading, signOut } = useAuth();
  const nav = useNavigate();
  const { t } = useT();
  const [subChecked, setSubChecked] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [usage, setUsage] = useState<{ used: number; limit: number | null }>({ used: 0, limit: null });
  useEffect(() => {
    if (loading) return;
    if (!user) { nav({ to: "/login" }); return; }
    (async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("is_active, plan, screening_limit")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!data?.is_active) { nav({ to: "/paywall" }); return; }
      setPlan(data.plan ?? null);

      if (data.plan === "free") {
        const { count } = await supabase
          .from("candidates")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id);
        const used = count ?? 0;
        let limit = (data as { screening_limit?: number | null }).screening_limit ?? null;
        if (limit === null) {
          const { data: setting } = await supabase
            .from("app_settings")
            .select("value")
            .eq("key", "default_free_screening_limit")
            .maybeSingle();
          limit = Number(setting?.value ?? 50) || 50;
        }
        setUsage({ used, limit });
        if (used >= limit) { nav({ to: "/pricing" }); return; }
      }
      setSubChecked(true);
    })();
  }, [user, loading, nav]);

  // theme
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("theme") === "dark";
    setDark(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);
  function toggleTheme() {
    const d = !dark; setDark(d);
    document.documentElement.classList.toggle("dark", d);
    localStorage.setItem("theme", d ? "dark" : "light");
  }

  // Screening title
  const [title, setTitle] = useState("");

  // JD
  const [jdText, setJdText] = useState("");
  const [jdFilename, setJdFilename] = useState<string | null>(null);
  useEffect(() => { const v = localStorage.getItem("jdText"); if (v) setJdText(v); }, []);
  useEffect(() => { localStorage.setItem("jdText", jdText); }, [jdText]);

  // CVs
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // analyze state
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, current: "" });
  const [screeningId, setScreeningId] = useState<string | null>(null);
  const [results, setResults] = useState<CandidateRow[]>([]);

  // recent
  const [recent, setRecent] = useState<Screening[]>([]);
  useEffect(() => {
    if (!user) return;
    supabase.from("screenings").select("id,title,created_at").order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setRecent((data ?? []) as Screening[]));
  }, [user, screeningId]);

  // server fn
  const analyze = useServerFn(analyzeCandidate);

  // JD upload
  async function onJdFile(f: File) {
    if (f.size > MAX_FILE_MB * 1024 * 1024) return toast.error(`Files must be < ${MAX_FILE_MB}MB`);
    try {
      const text = await parseFile(f);
      setJdText(text); setJdFilename(f.name);
      toast.success(`Parsed ${f.name}`);
    } catch (e) { toast.error((e as Error).message); }
  }

  // CV uploads
  async function addFiles(list: FileList | File[]) {
    const arr = Array.from(list);
    if (files.length + arr.length > 50) return toast.error("Max 50 CVs per screening");
    const next: UploadedFile[] = [];
    for (const f of arr) {
      if (f.size > MAX_FILE_MB * 1024 * 1024) { toast.error(`${f.name} > ${MAX_FILE_MB}MB`); continue; }
      // Image-quality pre-check (PNG/JPG/WEBP/SVG only). Warn but still allow.
      if (/\.(png|jpe?g|webp|svg)$/i.test(f.name)) {
        try {
          const q = await inspectImageQuality(f);
          if (q.warnings.length) {
            toast.warning(`${f.name}: ${q.warnings.join(" ")}`, { duration: 7000 });
          }
        } catch { /* non-fatal */ }
      }
      next.push({ id: crypto.randomUUID(), file: f, size: f.size, status: "pending" });
    }
    setFiles((p) => [...p, ...next]);
  }
  function removeFile(id: string) { setFiles((p) => p.filter((x) => x.id !== id)); }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
  }, [files]);

  // run analysis
  async function runAnalysis() {
    if (!jdText.trim()) return toast.error("Please add a Job Description first");
    if (files.length === 0) return toast.error("Please upload at least one CV");
    if (!user) return;
    if (plan === "free" && usage.limit !== null && usage.used + files.length > usage.limit) {
      toast.error(`Free tier limit: ${usage.limit} screenings (used ${usage.used}). Upgrade to continue.`);
      nav({ to: "/pricing" });
      return;
    }

    setAnalyzing(true);
    setProgress({ done: 0, total: files.length, current: "Preparing…" });

    // 1. Create screening row
    const finalTitle = title.trim() || jdFilename || `Screening ${new Date().toLocaleString()}`;
    const { data: scr, error: scrErr } = await supabase
      .from("screenings")
      .insert({ user_id: user.id, title: finalTitle, jd_text: jdText, jd_filename: jdFilename, status: "running" })
      .select().single();
    if (scrErr || !scr) { toast.error("Failed to create screening"); setAnalyzing(false); return; }
    setScreeningId(scr.id);

    // 2. Parse all files (and upload originals)
    const parsed: { id: string; filename: string; text: string; file: File }[] = [];
    for (const f of files) {
      try {
        const lower = f.file.name.toLowerCase();
        const isImage = /\.(png|jpe?g|webp|svg)$/.test(lower);
        setProgress((p) => ({ ...p, current: isImage ? `🔎 OCR-ing ${f.file.name}…` : `Reading ${f.file.name}` }));
        const text = await parseFile(f.file);
        if (!text || text.length < 30) throw new Error("CV appears empty / unreadable");
        parsed.push({ id: f.id, filename: f.file.name, text, file: f.file });
      } catch (e) {
        await supabase.from("candidates").insert({
          screening_id: scr.id, user_id: user.id, filename: f.file.name,
          status: "failed", error_message: (e as Error).message,
        });
      }
    }

    // 3. Upload files in background (don't block)
    parsed.forEach(async (p) => {
      const path = `${user.id}/${scr.id}/${p.id}-${p.file.name}`;
      await supabase.storage.from("resumes").upload(path, p.file, { upsert: true });
    });

    // 4. Analyze in parallel batches of 5
    let done = 0;
    const newResults: CandidateRow[] = [];
    for (let i = 0; i < parsed.length; i += BATCH) {
      const batch = parsed.slice(i, i + BATCH);
      setProgress({ done, total: parsed.length, current: `Analyzing ${done + 1}-${Math.min(done + batch.length, parsed.length)} of ${parsed.length}` });
      const settled = await Promise.all(
        batch.map((p) => analyze({ data: { jdText, resumeText: p.text, filename: p.filename } }))
      );
      for (let k = 0; k < settled.length; k++) {
        const r = settled[k]; const p = batch[k];
        if (r.ok) {
          const a: CandidateAnalysis = r.result;
          const { data } = await supabase.from("candidates").insert({
            screening_id: scr.id, user_id: user.id, filename: p.filename,
            name: a.name, email: a.email, phone: a.phone, experience_years: a.experience_years,
            matched_skills: a.matched_skills, missing_skills: a.missing_skills,
            match_score: a.match_score, category: a.category,
            reasoning: a.reasoning, highlights: a.highlights, status: "done",
            raw_text: p.text,
          }).select().single();
          if (data) newResults.push(data as unknown as CandidateRow);
        } else {
          const { data } = await supabase.from("candidates").insert({
            screening_id: scr.id, user_id: user.id, filename: p.filename,
            status: "failed", error_message: r.error, raw_text: p.text,
          }).select().single();
          if (data) newResults.push(data as unknown as CandidateRow);
        }
      }
      done += batch.length;
      setProgress({ done, total: parsed.length, current: `Analyzed ${done} of ${parsed.length}` });
    }

    await supabase.from("screenings").update({ status: "complete" }).eq("id", scr.id);
    setResults(newResults);
    setAnalyzing(false);
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.3 } });
    toast.success(`Analyzed ${parsed.length} CVs`);
    setTimeout(() => document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" }), 200);
  }

  // Cmd/Ctrl+Enter
  useEffect(() => {
    function k(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !analyzing) runAnalysis();
    }
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  async function loadScreening(id: string) {
    const { data: scr } = await supabase.from("screenings").select("*").eq("id", id).single();
    if (!scr) return;
    setJdText(scr.jd_text); setJdFilename(scr.jd_filename); setScreeningId(scr.id);
    setTitle(scr.title ?? "");
    const { data: cands } = await supabase.from("candidates").select("*").eq("screening_id", id).order("match_score", { ascending: false });
    setResults((cands ?? []) as unknown as CandidateRow[]);
    setFiles([]);
  }

  function newScreening() {
    setScreeningId(null); setResults([]); setFiles([]); setJdText(""); setJdFilename(null); setTitle("");
    localStorage.removeItem("jdText");
  }

  if (loading || !user || !subChecked) {
    return <BrandLoader fullScreen />;
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-sidebar text-sidebar-foreground">
        <div className="p-5 border-b border-sidebar-border flex items-center gap-2">
          <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={32} height={32} className="h-8 w-8 object-contain" draggable={false} />
            <span className="font-extrabold text-lg tracking-tight leading-none"><span className="text-foreground">Hire</span><span className="text-primary">Best</span></span>
        </div>
        <div className="p-3 space-y-2">
          <Button onClick={newScreening} className="w-full justify-start gap-2"><Plus className="h-4 w-4" /> {t("dash.newScreening")}</Button>
          <Button asChild variant="outline" className="w-full justify-start gap-2">
            <Link to="/analytics"><TrendingUp className="h-4 w-4" /> {t("dash.analytics")}</Link>
          </Button>
        </div>
        <div className="px-3 py-2 text-xs font-medium text-muted-foreground flex items-center gap-2"><History className="h-3 w-3" /> {t("dash.recent")}</div>
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {recent.map((s) => (
            <button key={s.id} onClick={() => loadScreening(s.id)}
              className={`w-full text-left px-3 py-2 rounded-md text-sm hover:bg-accent transition truncate ${screeningId === s.id ? "bg-accent text-accent-foreground" : ""}`}>
              {s.title}
            </button>
          ))}
          {recent.length === 0 && <p className="px-3 py-2 text-xs text-muted-foreground">{t("dash.noScreenings")}</p>}
        </div>
        <div className="p-3 border-t border-sidebar-border flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
              {(user.email?.[0] ?? "?").toUpperCase()}
            </div>
            <span className="text-xs text-muted-foreground truncate">{user.email}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out"><LogOut className="h-4 w-4" /></Button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        {/* Topbar */}
        <header className="border-b px-6 py-3 flex items-center justify-between bg-background/80 backdrop-blur sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <img src={hirebestIcon} alt="HireBest — AI Resume Screener Logo" width={32} height={32} className="md:hidden h-8 w-8 object-contain" draggable={false} />
            <h1 className="font-semibold">{screeningId ? t("dash.results") : t("dash.newScreening")}</h1>
          </div>
          <div className="flex items-center gap-2">
            {plan === "free" && usage.limit !== null && (
              <Link to="/pricing">
                <Badge variant={usage.used >= usage.limit * 0.8 ? "destructive" : "secondary"} className="cursor-pointer">
                  Free · {usage.used}/{usage.limit} used
                </Badge>
              </Link>
            )}
            {plan && plan !== "free" && <Badge variant="default" className="capitalize">{plan}</Badge>}
            <Link to="/orders">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <Package className="h-4 w-4" /> <span className="hidden sm:inline">Orders</span>
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        {results.length === 0 ? (
          <UploadView
            title={title} setTitle={setTitle}
            jdText={jdText} setJdText={setJdText}
            jdFilename={jdFilename} setJdFilename={setJdFilename}
            onJdFile={onJdFile}
            files={files} addFiles={addFiles} removeFile={removeFile} onDrop={onDrop}
            inputRef={inputRef}
            analyzing={analyzing} progress={progress}
            run={runAnalysis}
            plan={plan} usage={usage}
          />
        ) : (
          <ResultsView results={results} jdText={jdText} onNew={newScreening} />
        )}
      </main>
    </div>
  );
}

/* ───────────── Upload View ───────────── */
function UploadView(props: {
  title: string; setTitle: (s: string) => void;
  jdText: string; setJdText: (s: string) => void;
  jdFilename: string | null; setJdFilename: (s: string | null) => void;
  onJdFile: (f: File) => void;
  files: UploadedFile[]; addFiles: (l: FileList | File[]) => void; removeFile: (id: string) => void;
  onDrop: (e: React.DragEvent) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  analyzing: boolean; progress: { done: number; total: number; current: string };
  run: () => void;
  plan: string | null; usage: { used: number; limit: number | null };
}) {
  const { title, setTitle, jdText, setJdText, jdFilename, setJdFilename, onJdFile, files, addFiles, removeFile, onDrop, inputRef, analyzing, progress, run, plan, usage } = props;
  const { t } = useT();
  const jdRef = useRef<HTMLInputElement>(null);
  const eta = files.length > 0 ? Math.max(8, Math.round(files.length * 2)) : 0;
  const remaining = plan === "free" && usage.limit !== null ? Math.max(0, usage.limit - usage.used) : null;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Screening name + usage */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1 min-w-0">
          <label htmlFor="screening-name" className="text-xs font-medium text-muted-foreground">{t("dash.screeningName")}</label>
          <Input
            id="screening-name"
            placeholder={t("dash.screeningNamePh")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            className="mt-1"
          />
        </div>
        {plan === "free" && usage.limit !== null && (
          <div className="md:w-72 shrink-0">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium">{t("dash.screeningsUsed")}</span>
              <span className="text-muted-foreground">{usage.used} / {usage.limit}</span>
            </div>
            <Progress value={Math.min(100, (usage.used / usage.limit) * 100)} />
            <p className="text-xs text-muted-foreground mt-1">
              {remaining === 0 ? t("dash.limitReached") : `${remaining} ${t("dash.screeningsLeft")}`}
            </p>
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* JD */}
        <Card className="p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold">{t("dash.jdTitle")}</h2>
              <p className="text-xs text-muted-foreground">{t("dash.jdSubtitle")}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => jdRef.current?.click()}>
              <Upload className="h-3.5 w-3.5 mr-1" /> {t("dash.upload")}
            </Button>
            <input ref={jdRef} type="file" accept=".pdf,.docx,.txt" hidden
              onChange={(e) => e.target.files?.[0] && onJdFile(e.target.files[0])} />
          </div>
          {jdFilename && (
            <div className="mb-3 flex items-center justify-between text-xs bg-accent rounded-md px-3 py-2">
              <span className="flex items-center gap-2 text-accent-foreground"><FileText className="h-3 w-3" /> {jdFilename}</span>
              <button onClick={() => { setJdFilename(null); }} className="text-muted-foreground"><X className="h-3 w-3" /></button>
            </div>
          )}
          <Textarea
            aria-label="Job description"
            placeholder="Paste the full job description here…"
            value={jdText} onChange={(e) => setJdText(e.target.value)}
            className="flex-1 min-h-[320px] resize-none font-mono text-sm"
          />
          <div className="mt-2 text-xs text-muted-foreground flex justify-between">
            <span>{jdText.length} characters</span>
            <span>{jdText.split(/\s+/).filter(Boolean).length} words</span>
          </div>
        </Card>

        {/* CVs */}
        <Card className="p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold">{t("dash.cvsTitle")}</h2>
              <p className="text-xs text-muted-foreground">{t("dash.cvsSubtitle")}</p>
            </div>
            <Badge variant="secondary">{files.length} / 50</Badge>
          </div>

          <div
            onClick={() => inputRef.current?.click()}
            onDrop={onDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-accent/40 transition"
          >
            <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">{t("dash.dropHint")}</p>
            <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, PNG, JPG, SVG · max 10MB each</p>
            <input ref={inputRef} type="file" multiple accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.svg" hidden
              onChange={(e) => e.target.files && addFiles(e.target.files)} />
          </div>

          <div className="mt-4 space-y-2 flex-1 overflow-y-auto max-h-[260px]">
            {files.map((f) => (
              <div key={f.id} className="flex items-center justify-between bg-secondary/60 rounded-md px-3 py-2 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate">{f.file.name}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{(f.size / 1024).toFixed(0)} KB</span>
                </div>
                <button onClick={() => removeFile(f.id)} className="text-muted-foreground hover:text-destructive">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Analyze */}
      <div className="mt-8 text-center">
        {analyzing ? (
          <Card className="p-6 max-w-2xl mx-auto">
            <div className="flex items-center gap-3 mb-3">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <p className="text-sm font-medium">{progress.current}</p>
            </div>
            <Progress value={progress.total ? (progress.done / progress.total) * 100 : 0} />
            <p className="text-xs text-muted-foreground mt-2">{progress.done} of {progress.total} complete</p>
          </Card>
        ) : (
          <>
            <Button size="lg" className="px-10 h-12 text-base" onClick={run} disabled={!jdText.trim() || files.length === 0}>
              <Sparkles className="h-4 w-4 mr-2" /> {t("dash.analyze")} {files.length || ""}
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              {files.length > 0 ? `~${eta} seconds · ` : ""}Press ⌘/Ctrl + Enter
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────── Results View ───────────── */
function ResultsView({ results, jdText, onNew }: { results: CandidateRow[]; jdText: string; onNew: () => void }) {
  const { t } = useT();
  const [tab, setTab] = useState<"All" | "Fit" | "Maybe" | "Skip">("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"score" | "name" | "exp">("score");
  const [open, setOpen] = useState<CandidateRow | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [compareOpen, setCompareOpen] = useState(false);
  const [interviewFor, setInterviewFor] = useState<CandidateRow | null>(null);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 4) next.add(id);
      else { toast.error("Compare up to 4 candidates"); return prev; }
      return next;
    });
  }

  const counts = useMemo(() => ({
    all: results.length,
    fit: results.filter((r) => r.category === "Fit").length,
    maybe: results.filter((r) => r.category === "Maybe").length,
    skip: results.filter((r) => r.category === "Skip").length,
    failed: results.filter((r) => r.status === "failed").length,
  }), [results]);

  const filtered = useMemo(() => {
    let r = results.filter((x) => x.status === "done");
    if (tab !== "All") r = r.filter((x) => x.category === tab);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((x) =>
        (x.name ?? "").toLowerCase().includes(q) ||
        (x.matched_skills ?? []).some((s) => s.toLowerCase().includes(q))
      );
    }
    r = [...r];
    if (sort === "score") r.sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0));
    if (sort === "name") r.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    if (sort === "exp") r.sort((a, b) => (b.experience_years ?? 0) - (a.experience_years ?? 0));
    return r;
  }, [results, tab, search, sort]);

  const failed = results.filter((r) => r.status === "failed");

  function exportCsv() {
    const shortlist = results.filter((r) => r.category === "Fit" || r.category === "Maybe");
    const rows = [["Name", "Email", "Phone", "Experience (yrs)", "Score", "Category", "Highlights"]];
    for (const c of shortlist) {
      rows.push([c.name ?? "", c.email ?? "", c.phone ?? "", String(c.experience_years ?? ""), String(c.match_score ?? ""), c.category ?? "", c.highlights ?? ""]);
    }
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "shortlist.csv"; a.click();
    URL.revokeObjectURL(url);
  }
  function emailShortlist() {
    const emails = results.filter((r) => (r.category === "Fit" || r.category === "Maybe") && r.email).map((r) => r.email).join(",");
    window.location.href = `mailto:${emails}?subject=Interview invitation`;
  }

  return (
    <div id="results-section" className="p-6 max-w-7xl mx-auto">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label={t("res.total")} value={counts.all} color="bg-primary/10 text-primary" />
        <StatCard label={t("res.fit")} value={counts.fit} color="bg-success/15 text-success" icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label={t("res.maybe")} value={counts.maybe} color="bg-warning/15 text-warning" icon={<AlertCircle className="h-4 w-4" />} />
        <StatCard label={t("res.skip")} value={counts.skip} color="bg-destructive/15 text-destructive" icon={<XCircle className="h-4 w-4" />} />
      </div>

      <Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList>
              <TabsTrigger value="All">{t("res.all")} ({counts.all})</TabsTrigger>
              <TabsTrigger value="Fit">{t("res.fit")} ({counts.fit})</TabsTrigger>
              <TabsTrigger value="Maybe">{t("res.maybe")} ({counts.maybe})</TabsTrigger>
              <TabsTrigger value="Skip">{t("res.skip")} ({counts.skip})</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-2 flex-1 md:justify-end">
            <div className="relative flex-1 md:max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("res.searchPh")} className="pl-8" />
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value as any)}
              aria-label="Sort candidates"
              className="text-sm rounded-md border border-input bg-background h-9 px-2">
              <option value="score">{t("res.sortScore")}</option>
              <option value="name">{t("res.sortName")}</option>
              <option value="exp">{t("res.sortExp")}</option>
            </select>
            <Button
              variant={selected.size >= 2 ? "default" : "outline"}
              size="sm"
              onClick={() => selected.size >= 2 ? setCompareOpen(true) : toast.info(t("res.selectHint"))}
            >
              <GitCompare className="h-4 w-4 mr-1" /> {t("res.compare")}{selected.size > 0 ? ` (${selected.size})` : ""}
            </Button>
            <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-4 w-4 mr-1" /> {t("res.csv")}</Button>
            <Button variant="outline" size="sm" onClick={emailShortlist}><Mail className="h-4 w-4 mr-1" /> {t("res.email")}</Button>
            <Button size="sm" onClick={onNew}><Plus className="h-4 w-4 mr-1" /> {t("res.new")}</Button>
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((c, i) => (
            <CandidateRowItem
              key={c.id}
              c={c}
              index={i}
              onOpen={() => setOpen(c)}
              selected={selected.has(c.id)}
              onToggleSelect={() => toggleSelect(c.id)}
              onGenerateInterview={() => setInterviewFor(c)}
            />
          ))}
          {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-12">{t("res.noMatch")}</p>}
        </div>
      </Card>

      {failed.length > 0 && (
        <Card className="p-4 mt-6 border-destructive/30">
          <h3 className="font-semibold text-sm text-destructive mb-2">{t("res.couldNotProcess")} ({failed.length})</h3>
          <ul className="text-sm space-y-1">
            {failed.map((f) => <li key={f.id} className="text-muted-foreground">• {f.filename} — {f.error_message}</li>)}
          </ul>
        </Card>
      )}

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-w-2xl">
          {open && <CandidateDetail c={open} />}
        </DialogContent>
      </Dialog>

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-[min(96vw,1200px)] max-h-[90vh] overflow-hidden flex flex-col">
          <CompareView candidates={results.filter((r) => selected.has(r.id))} onClear={() => { setSelected(new Set()); setCompareOpen(false); }} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!interviewFor} onOpenChange={(v) => !v && setInterviewFor(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          {interviewFor && <InterviewQuestionsView c={interviewFor} jdText={jdText} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: number; color: string; icon?: React.ReactNode }) {
  return (
    <Card className="p-4 flex items-center justify-between">
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${color}`}>{icon ?? <FileText className="h-4 w-4" />}</div>
    </Card>
  );
}

function CategoryBadge({ c }: { c: string | null }) {
  const { t } = useT();
  if (c === "Fit") return <Badge className="bg-success text-success-foreground hover:bg-success/90">{t("res.fit")}</Badge>;
  if (c === "Maybe") return <Badge className="bg-warning text-warning-foreground hover:bg-warning/90">{t("res.maybe")}</Badge>;
  if (c === "Skip") return <Badge variant="destructive">{t("res.skip")}</Badge>;
  return <Badge variant="outline">—</Badge>;
}
function categoryBadge(c: string | null) {
  return <CategoryBadge c={c} />;
}

function ScoreRing({ score, color, delay = 0 }: { score: number; color: string; delay?: number }) {
  const [animated, setAnimated] = useState(0);
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  useEffect(() => {
    const t = setTimeout(() => {
      const start = performance.now();
      const duration = 900;
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setAnimated(Math.round(score * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
    return () => clearTimeout(t);
  }, [score, delay]);
  const offset = circumference - (animated / 100) * circumference;
  return (
    <div className="relative h-14 w-14 shrink-0">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} stroke="currentColor" className="text-muted/40" strokeWidth="4" fill="none" />
        <circle
          cx="28" cy="28" r={radius}
          stroke={color} strokeWidth="4" fill="none" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 60ms linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold tabular-nums" style={{ color }}>{animated}</span>
      </div>
    </div>
  );
}

function CandidateRowItem({ c, index, onOpen, selected, onToggleSelect, onGenerateInterview }: { c: CandidateRow; index: number; onOpen: () => void; selected: boolean; onToggleSelect: () => void; onGenerateInterview: () => void }) {
  const initials = (c.name ?? c.filename).split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  const score = c.match_score ?? 0;
  const ringColor = c.category === "Fit" ? "var(--success)" : c.category === "Maybe" ? "var(--warning)" : "var(--destructive)";
  const isFit = c.category === "Fit";
  return (
    <div
      className="group relative animate-fade-in"
      style={{ animationDelay: `${Math.min(index * 40, 400)}ms`, animationFillMode: "backwards" }}
    >
      {isFit && (
        <div
          className="absolute -inset-px rounded-xl opacity-70 group-hover:opacity-100 transition-opacity blur-[1px] -z-10"
          style={{ background: "linear-gradient(135deg, var(--success), var(--primary), var(--success))" }}
          aria-hidden
        />
      )}
      <div
        className={`relative w-full flex items-center gap-4 p-4 rounded-xl bg-card border transition-all duration-300 ease-out
          hover:-translate-y-0.5 hover:shadow-lg
          ${selected ? "ring-2 ring-primary border-primary/40" : isFit ? "border-transparent shadow-sm hover:shadow-success/20" : "border-border hover:border-primary/30 hover:shadow-primary/5"}`}
      >
        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Checkbox checked={selected} onCheckedChange={onToggleSelect} aria-label="Select for compare" />
        </div>
        <button onClick={onOpen} className="flex items-center gap-4 flex-1 min-w-0 text-left">
        <div
          className="h-11 w-11 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 transition-transform group-hover:scale-105"
          style={{
            background: isFit
              ? "linear-gradient(135deg, color-mix(in oklab, var(--success) 18%, transparent), color-mix(in oklab, var(--primary) 18%, transparent))"
              : "color-mix(in oklab, var(--primary) 10%, transparent)",
            color: "var(--primary)",
          }}
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{c.name ?? c.filename}</p>
          <p className="text-xs text-muted-foreground truncate">{c.email ?? "—"} · {c.experience_years ?? 0} yrs</p>
        </div>
        <div className="hidden md:flex items-center gap-1.5 max-w-xs flex-wrap justify-end">
          {(c.matched_skills ?? []).slice(0, 3).map((s) => <Badge key={s} variant="secondary" className="text-xs font-normal">{s}</Badge>)}
        </div>
        </button>
        <div className="flex items-center gap-3 shrink-0">
          <ScoreRing score={score} color={ringColor} delay={Math.min(index * 40, 400)} />
          {categoryBadge(c.category)}
          {isFit && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => { e.stopPropagation(); onGenerateInterview(); }}
              className="hidden sm:inline-flex border-success/40 text-success hover:bg-success/10 hover:text-success"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" /> {useT().t("res.interviewQs")}
            </Button>
          )}
          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </div>
  );
}

function CompareView({ candidates, onClear }: { candidates: CandidateRow[]; onClear: () => void }) {
  const skillCounts = new Map<string, number>();
  candidates.forEach((c) => {
    new Set((c.matched_skills ?? []).map((s) => s.toLowerCase())).forEach((s) => {
      skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1);
    });
  });
  const isOverlap = (skill: string) => (skillCounts.get(skill.toLowerCase()) ?? 0) === candidates.length && candidates.length >= 2;
  const isUnique = (skill: string) => (skillCounts.get(skill.toLowerCase()) ?? 0) === 1;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <GitCompare className="h-5 w-5 text-primary" />
          Compare candidates ({candidates.length})
        </DialogTitle>
      </DialogHeader>
      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 mb-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-success" /> Overlapping skill (all candidates)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Unique strength
        </span>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onClear}>Clear selection</Button>
      </div>
      <div className="overflow-auto flex-1">
        <div
          className="grid gap-4 min-w-fit"
          style={{ gridTemplateColumns: `repeat(${candidates.length}, minmax(240px, 1fr))` }}
        >
          {candidates.map((c) => (
            <div key={c.id} className="rounded-xl border bg-card p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{c.name ?? c.filename}</p>
                  <p className="text-xs text-muted-foreground truncate">{c.email ?? "—"}</p>
                </div>
                {categoryBadge(c.category)}
              </div>
              <div className="flex items-center gap-3">
                <div className="text-3xl font-bold tabular-nums" style={{ color: c.category === "Fit" ? "var(--success)" : c.category === "Maybe" ? "var(--warning)" : "var(--destructive)" }}>
                  {c.match_score ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">
                  <p>Score / 100</p>
                  <p>{c.experience_years ?? 0} yrs experience</p>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground tracking-wide mb-1.5">MATCHED SKILLS</p>
                <div className="flex flex-wrap gap-1.5">
                  {(c.matched_skills ?? []).length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                  {(c.matched_skills ?? []).map((s) => {
                    const overlap = isOverlap(s);
                    const unique = isUnique(s);
                    return (
                      <Badge
                        key={s}
                        className={
                          overlap
                            ? "bg-success/15 text-success border border-success/40 hover:bg-success/20"
                            : unique
                            ? "bg-primary/15 text-primary border border-primary/40 hover:bg-primary/20"
                            : "bg-secondary text-secondary-foreground border border-border"
                        }
                      >
                        {s}
                      </Badge>
                    );
                  })}
                </div>
              </div>
              {(c.missing_skills ?? []).length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground tracking-wide mb-1.5">SKILL GAPS</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(c.missing_skills ?? []).map((s) => (
                      <Badge key={s} variant="outline" className="border-destructive/40 text-destructive">{s}</Badge>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground tracking-wide mb-1.5">AI REASONING</p>
                <p className="text-sm leading-relaxed">{c.reasoning ?? "—"}</p>
              </div>
              {c.highlights && (
                <div className="bg-accent/60 rounded-md p-2.5 border border-accent">
                  <p className="text-[11px] font-semibold text-muted-foreground mb-1">HIGHLIGHT</p>
                  <p className="text-sm">{c.highlights}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function CandidateDetail({ c }: { c: CandidateRow }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3">
          <span>{c.name ?? c.filename}</span>
          {categoryBadge(c.category)}
          <span className="text-2xl font-bold ml-auto">{c.match_score}<span className="text-sm font-normal text-muted-foreground">/100</span></span>
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 mt-2">
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div><p className="text-muted-foreground text-xs">Email</p><p className="truncate">{c.email ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Phone</p><p>{c.phone ?? "—"}</p></div>
          <div><p className="text-muted-foreground text-xs">Experience</p><p>{c.experience_years ?? 0} yrs</p></div>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1.5">MATCHED SKILLS</p>
          <div className="flex flex-wrap gap-1.5">
            {(c.matched_skills ?? []).map((s) => <Badge key={s} className="bg-success/15 text-success border-success/30 hover:bg-success/20">{s}</Badge>)}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1.5">SKILL GAPS</p>
          <div className="flex flex-wrap gap-1.5">
            {(c.missing_skills ?? []).map((s) => <Badge key={s} variant="outline" className="border-destructive/40 text-destructive">{s}</Badge>)}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1.5">AI REASONING</p>
          <p className="text-sm leading-relaxed">{c.reasoning}</p>
        </div>
        {c.highlights && (
          <div className="bg-accent rounded-md p-3 border border-accent">
            <p className="text-xs font-medium text-muted-foreground mb-1">HIGHLIGHT</p>
            <p className="text-sm">{c.highlights}</p>
          </div>
        )}
        <p className="text-xs text-muted-foreground">Source file: {c.filename}</p>
        {c.raw_text && <ParsedTextSection text={c.raw_text} />}
      </div>
    </>
  );
}

function ParsedTextSection({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    toast.success("Parsed text copied");
  }
  return (
    <div className="border-t pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
      >
        <FileText className="h-3.5 w-3.5" />
        {open ? "Hide parsed text" : "View parsed text"}
        <span className="text-muted-foreground font-normal">({text.length.toLocaleString()} chars)</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <div className="flex justify-end">
            <Button size="sm" variant="ghost" onClick={copy}>Copy</Button>
          </div>
          <pre className="text-xs bg-muted/50 border rounded-md p-3 max-h-72 overflow-auto whitespace-pre-wrap font-mono leading-relaxed">
            {text}
          </pre>
        </div>
      )}
    </div>
  );
}

function InterviewQuestionsView({ c, jdText }: { c: CandidateRow; jdText: string }) {
  const generate = useServerFn(generateInterviewQuestions);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const run = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await generate({
        data: {
          jdText: jdText || "",
          candidateName: c.name,
          matchedSkills: c.matched_skills ?? [],
          missingSkills: c.missing_skills ?? [],
          reasoning: c.reasoning,
          experienceYears: c.experience_years,
        },
      });
      if (res.ok) setQuestions(res.questions);
      else setError(res.error);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [c, jdText, generate]);

  useEffect(() => { void run(); }, [run]);

  async function copyOne(idx: number, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    toast.success("Question copied");
    setTimeout(() => setCopiedIdx(null), 1500);
  }
  async function copyAll() {
    const text = questions.map((q, i) => `${i + 1}. ${q.question}\n   (${q.category}) — ${q.rationale}`).join("\n\n");
    await navigator.clipboard.writeText(text);
    toast.success("All 5 questions copied");
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Interview Questions — {c.name ?? c.filename}
        </DialogTitle>
      </DialogHeader>
      <div className="flex items-center justify-between gap-2 mt-1 mb-3">
        <p className="text-xs text-muted-foreground">Tailored to JD requirements and this candidate's gaps.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={run} disabled={loading}>
            <Loader2 className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : "hidden"}`} /> Regenerate
          </Button>
          <Button size="sm" onClick={copyAll} disabled={loading || questions.length === 0}>
            <Download className="h-3.5 w-3.5 mr-1" /> Copy all
          </Button>
        </div>
      </div>
      <div className="overflow-auto flex-1 space-y-3 pr-1">
        {loading && (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mb-2" />
            <p className="text-sm">Generating tailored questions…</p>
          </div>
        )}
        {error && !loading && (
          <Card className="p-4 border-destructive/30">
            <p className="text-sm text-destructive">{error}</p>
          </Card>
        )}
        {!loading && !error && questions.map((q, i) => (
          <Card key={i} className="p-4 animate-fade-in" style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}>
            <div className="flex items-start gap-3">
              <div className="h-7 w-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-sm font-medium leading-relaxed">{q.question}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px] font-normal">{q.category}</Badge>
                  <p className="text-xs text-muted-foreground">{q.rationale}</p>
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 shrink-0"
                onClick={() => copyOne(i, q.question)}
                aria-label="Copy question"
              >
                {copiedIdx === i ? <CheckCircle2 className="h-4 w-4 text-success" /> : <FileText className="h-4 w-4" />}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
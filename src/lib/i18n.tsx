import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";

export type Lang = "en" | "bn";

const dict = {
  en: {
    // Header / nav
    "nav.features": "Features",
    "nav.howItWorks": "How it works",
    "nav.pricing": "Pricing",
    "nav.analytics": "Analytics",
    "nav.login": "Log in",
    "nav.getStarted": "Get started",
    "nav.openDashboard": "Open Dashboard",

    // Landing hero
    "hero.badge": "Powered by Gemini & GPT — built for hiring teams",
    "hero.title1": "Hire the right person.",
    "hero.title2": "Skip the pile.",
    "hero.subtitle":
      "HireBest reads every CV against your job description, scores fit, surfaces missing skills, and writes interview questions — in the time it takes to brew coffee.",
    "hero.ctaPrimaryGuest": "Start Screening Free",
    "hero.ctaPrimaryUser": "Open Dashboard",
    "hero.ctaSecondary": "See how it works",
    "hero.benefit1": "No credit card",
    "hero.benefit2": "PDF, DOCX, PNG, SVG",
    "hero.benefit3": "Bulk batch screening",

    // Auth
    "auth.loginTitle": "Welcome back",
    "auth.loginSubtitle": "Sign in to continue screening candidates",
    "auth.signupTitle": "Create your account",
    "auth.signupSubtitle": "Start screening CVs in minutes",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.name": "Full name",
    "auth.signIn": "Sign in",
    "auth.signUp": "Sign up",
    "auth.haveAccount": "Already have an account?",
    "auth.noAccount": "Don't have an account?",
    "auth.continueGoogle": "Continue with Google",

    // Paywall
    "paywall.title": "Subscription required",
    "paywall.subtitle": "Unlock the full HireBest dashboard",
    "paywall.usedLabel": "Free screenings",
    "paywall.usedSuffix": "used",
    "paywall.limitReached":
      "You've reached your free limit. Redeem a code or upgrade to keep screening.",
    "paywall.haveCode": "Have an access code?",
    "paywall.redeem": "Redeem",
    "paywall.signOut": "Sign out",
    "paywall.backHome": "Back to home",

    // Dashboard
    "dash.newScreening": "New Screening",
    "dash.analytics": "Analytics",
    "dash.recent": "RECENT",
    "dash.noScreenings": "No screenings yet",
    "dash.results": "Screening Results",
    "dash.screeningName": "Screening name",
    "dash.screeningNamePh": "e.g. Senior Frontend Engineer — Q2",
    "dash.screeningsUsed": "Screenings used",
    "dash.screeningsLeft": "screenings left",
    "dash.limitReached": "Limit reached — upgrade to continue",
    "dash.jdTitle": "Job Description",
    "dash.jdSubtitle": "Paste or upload the JD you're hiring for",
    "dash.upload": "Upload",
    "dash.cvsTitle": "Candidate CVs",
    "dash.cvsSubtitle": "Drop up to 50 PDF or DOCX files",
    "dash.dropHint": "Drag CVs here or click to browse",
    "dash.analyze": "Analyze",
    "common.signOut": "Sign out",

    // Results
    "res.total": "Total",
    "res.fit": "Fit",
    "res.maybe": "Maybe",
    "res.skip": "Skip",
    "res.all": "All",
    "res.searchPh": "Search name or skill",
    "res.sortScore": "Sort: Score",
    "res.sortName": "Sort: Name",
    "res.sortExp": "Sort: Experience",
    "res.compare": "Compare",
    "res.csv": "CSV",
    "res.email": "Email",
    "res.new": "New",
    "res.noMatch": "No candidates match.",
    "res.couldNotProcess": "Could not process",
    "res.interviewQs": "Interview Qs",
    "res.selectHint": "Select 2–4 candidates to compare",
  },
  bn: {
    "nav.features": "ফিচারস",
    "nav.howItWorks": "কীভাবে কাজ করে",
    "nav.pricing": "মূল্য",
    "nav.analytics": "অ্যানালিটিক্স",
    "nav.login": "লগ ইন",
    "nav.getStarted": "শুরু করুন",
    "nav.openDashboard": "ড্যাশবোর্ড খুলুন",

    "hero.badge": "Gemini ও GPT দ্বারা চালিত — হায়ারিং টিমের জন্য তৈরি",
    "hero.title1": "সঠিক মানুষটিকে নিয়োগ দিন।",
    "hero.title2": "সিভির স্তূপ এড়িয়ে যান।",
    "hero.subtitle":
      "HireBest আপনার জব ডেসক্রিপশনের সাথে প্রতিটি সিভি মিলিয়ে দেখে, ফিট স্কোর দেয়, অনুপস্থিত স্কিল চিহ্নিত করে এবং ইন্টারভিউ প্রশ্ন তৈরি করে — এক কাপ কফি বানানোর সময়ের মধ্যেই।",
    "hero.ctaPrimaryGuest": "ফ্রি স্ক্রিনিং শুরু করুন",
    "hero.ctaPrimaryUser": "ড্যাশবোর্ড খুলুন",
    "hero.ctaSecondary": "কীভাবে কাজ করে দেখুন",
    "hero.benefit1": "কোনো ক্রেডিট কার্ড লাগবে না",
    "hero.benefit2": "PDF, DOCX, PNG, SVG",
    "hero.benefit3": "ব্যাচ স্ক্রিনিং",

    "auth.loginTitle": "আবার স্বাগতম",
    "auth.loginSubtitle": "প্রার্থী স্ক্রিনিং চালিয়ে যেতে সাইন ইন করুন",
    "auth.signupTitle": "অ্যাকাউন্ট তৈরি করুন",
    "auth.signupSubtitle": "কয়েক মিনিটেই সিভি স্ক্রিনিং শুরু করুন",
    "auth.email": "ইমেইল",
    "auth.password": "পাসওয়ার্ড",
    "auth.name": "পুরো নাম",
    "auth.signIn": "সাইন ইন",
    "auth.signUp": "সাইন আপ",
    "auth.haveAccount": "ইতিমধ্যে অ্যাকাউন্ট আছে?",
    "auth.noAccount": "অ্যাকাউন্ট নেই?",
    "auth.continueGoogle": "Google দিয়ে চালিয়ে যান",

    "paywall.title": "সাবস্ক্রিপশন প্রয়োজন",
    "paywall.subtitle": "HireBest ড্যাশবোর্ডের সম্পূর্ণ সুবিধা আনলক করুন",
    "paywall.usedLabel": "ফ্রি স্ক্রিনিং",
    "paywall.usedSuffix": "ব্যবহৃত",
    "paywall.limitReached":
      "আপনার ফ্রি লিমিট শেষ হয়েছে। স্ক্রিনিং চালিয়ে যেতে কোড রিডিম করুন বা আপগ্রেড করুন।",
    "paywall.haveCode": "অ্যাক্সেস কোড আছে?",
    "paywall.redeem": "রিডিম করুন",
    "paywall.signOut": "সাইন আউট",
    "paywall.backHome": "হোমে ফিরুন",

    "dash.newScreening": "নতুন স্ক্রিনিং",
    "dash.analytics": "অ্যানালিটিক্স",
    "dash.recent": "সাম্প্রতিক",
    "dash.noScreenings": "এখনো কোনো স্ক্রিনিং নেই",
    "dash.results": "স্ক্রিনিং ফলাফল",
    "dash.screeningName": "স্ক্রিনিংয়ের নাম",
    "dash.screeningNamePh": "যেমন: সিনিয়র ফ্রন্টএন্ড ইঞ্জিনিয়ার — Q2",
    "dash.screeningsUsed": "ব্যবহৃত স্ক্রিনিং",
    "dash.screeningsLeft": "স্ক্রিনিং বাকি",
    "dash.limitReached": "লিমিট শেষ — চালিয়ে যেতে আপগ্রেড করুন",
    "dash.jdTitle": "জব ডেসক্রিপশন",
    "dash.jdSubtitle": "যে পদের জন্য নিয়োগ করছেন সেই JD পেস্ট বা আপলোড করুন",
    "dash.upload": "আপলোড",
    "dash.cvsTitle": "প্রার্থীদের সিভি",
    "dash.cvsSubtitle": "৫০টি পর্যন্ত PDF বা DOCX ফাইল ড্রপ করুন",
    "dash.dropHint": "এখানে সিভি ড্র্যাগ করুন বা ব্রাউজ করতে ক্লিক করুন",
    "dash.analyze": "বিশ্লেষণ করুন",
    "common.signOut": "সাইন আউট",

    "res.total": "মোট",
    "res.fit": "ফিট",
    "res.maybe": "হতে পারে",
    "res.skip": "বাদ",
    "res.all": "সব",
    "res.searchPh": "নাম বা স্কিল খুঁজুন",
    "res.sortScore": "সাজান: স্কোর",
    "res.sortName": "সাজান: নাম",
    "res.sortExp": "সাজান: অভিজ্ঞতা",
    "res.compare": "তুলনা",
    "res.csv": "CSV",
    "res.email": "ইমেইল",
    "res.new": "নতুন",
    "res.noMatch": "কোনো প্রার্থী মেলেনি।",
    "res.couldNotProcess": "প্রসেস করা যায়নি",
    "res.interviewQs": "ইন্টারভিউ প্রশ্ন",
    "res.selectHint": "তুলনার জন্য ২–৪ জন প্রার্থী নির্বাচন করুন",
  },
} as const;

export type TKey = keyof typeof dict["en"];

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string };
const LangCtx = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = (typeof window !== "undefined" && localStorage.getItem("lang")) as Lang | null;
    if (saved === "en" || saved === "bn") setLangState(saved);
    else if (typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("bn")) {
      setLangState("bn");
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = lang;
  }, [lang]);

  function setLang(l: Lang) {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("lang", l);
  }

  const t = (k: TKey) => dict[lang][k] ?? dict.en[k] ?? k;

  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

export function useT() {
  const ctx = useContext(LangCtx);
  if (!ctx) throw new Error("useT must be used inside LanguageProvider");
  return ctx;
}

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useT();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLang(lang === "en" ? "bn" : "en")}
      className={`gap-1.5 ${className}`}
      aria-label="Change language"
      title={lang === "en" ? "বাংলায় দেখুন" : "View in English"}
    >
      <Languages className="h-3.5 w-3.5" />
      <span className="font-semibold">{lang === "en" ? "EN" : "বাং"}</span>
    </Button>
  );
}

/** Floating fixed-position button for pages without their own toggle slot. */
export function FloatingLanguageToggle() {
  return (
    <div className="fixed bottom-4 right-4 z-50">
      <LanguageToggle className="shadow-lg bg-background/90 backdrop-blur" />
    </div>
  );
}

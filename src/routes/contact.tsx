import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, Mail, MessageCircle, Sparkles, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import hirebestIcon from "@/assets/hirebest-icon.png";

const WHATSAPP_NUMBER = "+8801324419060";
const WHATSAPP_DIGITS = "8801324419060";
const EMAIL_ADDRESS = "contact@hirebest.online";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Contact HireBest — Talk to us on WhatsApp or Email" },
      {
        name: "description",
        content:
          "Get in touch with HireBest. Reach us on WhatsApp at +8801324419060 or email contact@hirebest.online.",
      },
      { property: "og:title", content: "Contact HireBest" },
      {
        property: "og:description",
        content: "WhatsApp +8801324419060 · Email contact@hirebest.online",
      },
      { property: "og:url", content: "https://hirebest.online/contact" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/contact" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact HireBest",
          url: "https://hirebest.online/contact",
          mainEntity: {
            "@type": "Organization",
            name: "HireBest",
            email: "contact@hirebest.online",
            telephone: "+8801324419060",
            contactPoint: {
              "@type": "ContactPoint",
              email: "contact@hirebest.online",
              telephone: "+8801324419060",
              contactType: "customer support",
              availableLanguage: ["English", "Bengali"],
            },
          },
        }),
      },
    ],
  }),
});

function ContactPage() {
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
          <Link
            to="/"
            className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-10"
        >
          <Badge variant="secondary" className="mb-3">
            Contact
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
            We'd love to hear <span className="text-primary">from you</span>
          </h1>
          <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
            Questions about plans, custom builds, or your existing order? Reach
            out — we usually reply within a few hours.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-5">
          <ContactCard
            icon={<MessageCircle className="h-5 w-5" />}
            label="WhatsApp"
            value={WHATSAPP_NUMBER}
            href={`https://wa.me/${WHATSAPP_DIGITS}`}
            cta="Open chat"
            external
          />
          <ContactCard
            icon={<Mail className="h-5 w-5" />}
            label="Email"
            value={EMAIL_ADDRESS}
            href={`mailto:${EMAIL_ADDRESS}`}
            cta="Send email"
          />
        </div>

        <p className="mt-10 text-center text-sm text-muted-foreground">
          Prefer to start an order?{" "}
          <Link to="/pricing" className="text-primary underline underline-offset-2 hover:no-underline">
            See pricing →
          </Link>
        </p>
      </main>

      <footer className="border-t border-border/40 py-8 text-sm text-muted-foreground mt-10">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <span>© {new Date().getFullYear()} HireBest. All rights reserved.</span>
          <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center">
            <Link to="/privacy-policy" className="hover:text-foreground">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-foreground">
              Terms &amp; Conditions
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

function ContactCard({
  icon,
  label,
  value,
  href,
  cta,
  external,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  href: string;
  cta: string;
  external?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  return (
    <Card className="p-6 flex flex-col gap-4 border-border/60 hover:border-primary/40 transition-colors">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="h-9 w-9 rounded-lg bg-primary/10 text-primary grid place-items-center">
          {icon}
        </span>
        <span className="uppercase tracking-wider text-xs font-medium">{label}</span>
      </div>
      <p className="text-lg font-semibold tracking-tight break-all">{value}</p>
      <div className="flex gap-2 mt-auto">
        <Button asChild className="flex-1">
          <a
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
          >
            {cta}
          </a>
        </Button>
        <Button variant="outline" size="icon" onClick={onCopy} aria-label={`Copy ${label}`}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
    </Card>
  );
}
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Eye, Loader2, RefreshCw, Send, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  sendTestAuthEmail,
  listTestAuthEmailLog,
  getTestEmailDetails,
  type TestEmailLogEntry,
  type TestEmailDetails,
  type TestEmailCreatedRow,
} from "@/lib/email-test.functions";

export const Route = createFileRoute("/admin/email-test")({
  head: () => ({
    meta: [
      { title: "Test Auth Emails — Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: EmailTestPage,
});

const TEMPLATE_OPTIONS = [
  { value: "signup", label: "Signup confirmation" },
  { value: "invite", label: "Invite" },
  { value: "magiclink", label: "Magic link" },
  { value: "recovery", label: "Password recovery" },
  { value: "email_change", label: "Email change" },
  { value: "reauthentication", label: "Reauthentication" },
];

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  sent: "default",
  pending: "secondary",
  failed: "destructive",
  dlq: "destructive",
  bounced: "destructive",
  complained: "destructive",
  suppressed: "outline",
};

function EmailTestPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  const sendFn = useServerFn(sendTestAuthEmail);
  const listFn = useServerFn(listTestAuthEmailLog);
  const detailsFn = useServerFn(getTestEmailDetails);

  const [type, setType] = useState<string>("signup");
  const [recipient, setRecipient] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [loadingLog, setLoadingLog] = useState(false);
  const [entries, setEntries] = useState<TestEmailLogEntry[]>([]);
  const [details, setDetails] = useState<TestEmailDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [confirmRows, setConfirmRows] = useState<TestEmailCreatedRow[] | null>(null);
  const [confirmMessageId, setConfirmMessageId] = useState<string | null>(null);

  const openDetails = async (messageId: string) => {
    setDetailsOpen(true);
    setDetails(null);
    setDetailsLoading(true);
    try {
      const res = await detailsFn({ data: { messageId } });
      setDetails(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load details");
      setDetailsOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      setIsAdmin(!!data);
    })();
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user?.email && !recipient) setRecipient(user.email);
  }, [user, recipient]);

  const refresh = useMemo(
    () => async () => {
      setLoadingLog(true);
      try {
        const res = await listFn();
        setEntries(res.entries);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load log");
      } finally {
        setLoadingLog(false);
      }
    },
    [listFn],
  );

  useEffect(() => {
    if (isAdmin) refresh();
  }, [isAdmin, refresh]);

  // Auto-refresh every 5s while there are pending entries.
  useEffect(() => {
    if (!isAdmin) return;
    const hasPending = entries.some((e) => e.status === "pending");
    if (!hasPending) return;
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [entries, isAdmin, refresh]);

  if (authLoading || isAdmin === null) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto max-w-xl py-16 px-4 text-center">
        <ShieldAlert className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-xl font-semibold mb-2">Admins only</h1>
        <p className="text-muted-foreground mb-6">
          You need an admin role to access the test email console.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient.trim()) {
      toast.error("Enter a recipient email");
      return;
    }
    setSending(true);
    try {
      const res = await sendFn({ data: { type, recipient: recipient.trim() } });
      toast.success(`Test email queued to ${recipient.trim()}`);
      setConfirmMessageId(res.messageId);
      setConfirmRows(res.created ?? []);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send test email");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container mx-auto max-w-4xl py-10 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
            <Link to="/admin">
              <ArrowLeft className="h-4 w-4 mr-1" /> Admin
            </Link>
          </Button>
          <h1 className="text-3xl font-bold">Test Auth Emails</h1>
          <p className="text-muted-foreground">
            Send a test of each auth template to your inbox and track delivery.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/email-preview">Preview templates</Link>
        </Button>
      </div>

      <Card className="p-6 mb-8">
        <form onSubmit={handleSend} className="grid gap-4 md:grid-cols-[1fr_1.5fr_auto] md:items-end">
          <div>
            <label className="text-sm font-medium block mb-2">Template</label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEMPLATE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Recipient</label>
            <Input
              type="email"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <Button type="submit" disabled={sending}>
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="ml-2">Send test</span>
          </Button>
        </form>
      </Card>

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">Delivery log</h2>
        <Button variant="outline" size="sm" onClick={refresh} disabled={loadingLog}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loadingLog ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Template</TableHead>
              <TableHead>Recipient</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>When</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Headers</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No emails yet. Send a test above.
                </TableCell>
              </TableRow>
            ) : (
              entries.map((e) => (
                <TableRow key={e.message_id}>
                  <TableCell className="font-mono text-xs">{e.template_name}</TableCell>
                  <TableCell>{e.recipient_email}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[e.status] ?? "outline"}>{e.status}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(e.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs text-destructive max-w-xs truncate">
                    {e.error_message ?? ""}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDetails(e.message_id)}
                    >
                      <Eye className="h-4 w-4 mr-1" /> View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Email headers</DialogTitle>
            <DialogDescription>
              Envelope queued for delivery. Use this to verify Reply-To and BCC.
            </DialogDescription>
          </DialogHeader>
          {detailsLoading || !details ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-5 text-sm">
              <EnvelopeBlock title="Original email" envelope={details.envelope} />
              <EnvelopeBlock
                title="BCC copy (admin inbox)"
                envelope={details.bcc?.envelope ?? null}
                empty="No BCC was queued for this message."
              />
              <details className="rounded-md border bg-muted/30 p-3">
                <summary className="cursor-pointer text-xs text-muted-foreground">
                  Raw metadata JSON
                </summary>
                <pre className="mt-2 max-h-64 overflow-auto text-xs">{details.metadata_json}</pre>
              </details>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmRows !== null}
        onOpenChange={(o) => {
          if (!o) {
            setConfirmRows(null);
            setConfirmMessageId(null);
          }
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              Test email queued
            </DialogTitle>
            <DialogDescription>
              The following entries were just created in <code>email_send_log</code>.
            </DialogDescription>
          </DialogHeader>
          {confirmRows && confirmRows.length > 0 ? (
            <div className="space-y-2">
              {confirmRows.map((row) => (
                <div
                  key={row.message_id}
                  className="flex items-start justify-between gap-3 rounded-md border p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        variant={
                          row.kind === "original"
                            ? "default"
                            : row.kind === "bcc"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {row.kind === "original"
                          ? "Original"
                          : row.kind === "bcc"
                            ? "BCC copy"
                            : row.kind}
                      </Badge>
                      <span className="font-mono text-xs">{row.template_name}</span>
                    </div>
                    <div className="text-sm truncate">→ {row.recipient_email}</div>
                    <div className="font-mono text-[11px] text-muted-foreground truncate">
                      {row.message_id}
                    </div>
                  </div>
                  <Badge variant={STATUS_VARIANT[row.status] ?? "outline"}>{row.status}</Badge>
                </div>
              ))}
              {confirmMessageId && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => {
                    const id = confirmMessageId;
                    setConfirmRows(null);
                    setConfirmMessageId(null);
                    openDetails(id);
                  }}
                >
                  <Eye className="h-4 w-4 mr-2" /> View headers (Reply-To / BCC)
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No log entries were recorded.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EnvelopeBlock({
  title,
  envelope,
  empty,
}: {
  title: string;
  envelope: TestEmailDetails["envelope"];
  empty?: string;
}) {
  if (!envelope) {
    return (
      <div>
        <h3 className="font-semibold mb-2">{title}</h3>
        <p className="text-xs text-muted-foreground">
          {empty ?? "No envelope recorded for this entry."}
        </p>
      </div>
    );
  }
  const rows: Array<[string, string | null]> = [
    ["From", envelope.from],
    ["To", envelope.to],
    ["Reply-To", envelope.reply_to ?? "(none)"],
    ["Subject", envelope.subject],
    ["Label", envelope.label],
    ["Queue", envelope.queue],
    ["Sender domain", envelope.sender_domain],
  ];
  return (
    <div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <div className="rounded-md border divide-y font-mono text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
            <span className="text-muted-foreground">{k}</span>
            <span className="break-all">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

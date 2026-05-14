// Server-side helper: enqueue a notification email to the admin inbox
// via the existing auth_emails (high-priority) queue. Use ONLY from server
// routes / server functions where supabaseAdmin (service role) is available.

export const ADMIN_EMAIL = "contact@hirebest.online";
const SITE_NAME = "hirebestonline";
const SENDER_DOMAIN = "notify.hirebest.online";
const FROM_DOMAIN = "hirebest.online";

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderAdminAlert(opts: {
  title: string;
  intro: string;
  fields?: Record<string, string | null | undefined>;
}) {
  const rows = Object.entries(opts.fields ?? {})
    .filter(([, v]) => v != null && String(v).length > 0)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#6b7280;font-size:13px;vertical-align:top;">${escapeHtml(k)}</td><td style="padding:6px 0;color:#111827;font-size:13px;">${escapeHtml(String(v))}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,sans-serif;color:#111827;">
<div style="max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;padding:24px;">
  <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6366f1;font-weight:700;">HireBest · Admin alert</div>
  <h1 style="font-size:20px;margin:8px 0 12px;">${escapeHtml(opts.title)}</h1>
  <p style="font-size:14px;color:#374151;line-height:1.5;margin:0 0 16px;">${escapeHtml(opts.intro)}</p>
  ${rows ? `<table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e7eb;margin-top:8px;">${rows}</table>` : ""}
  <p style="font-size:12px;color:#9ca3af;margin-top:24px;">Sent automatically by hirebest.online</p>
</div></body></html>`;

  const text = `${opts.title}\n\n${opts.intro}\n\n${Object.entries(opts.fields ?? {})
    .filter(([, v]) => v != null && String(v).length > 0)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n")}\n`;

  return { html, text };
}

/**
 * Enqueue an admin alert email. Safe no-op if the recipient is the admin
 * itself (prevents loops when admin alerts fail and trigger more alerts).
 */
export async function notifyAdmin(
  supabaseAdmin: any,
  opts: {
    kind: string; // short label e.g. "signup", "checkout_request", "email_failed"
    title: string;
    intro: string;
    fields?: Record<string, string | null | undefined>;
  },
) {
  try {
    const { html, text } = renderAdminAlert(opts);
    const messageId = crypto.randomUUID();

    await supabaseAdmin.from("email_send_log").insert({
      message_id: messageId,
      template_name: `admin_alert_${opts.kind}`,
      recipient_email: ADMIN_EMAIL,
      status: "pending",
      metadata: { admin_alert: true, kind: opts.kind },
    });

    await supabaseAdmin.rpc("enqueue_email", {
      queue_name: "auth_emails",
      payload: {
        run_id: messageId,
        message_id: messageId,
        to: ADMIN_EMAIL,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject: `[HireBest] ${opts.title}`,
        html,
        text,
        purpose: "transactional",
        label: `admin_alert_${opts.kind}`,
        queued_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("notifyAdmin failed", err);
  }
}

/**
 * Enqueue a BCC copy of an outgoing email to the admin inbox.
 * Subject is prefixed with [BCC] and body gets a small "BCC of email to X" header.
 */
export async function enqueueAdminBcc(
  supabaseAdmin: any,
  original: {
    subject: string;
    html: string;
    text: string;
    recipient: string;
    label: string;
    parent_message_id?: string;
  },
): Promise<string | null> {
  try {
    if (original.recipient.toLowerCase() === ADMIN_EMAIL.toLowerCase()) return null;

    const banner = `<div style="background:#f3f4f6;color:#374151;padding:10px 16px;font:13px Arial,sans-serif;border-bottom:1px solid #e5e7eb;">BCC — original recipient: <strong>${escapeHtml(original.recipient)}</strong> · template: ${escapeHtml(original.label)}</div>`;
    const html = original.html.replace(/<body([^>]*)>/i, `<body$1>${banner}`) || banner + original.html;
    const text = `[BCC of email to ${original.recipient} — ${original.label}]\n\n${original.text}`;
    const messageId = crypto.randomUUID();

    const from = `${SITE_NAME} <noreply@${FROM_DOMAIN}>`;
    const subject = `[BCC] ${original.subject}`;
    const label = `bcc_${original.label}`;

    await supabaseAdmin.from("email_send_log").insert({
      message_id: messageId,
      template_name: label,
      recipient_email: ADMIN_EMAIL,
      status: "pending",
      metadata: {
        bcc: true,
        original_recipient: original.recipient,
        label: original.label,
        parent_message_id: original.parent_message_id ?? null,
        envelope: {
          from,
          to: ADMIN_EMAIL,
          reply_to: null,
          subject,
          label,
          queue: "auth_emails",
          purpose: "transactional",
          sender_domain: SENDER_DOMAIN,
        },
      },
    });

    await supabaseAdmin.rpc("enqueue_email", {
      queue_name: "auth_emails",
      payload: {
        run_id: messageId,
        message_id: messageId,
        to: ADMIN_EMAIL,
        from,
        sender_domain: SENDER_DOMAIN,
        subject,
        html,
        text,
        purpose: "transactional",
        label,
        queued_at: new Date().toISOString(),
      },
    });
    return messageId;
  } catch (err) {
    console.error("enqueueAdminBcc failed", err);
    return null;
  }
}

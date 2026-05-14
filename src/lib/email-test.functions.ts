import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { SignupEmail } from "@/lib/email-templates/signup";
import { InviteEmail } from "@/lib/email-templates/invite";
import { MagicLinkEmail } from "@/lib/email-templates/magic-link";
import { RecoveryEmail } from "@/lib/email-templates/recovery";
import { EmailChangeEmail } from "@/lib/email-templates/email-change";
import { ReauthenticationEmail } from "@/lib/email-templates/reauthentication";
import { ADMIN_EMAIL, enqueueAdminBcc } from "@/lib/admin-notify.server";

const SITE_NAME = "hirebestonline";
const SENDER_DOMAIN = "notify.hirebest.online";
const ROOT_DOMAIN = "hirebest.online";
const FROM_DOMAIN = "hirebest.online";
const SAMPLE_URL = "https://hirebestonline.lovable.app";

const TEMPLATES: Record<string, { Component: React.ComponentType<any>; subject: string }> = {
  signup: { Component: SignupEmail, subject: "[TEST] Confirm your email" },
  invite: { Component: InviteEmail, subject: "[TEST] You've been invited" },
  magiclink: { Component: MagicLinkEmail, subject: "[TEST] Your login link" },
  recovery: { Component: RecoveryEmail, subject: "[TEST] Reset your password" },
  email_change: { Component: EmailChangeEmail, subject: "[TEST] Confirm your new email" },
  reauthentication: { Component: ReauthenticationEmail, subject: "[TEST] Your verification code" },
};

const TEMPLATE_KEYS = Object.keys(TEMPLATES) as Array<keyof typeof TEMPLATES>;

async function assertAdmin(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) {
    throw new Response("Forbidden: admin role required", { status: 403 });
  }
}

function buildProps(type: string, recipient: string) {
  return {
    siteName: SITE_NAME,
    siteUrl: `https://${ROOT_DOMAIN}`,
    recipient,
    confirmationUrl: SAMPLE_URL,
    token: "123456",
    email: recipient,
    oldEmail: recipient,
    newEmail: recipient,
  };
}

export const sendTestAuthEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { type: string; recipient: string }) =>
    z
      .object({
        type: z.enum(TEMPLATE_KEYS as [string, ...string[]]),
        recipient: z.string().trim().email().max(255),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);

    const tpl = TEMPLATES[data.type];
    const element = React.createElement(tpl.Component, buildProps(data.type, data.recipient));
    const html = await render(element);
    const text = await render(element, { plainText: true });

    const messageId = crypto.randomUUID();
    const fromAddress = `${SITE_NAME} <noreply@${FROM_DOMAIN}>`;

    const envelope = {
      from: fromAddress,
      to: data.recipient,
      reply_to: ADMIN_EMAIL,
      subject: tpl.subject,
      label: data.type,
      queue: "auth_emails",
      purpose: "transactional",
      sender_domain: SENDER_DOMAIN,
    };

    await (supabaseAdmin as any).from("email_send_log").insert({
      message_id: messageId,
      template_name: data.type,
      recipient_email: data.recipient,
      status: "pending",
      metadata: { test: true, sent_by: context.userId, envelope },
    });

    const { error: enqueueError } = await (supabaseAdmin as any).rpc("enqueue_email", {
      queue_name: "auth_emails",
      payload: {
        run_id: messageId,
        message_id: messageId,
        to: data.recipient,
        from: fromAddress,
        sender_domain: SENDER_DOMAIN,
        subject: tpl.subject,
        html,
        text,
        purpose: "transactional",
        label: data.type,
        reply_to: ADMIN_EMAIL,
        queued_at: new Date().toISOString(),
      },
    });

    if (enqueueError) {
      await (supabaseAdmin as any).from("email_send_log").insert({
        message_id: messageId,
        template_name: data.type,
        recipient_email: data.recipient,
        status: "failed",
        error_message: enqueueError.message ?? "Failed to enqueue email",
      });
      throw new Error(enqueueError.message ?? "Failed to enqueue email");
    }

    const bccMessageId = await enqueueAdminBcc(supabaseAdmin, {
      subject: tpl.subject,
      html,
      text,
      recipient: data.recipient,
      label: `test_${data.type}`,
      parent_message_id: messageId,
    });

    // Link BCC back to parent for easy lookup in the UI.
    if (bccMessageId) {
      await (supabaseAdmin as any)
        .from("email_send_log")
        .update({ metadata: { test: true, sent_by: context.userId, envelope, bcc_message_id: bccMessageId } })
        .eq("message_id", messageId)
        .eq("status", "pending");
    }

    // Query the rows we just created so the UI can show a confirmation.
    const ids = [messageId, ...(bccMessageId ? [bccMessageId] : [])];
    const { data: createdRows } = await (supabaseAdmin as any)
      .from("email_send_log")
      .select("message_id, template_name, recipient_email, status, created_at")
      .in("message_id", ids)
      .order("created_at", { ascending: true });

    const created: TestEmailCreatedRow[] = (createdRows ?? []).map((r: any) => ({
      message_id: r.message_id as string,
      template_name: r.template_name as string,
      recipient_email: r.recipient_email as string,
      status: r.status as string,
      created_at: r.created_at as string,
      kind:
        r.message_id === messageId
          ? "original"
          : r.message_id === bccMessageId
            ? "bcc"
            : "other",
    }));

    return { ok: true, messageId, created };
  });

export type TestEmailCreatedRow = {
  message_id: string;
  template_name: string;
  recipient_email: string;
  status: string;
  created_at: string;
  kind: "original" | "bcc" | "other";
};

export type TestEmailLogEntry = {
  message_id: string;
  template_name: string;
  recipient_email: string;
  status: string;
  error_message: string | null;
  created_at: string;
};

export const listTestAuthEmailLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);

    const { data, error } = await (supabaseAdmin as any)
      .from("email_send_log")
      .select("message_id, template_name, recipient_email, status, error_message, created_at")
      .in("template_name", TEMPLATE_KEYS as string[])
      .not("message_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw new Error(error.message);

    // Deduplicate by message_id (latest status wins, rows already sorted desc).
    const seen = new Set<string>();
    const entries: TestEmailLogEntry[] = [];
    for (const row of (data ?? []) as TestEmailLogEntry[]) {
      if (seen.has(row.message_id)) continue;
      seen.add(row.message_id);
      entries.push(row);
    }
    return { entries: entries.slice(0, 100) };
  });

export type EmailEnvelope = {
  from: string;
  to: string;
  reply_to: string | null;
  subject: string;
  label: string;
  queue: string;
  purpose: string;
  sender_domain: string;
};

export type TestEmailDetails = {
  message_id: string;
  template_name: string;
  recipient_email: string;
  status: string;
  created_at: string;
  envelope: EmailEnvelope | null;
  metadata_json: string;
  bcc: {
    message_id: string;
    template_name: string;
    recipient_email: string;
    status: string;
    envelope: EmailEnvelope | null;
  } | null;
};

export const getTestEmailDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { messageId: string }) =>
    z.object({ messageId: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }): Promise<TestEmailDetails> => {
    await assertAdmin(context.userId);

    const { data: rows, error } = await (supabaseAdmin as any)
      .from("email_send_log")
      .select("message_id, template_name, recipient_email, status, created_at, metadata")
      .eq("message_id", data.messageId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) throw new Error(error.message);
    if (!rows?.length) throw new Error("Email not found");

    // Pick the row that contains the envelope (the original pending row).
    const withEnvelope =
      rows.find((r: any) => r?.metadata?.envelope) ?? rows[0];
    const latest = rows[0];
    const metadata = (withEnvelope.metadata ?? null) as Record<string, unknown> | null;
    const envelope = (metadata?.envelope as EmailEnvelope | undefined) ?? null;
    const bccId = metadata?.bcc_message_id as string | undefined;

    let bcc: TestEmailDetails["bcc"] = null;
    if (bccId) {
      const { data: bccRows } = await (supabaseAdmin as any)
        .from("email_send_log")
        .select("message_id, template_name, recipient_email, status, metadata")
        .eq("message_id", bccId)
        .order("created_at", { ascending: false })
        .limit(5);
      const bccRow = (bccRows ?? []).find((r: any) => r?.metadata?.envelope) ?? bccRows?.[0];
      if (bccRow) {
        bcc = {
          message_id: bccRow.message_id,
          template_name: bccRow.template_name,
          recipient_email: bccRow.recipient_email,
          status: bccRow.status,
          envelope: (bccRow.metadata?.envelope as EmailEnvelope | undefined) ?? null,
        };
      }
    }

    return {
      message_id: latest.message_id,
      template_name: latest.template_name,
      recipient_email: latest.recipient_email,
      status: latest.status,
      created_at: latest.created_at,
      envelope,
      metadata_json: JSON.stringify(metadata ?? {}, null, 2),
      bcc,
    };
  });

// Server-side helper: render a registered transactional template and enqueue it.
// Use only from server functions / server routes. Bypasses the JWT check on
// /lovable/email/transactional/send by reusing the same logic with the admin client.

import * as React from 'react'
import { render } from '@react-email/components'
import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { TEMPLATES } from '@/lib/email-templates/registry'

const SITE_NAME = 'hirebestonline'
const SENDER_DOMAIN = 'notify.hirebest.online'
const FROM_DOMAIN = 'hirebest.online'

function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sendTransactionalEmailServer(opts: {
  templateName: string
  recipientEmail?: string
  templateData?: Record<string, any>
  idempotencyKey?: string
}): Promise<{ ok: boolean; reason?: string }> {
  const supabase: any = supabaseAdmin
  const template = TEMPLATES[opts.templateName]
  if (!template) {
    console.error('Template not found', opts.templateName)
    return { ok: false, reason: 'template_not_found' }
  }

  const recipient = template.to || opts.recipientEmail
  if (!recipient) return { ok: false, reason: 'no_recipient' }

  const messageId = crypto.randomUUID()
  const idempotencyKey = opts.idempotencyKey || messageId
  const templateData = opts.templateData || {}
  const normalizedEmail = recipient.toLowerCase()

  // Suppression check
  const { data: suppressed } = await supabase
    .from('suppressed_emails').select('id').eq('email', normalizedEmail).maybeSingle()
  if (suppressed) return { ok: false, reason: 'suppressed' }

  // Unsubscribe token (one per email)
  const { data: existing } = await supabase
    .from('email_unsubscribe_tokens').select('token, used_at').eq('email', normalizedEmail).maybeSingle()
  let unsubscribeToken: string
  if (existing && !existing.used_at) {
    unsubscribeToken = existing.token
  } else if (!existing) {
    unsubscribeToken = generateToken()
    await supabase.from('email_unsubscribe_tokens')
      .upsert({ token: unsubscribeToken, email: normalizedEmail }, { onConflict: 'email', ignoreDuplicates: true })
    const { data: stored } = await supabase
      .from('email_unsubscribe_tokens').select('token').eq('email', normalizedEmail).maybeSingle()
    unsubscribeToken = stored?.token ?? unsubscribeToken
  } else {
    return { ok: false, reason: 'token_used' }
  }

  // Render template
  const element = React.createElement(template.component as any, templateData)
  const html = await render(element)
  const plainText = await render(element, { plainText: true })
  const subject = typeof template.subject === 'function' ? template.subject(templateData) : template.subject

  await supabase.from('email_send_log').insert({
    message_id: messageId,
    template_name: opts.templateName,
    recipient_email: recipient,
    status: 'pending',
  })

  const { error: enqueueError } = await supabase.rpc('enqueue_email', {
    queue_name: 'transactional_emails',
    payload: {
      message_id: messageId,
      to: recipient,
      from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
      sender_domain: SENDER_DOMAIN,
      subject,
      html,
      text: plainText,
      purpose: 'transactional',
      label: opts.templateName,
      idempotency_key: idempotencyKey,
      unsubscribe_token: unsubscribeToken,
      queued_at: new Date().toISOString(),
    },
  })

  if (enqueueError) {
    console.error('enqueue_email failed', enqueueError)
    await supabase.from('email_send_log').insert({
      message_id: messageId,
      template_name: opts.templateName,
      recipient_email: recipient,
      status: 'failed',
      error_message: 'Failed to enqueue email',
    })
    return { ok: false, reason: 'enqueue_failed' }
  }

  return { ok: true }
}

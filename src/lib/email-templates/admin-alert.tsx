import {
  Body, Container, Head, Heading, Html, Preview, Section, Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

const SITE_NAME = "HireBest"

interface AdminAlertProps {
  title?: string
  intro?: string
  fields?: Record<string, string>
  kind?: string
}

const AdminAlertEmail = ({ title, intro, fields, kind }: AdminAlertProps) => {
  const safeTitle = title || `${SITE_NAME} admin alert`
  const safeIntro = intro || 'A new event was recorded on hirebest.online.'
  const entries = fields ? Object.entries(fields).filter(([, v]) => v != null && String(v).length > 0) : []

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{safeTitle}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={eyebrow}>HireBest · Admin alert{kind ? ` · ${kind}` : ''}</Text>
          <Heading style={h1}>{safeTitle}</Heading>
          <Text style={text}>{safeIntro}</Text>
          {entries.length > 0 && (
            <Section style={card}>
              {entries.map(([k, v]) => (
                <Text key={k} style={row}>
                  <span style={label}>{k}: </span>
                  <span style={value}>{String(v)}</span>
                </Text>
              ))}
            </Section>
          )}
          <Text style={footer}>Sent automatically by hirebest.online</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: AdminAlertEmail,
  subject: (data: Record<string, any>) => `[HireBest] ${data?.title ?? 'Admin alert'}`,
  displayName: 'Admin alert',
  to: 'contact@hirebest.online',
  previewData: {
    kind: 'checkout_request',
    title: 'New checkout request — Advanced',
    intro: 'Jane Doe just submitted a checkout request on hirebest.online.',
    fields: {
      Plan: 'Advanced',
      Name: 'Jane Doe',
      Email: 'jane@example.com',
      Company: 'Acme Inc.',
      Phone: '+1 555 0000',
      Notes: 'Wants integration with Workday',
    },
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const eyebrow = { fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase' as const, color: '#6366f1', fontWeight: 700, margin: '0 0 8px' }
const h1 = { fontSize: '20px', fontWeight: 'bold' as const, color: '#111827', margin: '0 0 12px' }
const text = { fontSize: '14px', color: '#374151', lineHeight: '1.5', margin: '0 0 16px' }
const card = { border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px 16px', margin: '8px 0 16px' }
const row = { fontSize: '13px', color: '#111827', margin: '4px 0' }
const label = { color: '#6b7280' }
const value = { color: '#111827' }
const footer = { fontSize: '12px', color: '#9ca3af', margin: '24px 0 0' }

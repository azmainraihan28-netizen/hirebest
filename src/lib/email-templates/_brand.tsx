import * as React from 'react'
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'

export const BRAND = {
  name: 'HireBest',
  tagline: 'AI Resume Screener',
  url: 'https://hirebest.online',
  supportEmail: 'support@hirebest.online',
  address: 'HireBest',
}

interface BrandLayoutProps {
  preview: string
  children: React.ReactNode
}

export const BrandLayout = ({ preview, children }: BrandLayoutProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Link href={BRAND.url} style={logoLink}>
            <span style={logoMark}>HB</span>
            <span style={logoText}>{BRAND.name}</span>
          </Link>
          <Text style={tagline}>{BRAND.tagline}</Text>
        </Section>
        <Section style={card}>{children}</Section>
        <Hr style={hr} />
        <Section style={footerSection}>
          <Text style={footerText}>
            You're receiving this email because of activity on your{' '}
            <Link href={BRAND.url} style={footerLink}>
              {BRAND.name}
            </Link>{' '}
            account.
          </Text>
          <Text style={footerText}>
            Need help? Contact us at{' '}
            <Link href={`mailto:${BRAND.supportEmail}`} style={footerLink}>
              {BRAND.supportEmail}
            </Link>
          </Text>
          <Text style={footerMeta}>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

const main = {
  backgroundColor: '#ffffff',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  margin: 0,
  padding: '24px 0',
}
const container = {
  maxWidth: '560px',
  margin: '0 auto',
  padding: '0 20px',
}
const header = { padding: '8px 0 20px' }
const logoLink = {
  display: 'inline-flex',
  alignItems: 'center',
  textDecoration: 'none',
  color: '#0f172a',
}
const logoMark = {
  display: 'inline-block',
  width: '32px',
  height: '32px',
  lineHeight: '32px',
  textAlign: 'center' as const,
  borderRadius: '8px',
  background: 'linear-gradient(135deg, #2D8FFF, #5BA8FF)',
  color: '#ffffff',
  fontSize: '13px',
  fontWeight: 700 as const,
  marginRight: '10px',
  letterSpacing: '0.5px',
}
const logoText = {
  fontSize: '18px',
  fontWeight: 700 as const,
  color: '#0f172a',
}
const tagline = {
  fontSize: '12px',
  color: '#64748b',
  margin: '6px 0 0',
  letterSpacing: '0.3px',
}
const card = {
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  padding: '28px 28px 24px',
  backgroundColor: '#ffffff',
}
const hr = {
  border: 'none',
  borderTop: '1px solid #e2e8f0',
  margin: '24px 0 16px',
}
const footerSection = { padding: '0 4px' }
const footerText = {
  fontSize: '12px',
  color: '#64748b',
  lineHeight: '1.5',
  margin: '0 0 6px',
}
const footerLink = { color: '#0f172a', textDecoration: 'underline' }
const footerMeta = {
  fontSize: '11px',
  color: '#94a3b8',
  margin: '12px 0 0',
}

// Shared content styles for inner template bodies
export const styles = {
  h1: {
    fontSize: '22px',
    fontWeight: 700 as const,
    color: '#0f172a',
    margin: '0 0 16px',
    lineHeight: '1.3',
  },
  text: {
    fontSize: '14px',
    color: '#334155',
    lineHeight: '1.6',
    margin: '0 0 18px',
  },
  link: { color: '#0f172a', textDecoration: 'underline' },
  button: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 600 as const,
    borderRadius: '8px',
    padding: '12px 22px',
    textDecoration: 'none',
    display: 'inline-block',
  },
  hint: {
    fontSize: '12px',
    color: '#94a3b8',
    margin: '24px 0 0',
    lineHeight: '1.5',
  },
  code: {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    fontSize: '26px',
    fontWeight: 700 as const,
    color: '#0f172a',
    letterSpacing: '6px',
    backgroundColor: '#f1f5f9',
    borderRadius: '8px',
    padding: '14px 18px',
    textAlign: 'center' as const,
    margin: '0 0 24px',
  },
}

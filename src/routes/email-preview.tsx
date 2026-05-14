import * as React from 'react'
import { render } from '@react-email/components'
import { createFileRoute, Link } from '@tanstack/react-router'
import { SignupEmail } from '@/lib/email-templates/signup'
import { InviteEmail } from '@/lib/email-templates/invite'
import { MagicLinkEmail } from '@/lib/email-templates/magic-link'
import { RecoveryEmail } from '@/lib/email-templates/recovery'
import { EmailChangeEmail } from '@/lib/email-templates/email-change'
import { ReauthenticationEmail } from '@/lib/email-templates/reauthentication'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Send } from 'lucide-react'

const SITE_NAME = 'hirebestonline'
const SAMPLE_URL = 'https://hirebestonline.lovable.app'
const SAMPLE_EMAIL = 'user@example.test'

const TEMPLATES: Array<{
  id: string
  label: string
  Component: React.ComponentType<any>
  data: Record<string, unknown>
}> = [
  {
    id: 'signup',
    label: 'Signup',
    Component: SignupEmail,
    data: { siteName: SITE_NAME, siteUrl: SAMPLE_URL, recipient: SAMPLE_EMAIL, confirmationUrl: SAMPLE_URL },
  },
  {
    id: 'invite',
    label: 'Invite',
    Component: InviteEmail,
    data: { siteName: SITE_NAME, siteUrl: SAMPLE_URL, confirmationUrl: SAMPLE_URL },
  },
  {
    id: 'magiclink',
    label: 'Magic Link',
    Component: MagicLinkEmail,
    data: { siteName: SITE_NAME, confirmationUrl: SAMPLE_URL },
  },
  {
    id: 'recovery',
    label: 'Recovery',
    Component: RecoveryEmail,
    data: { siteName: SITE_NAME, confirmationUrl: SAMPLE_URL },
  },
  {
    id: 'email_change',
    label: 'Email Change',
    Component: EmailChangeEmail,
    data: { siteName: SITE_NAME, oldEmail: SAMPLE_EMAIL, email: SAMPLE_EMAIL, newEmail: SAMPLE_EMAIL, confirmationUrl: SAMPLE_URL },
  },
  {
    id: 'reauthentication',
    label: 'Reauthentication',
    Component: ReauthenticationEmail,
    data: { token: '123456' },
  },
]

export const Route = createFileRoute('/email-preview')({
  head: () => ({
    meta: [
      { title: 'Auth Email Preview' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: EmailPreviewPage,
})

function EmailPreviewPage() {
  const [html, setHtml] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      const out: Record<string, string> = {}
      for (const t of TEMPLATES) {
        out[t.id] = await render(React.createElement(t.Component, t.data))
      }
      if (!cancelled) setHtml(out)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="container mx-auto max-w-5xl py-10 px-4">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Auth Email Templates</h1>
          <p className="text-muted-foreground">
            Preview each authentication email rendered with sample data.
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/email-test">
            <Send className="h-4 w-4 mr-2" />
            Send a test email
          </Link>
        </Button>
      </div>
      <Tabs defaultValue="signup">
        <TabsList className="flex flex-wrap h-auto">
          {TEMPLATES.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TEMPLATES.map((t) => (
          <TabsContent key={t.id} value={t.id} className="mt-4">
            <div className="rounded-lg border bg-card overflow-hidden">
              {html[t.id] ? (
                <iframe
                  title={`${t.label} email preview`}
                  srcDoc={html[t.id]}
                  className="w-full h-[700px] bg-white"
                />
              ) : (
                <div className="p-8 text-center text-muted-foreground">Rendering…</div>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

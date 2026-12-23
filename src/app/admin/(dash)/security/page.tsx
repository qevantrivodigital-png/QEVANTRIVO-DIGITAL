'use client';
import Link from 'next/link';
import { CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import { PageHeader, Card, useData, ErrorBox, Skeleton, btnGhost, fmtDateTime } from '@/components/admin/ui';

export default function Security() {
  const sec = useData<any>('/api/admin/security'); const sess = useData<{ items: any[] }>('/api/admin/account/sessions');
  const rows = sec.data ? [
    ['Secure cookies (HTTPS-only)', sec.data.config.secureCookies, 'Enabled automatically in production builds.'],
    ['Email (SMTP) configured', sec.data.config.emailConfigured, 'Needed for password-reset and notification emails.'],
    ['Reverse proxy trusted', sec.data.config.trustProxy, 'Set TRUST_PROXY only when running behind a proxy you control.'],
    ['Google client sign-in configured', sec.data.config.googleSignInConfigured, 'Needed for client login on /login.'],
    ['Public site URL set', sec.data.config.appUrlSet, 'Used for Origin checks and links in emails.'],
  ] : [];
  return (
    <>
      <PageHeader title="Security Center" subtitle="Configuration status and your signed-in devices. Secret values are never shown." actions={<Link href="/admin/settings" className={btnGhost}><KeyRound size={16} />Change password</Link>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6"><h2 className="mb-4 font-semibold">Configuration</h2>
          {sec.error ? <ErrorBox message={sec.error} retry={sec.reload} /> : !sec.data ? <Skeleton className="h-48" /> : (
            <ul className="space-y-4">{rows.map(([l, ok, h]: any) => <li key={l} className="flex gap-3">{ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" /> : <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-400" />}<div><p className="text-sm font-medium">{l} <span className="text-xs font-normal text-[#71717a]">— {ok ? 'Yes' : 'No'}</span></p><p className="text-xs text-[#71717a]">{h}</p></div></li>)}</ul>
          )}
        </Card>
        <Card className="p-5 sm:p-6"><h2 className="mb-1 font-semibold">Signed-in devices</h2><p className="mb-4 text-xs text-[#71717a]">Revoke sessions from Admin Settings.</p>
          {!sess.data ? <Skeleton className="h-32" /> : <ul className="divide-y divide-line/70">{sess.data.items.map((s: any) => <li key={s.id} className="py-3 text-sm"><p className="truncate font-medium">{s.user_agent || 'Unknown device'} {s.current && <span className="ml-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-400">This device</span>}</p><p className="text-xs text-[#71717a]">{s.ip || 'IP unknown'} · signed in {fmtDateTime(s.created_at)} · expires {fmtDateTime(s.expires_at)}</p></li>)}</ul>}
        </Card>
      </div>
      <Card className="mt-6 p-5 sm:p-6 text-sm text-[#a1a1aa]"><h2 className="mb-2 font-semibold text-white">Built-in protections</h2>Server-side sessions with HttpOnly cookies · hashed passwords · Origin/CSRF checks on every change · rate-limited login and contact form · honeypot on public forms · private media access checks.</Card>
    </>
  );
}

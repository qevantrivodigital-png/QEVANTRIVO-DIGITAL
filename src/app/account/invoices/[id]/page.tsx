import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getClient } from '@/lib/client-auth';
import { one } from '@/lib/db';
import { invoiceStatus } from '@/lib/portal';
import { PrintButton } from '@/components/portal/PrintButton';

export const metadata: Metadata = { title: 'Invoice', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
const fd = (d: any) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// Printable invoice (use "Save as PDF" in the print dialog). Ownership: account_id from the verified session.
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id); if (!Number.isInteger(id) || id < 1) notFound();
  const me = await getClient(); if (!me) redirect(`/login?next=/account/invoices/${id}`);
  const i = await one<any>(`SELECT i.*, p.title AS project FROM invoices i LEFT JOIN showcase_registrations r ON r.id=i.registration_id LEFT JOIN showcase_projects p ON p.id=r.project_id WHERE i.id=$1 AND i.account_id=$2`, [id, me.id]);
  if (!i) notFound();
  const status = invoiceStatus(i);
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '40px 24px', fontFamily: 'Inter, system-ui, sans-serif', color: '#191827' }}>
      <div className="print:hidden" style={{ marginBottom: 24 }}><PrintButton /></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #191827', paddingBottom: 16 }}><div><h1 style={{ fontSize: 28, margin: 0, letterSpacing: 2 }}>QEVANTRIVO</h1><p style={{ margin: '4px 0 0', color: '#666' }}>Invoice</p></div><div style={{ textAlign: 'right' }}><b style={{ fontSize: 18 }}>{i.number}</b><p style={{ margin: '4px 0 0', color: '#666' }}>Status: {status}</p></div></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', margin: '24px 0' }}><div><p style={{ color: '#666', margin: 0 }}>Billed to</p><b>{me.name || me.email}</b><br />{me.email}</div><div style={{ textAlign: 'right' }}><p style={{ margin: 0 }}>Issued: {fd(i.issue_date)}</p><p style={{ margin: 0 }}>Due: {fd(i.due_date)}</p>{i.paid_at && <p style={{ margin: 0 }}>Paid: {fd(i.paid_at)}</p>}</div></div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #ccc' }}><th style={{ padding: '8px 0' }}>Description</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead><tbody><tr><td style={{ padding: '12px 0' }}>{i.description}{i.project && <div style={{ color: '#666', fontSize: 13 }}>Project: {i.project}</div>}</td><td style={{ textAlign: 'right' }}>{new Intl.NumberFormat('en-US', { style: 'currency', currency: i.currency }).format(i.amount_cents / 100)}</td></tr></tbody>
        <tfoot><tr style={{ borderTop: '2px solid #191827' }}><td style={{ padding: '12px 0', fontWeight: 700 }}>Total</td><td style={{ textAlign: 'right', fontWeight: 700 }}>{new Intl.NumberFormat('en-US', { style: 'currency', currency: i.currency }).format(i.amount_cents / 100)}</td></tr></tfoot></table>
    </main>
  );
}

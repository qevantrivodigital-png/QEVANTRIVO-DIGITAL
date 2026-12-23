import { account } from '@/lib/account-api';
import { json } from '@/lib/api';
import { query } from '@/lib/db';
import { invoiceStatus } from '@/lib/portal';

export const GET = account(async (_r, { client }) => {
  const rows = await query<any>(`SELECT i.id, i.number, i.kind, i.description, i.issue_date, i.due_date, i.amount_cents, i.currency, i.status, i.paid_at, p.title AS project FROM invoices i
    LEFT JOIN showcase_registrations r ON r.id=i.registration_id LEFT JOIN showcase_projects p ON p.id=r.project_id WHERE i.account_id=$1 ORDER BY i.issue_date DESC, i.id DESC LIMIT 200`, [client.id]);
  return json({ items: rows.map((r) => ({ ...r, status: invoiceStatus(r) })) });
});

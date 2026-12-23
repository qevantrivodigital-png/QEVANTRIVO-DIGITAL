import { z } from 'zod';
import { NextResponse } from 'next/server';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { DOC_MAX, FILE_KINDS, notifyClient, sniffDoc } from '@/lib/portal';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined));
const MS = z.object({ id: z.number().int().optional(), title: z.string().trim().min(1, 'Title is required').max(160), description: z.string().trim().max(1000).optional().transform((v) => v || null), status: z.enum(['Pending', 'In Progress', 'Done']), position: z.number().int().min(0).max(999).optional(), due_date: date });
const TASK = z.object({ id: z.number().int().optional(), title: z.string().trim().min(1, 'Title is required').max(160), description: z.string().trim().max(1000).optional().transform((v) => v || null), assignee_id: z.number().int().positive().nullable().optional(), status: z.enum(['Pending', 'Accepted', 'Ongoing', 'Under Review', 'Revision Required', 'Completed']), percent: z.number().int().min(0).max(100), due_date: date });
const DEFAULT_MS = ['Project discovery', 'UI/UX design', 'Development', 'Testing', 'Client review', 'Final delivery'];

// One handler for the portal sub-resources of a registration: milestones | tasks | files | messages. All admin-only (admin() wrapper).
async function ctx(id: number) { return one<{ account_id: number; reference: string }>('SELECT account_id, reference FROM showcase_registrations WHERE id=$1', [id]); }

export const POST = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id); const r = await ctx(id); if (!r) return fail('Not found', 404);
  const link = `/account/projects/${id}`;
  switch (params.kind) {
    case 'milestones': {
      const raw = await req.clone().json().catch(() => ({}));
      if (raw?.defaults === true) {
        if ((await one<{ n: number }>('SELECT count(*)::int AS n FROM registration_milestones WHERE registration_id=$1', [id]))!.n > 0) return fail('This project already has milestones.', 409);
        for (let i = 0; i < DEFAULT_MS.length; i++) await query('INSERT INTO registration_milestones(registration_id,title,position) VALUES ($1,$2,$3)', [id, DEFAULT_MS[i], i]);
        return json({ ok: true }, 201);
      }
      const d = await body(req, MS);
      const max = await one<{ n: number }>('SELECT coalesce(max(position),-1)+1 AS n FROM registration_milestones WHERE registration_id=$1', [id]);
      await query('INSERT INTO registration_milestones(registration_id,title,description,status,position,due_date,completed_at) VALUES ($1,$2,$3,$4,$5,$6,$7)', [id, d.title, d.description, d.status, d.position ?? max!.n, d.due_date ?? null, d.status === 'Done' ? new Date() : null]);
      return json({ ok: true }, 201);
    }
    case 'tasks': {
      const d = await body(req, TASK);
      await query('INSERT INTO registration_tasks(registration_id,title,description,assignee_id,due_date,status,percent,completed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [id, d.title, d.description, d.assignee_id ?? null, d.due_date ?? null, d.status, d.status === 'Completed' ? 100 : d.percent, d.status === 'Completed' ? new Date() : null]);
      await notifyClient(r.account_id, 'New task added', d.title, link);
      return json({ ok: true }, 201);
    }
    case 'files': {
      const form = await req.formData().catch(() => null); const file = form?.get('file'); const kind = String(form?.get('kind') ?? 'Document');
      if (!(file instanceof File)) return fail('No file received.', 400);
      if (!(FILE_KINDS as readonly string[]).includes(kind) || kind === 'Upload') return fail('Invalid file category.', 400);
      if (file.size > DOC_MAX) return fail('File is too large (max 5 MB).', 413);
      const buf = Buffer.from(await file.arrayBuffer()); const mime = sniffDoc(buf); if (!mime) return fail('Only PDF, PNG, JPEG or WebP files are allowed.', 415);
      const name = file.name.replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'file';
      await query(`INSERT INTO registration_files(registration_id,name,kind,mime,size,data,uploaded_by) VALUES ($1,$2,$3,$4,$5,$6,'team')`, [id, name, kind, mime, buf.length, buf]);
      await notifyClient(r.account_id, 'New file uploaded', name, link);
      await logActivity(`File "${name}" added to ${r.reference}`);
      return json({ ok: true }, 201);
    }
    case 'messages': {
      const d = await body(req, z.object({ body: z.string().trim().min(1, 'Write a message first.').max(3000) }));
      await query(`INSERT INTO portal_messages(account_id,registration_id,sender,sender_name,body,read_by_admin) VALUES ($1,$2,'team',$3,$4,TRUE)`, [r.account_id, id, me.name || 'QEVANTRIVO Team', d.body]);
      await notifyClient(r.account_id, 'New message from the team', d.body.slice(0, 120), link);
      return json({ ok: true }, 201);
    }
  }
  return fail('Unknown resource', 404);
});

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id); const r = await ctx(id); if (!r) return fail('Not found', 404);
  if (params.kind === 'milestones') {
    const d = await body(req, MS); if (!d.id) return fail('Missing id', 400);
    const prev = await one<{ status: string; title: string }>('SELECT status, title FROM registration_milestones WHERE id=$1 AND registration_id=$2', [d.id, id]); if (!prev) return fail('Not found', 404);
    await query('UPDATE registration_milestones SET title=$1, description=$2, status=$3, position=coalesce($4,position), due_date=$5, completed_at = CASE WHEN $3=\'Done\' THEN coalesce(completed_at, now()) ELSE NULL END WHERE id=$6 AND registration_id=$7', [d.title, d.description, d.status, d.position ?? null, d.due_date ?? null, d.id, id]);
    if (d.status === 'Done' && prev.status !== 'Done') await notifyClient(r.account_id, 'Milestone completed', d.title, `/account/projects/${id}`);
    return json({ ok: true });
  }
  if (params.kind === 'tasks') {
    const d = await body(req, TASK); if (!d.id) return fail('Missing id', 400);
    const rows = await query('UPDATE registration_tasks SET title=$1, description=$2, assignee_id=$3, due_date=$4, status=$5, percent=$6, completed_at = CASE WHEN $5=\'Completed\' THEN coalesce(completed_at, now()) ELSE NULL END WHERE id=$7 AND registration_id=$8 RETURNING id', [d.title, d.description, d.assignee_id ?? null, d.due_date ?? null, d.status, d.status === 'Completed' ? 100 : d.percent, d.id, id]);
    return rows.length ? json({ ok: true }) : fail('Not found', 404);
  }
  return fail('Unknown resource', 404);
});

export const DELETE = admin(async (req, { params }) => {
  const id = intParam(params.id); const d = await body(req, z.object({ id: z.union([z.number().int(), z.string().uuid()]) }));
  const table = ({ milestones: 'registration_milestones', tasks: 'registration_tasks', files: 'registration_files' } as Record<string, string>)[params.kind];
  if (!table) return fail('Unknown resource', 404);
  const rows = await query(`DELETE FROM ${table} WHERE id=$1 AND registration_id=$2 RETURNING id`, [d.id, id]);
  return rows.length ? json({ ok: true }) : fail('Not found', 404);
});

// Admin file download (preview) for files on a registration.
export const GET = admin(async (req, { params }) => {
  const id = intParam(params.id); const fid = req.nextUrl.searchParams.get('file') ?? '';
  if (params.kind !== 'files' || !/^[0-9a-f-]{36}$/i.test(fid)) return fail('Not found', 404);
  const f = await one<any>('SELECT name, mime, data FROM registration_files WHERE id=$1 AND registration_id=$2', [fid, id]); if (!f) return fail('Not found', 404);
  return new NextResponse(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
});

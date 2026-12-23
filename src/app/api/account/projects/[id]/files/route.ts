import { account } from '@/lib/account-api';
import { fail, intParam, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { DOC_MAX, notifyAdmin, ownedReg, sniffDoc } from '@/lib/portal';

// A client uploading a file to their own project. Type is verified from content, never from the filename or Content-Type.
export const POST = account(async (req, { client, params }) => {
  const id = intParam(params.id); const reg = await ownedReg(id, client.id); if (!reg) return fail('Not found', 404);
  if (!(await hit(`pfile:${client.id}`, 15, 3600)).allowed) return fail('Upload limit reached. Please try again later.', 429);
  const file = (await req.formData().catch(() => null))?.get('file');
  if (!(file instanceof File)) return fail('No file received.', 400);
  if (file.size > DOC_MAX) return fail('File is too large (max 5 MB).', 413);
  const buf = Buffer.from(await file.arrayBuffer()); const mime = sniffDoc(buf);
  if (!mime) return fail('Only PDF, PNG, JPEG or WebP files are allowed.', 415);
  const name = file.name.replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'file';
  const row = await one<{ id: string }>(`INSERT INTO registration_files(registration_id, name, kind, mime, size, data, uploaded_by) VALUES ($1,$2,'Upload',$3,$4,$5,'client') RETURNING id`, [id, name, mime, buf.length, buf]);
  await notifyAdmin('Client uploaded a file', `${reg.reference}: ${name}`, `/admin/portal/${id}`);
  void query;
  return json({ id: row!.id }, 201);
});

import { admin, fail, intParam, json } from '@/lib/api';
import { one } from '@/lib/db';
import { hubForAdmin } from '@/lib/hub';

export const GET = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  if (!(await one('SELECT 1 AS x FROM showcase_registrations WHERE id=$1', [id]))) return fail('Not found', 404);
  return json(await hubForAdmin(id));
});

import { query } from './db';

/** Build a parameterised partial UPDATE from a whitelist of columns. */
export async function patch(table: string, idCol: string, id: string | number, data: Record<string, unknown>, cols: string[], extra = '') {
  const sets: string[] = []; const vals: unknown[] = [];
  for (const c of cols) {
    if (data[c] !== undefined) { vals.push(data[c]); sets.push(`${c}=$${vals.length}`); }
  }
  if (!sets.length) return null;
  vals.push(id);
  const rows = await query(`UPDATE ${table} SET ${sets.join(', ')}${extra} WHERE ${idCol}=$${vals.length} RETURNING *`, vals);
  return rows[0] ?? null;
}

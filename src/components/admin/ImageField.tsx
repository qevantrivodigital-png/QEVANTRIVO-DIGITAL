'use client';
import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Field, btnGhost, Spin, toast } from './ui';
import { api } from '@/lib/client';

export function ImageField({ value, onChange, label = 'Image' }: { value?: string | null; onChange: (id: string | undefined) => void; label?: string }) {
  const [busy, setBusy] = useState(false); const ref = useRef<HTMLInputElement>(null);
  async function up(file: File) { setBusy(true); try { const fd = new FormData(); fd.append('file', file); const r = await api<{ id: string }>('/api/admin/upload', { method: 'POST', body: fd }); onChange(r.id); toast('Image uploaded'); } catch (e: any) { toast(e.message, 'err'); } finally { setBusy(false); } }
  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        {value ? <img src={`/api/media/${value}`} alt="" className="h-14 w-14 rounded-lg border border-line object-cover" /> : <span className="grid h-14 w-14 place-items-center rounded-lg border border-dashed border-line text-xs text-navy/40">None</span>}
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) up(f); e.target.value = ''; }} />
        <button type="button" onClick={() => ref.current?.click()} className={`${btnGhost} !min-h-9`}>{busy ? <Spin /> : <Upload size={15} />}{value ? 'Replace' : 'Upload'}</button>
        {value && <button type="button" onClick={() => onChange(undefined)} className={`${btnGhost} !min-h-9`}>Remove</button>}
      </div>
    </Field>
  );
}

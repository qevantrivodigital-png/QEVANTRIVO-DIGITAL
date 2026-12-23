export const fd = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fdt = (d: string | Date) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const ago = (d: string | Date) => { const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000)); if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; if (s < 604800) return `${Math.floor(s / 86400)} d ago`; return fd(d); };
export const fsize = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const progressOf = (p: { ms_total: number; ms_done: number }) => (p.ms_total ? Math.round((p.ms_done / p.ms_total) * 100) : null);

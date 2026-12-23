export const SELECT_SERVICE_EVENT = 'qv:select-service';

/** Opens the contact form with a service pre-selected (used by service cards and the nav dropdown). */
export function chooseService(slug: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SELECT_SERVICE_EVENT, { detail: slug }));
  try { sessionStorage.setItem('qv:service', slug); } catch {}
  document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  history.replaceState(null, '', '#contact');
  setTimeout(() => document.getElementById('inq-name')?.focus({ preventScroll: true }), 700);
}

export async function api<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  let data: any = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err: any = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status; err.fields = data?.fields;
    throw err;
  }
  return data as T;
}

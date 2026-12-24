export const ago = (iso: string) => { const s = Math.max(1, Math.round((Date.now() - +new Date(iso)) / 1000)); return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`; };
export const errMsg = (e: unknown) => (e as { data?: { message?: string }; message?: string })?.data?.message ?? (e as { message?: string })?.message ?? 'Something went wrong.';
export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** "offering.deploy_failed" -> "Offering deploy failed" */
export const humanAction = (a: string) => { const t = a.replace(/[._]/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { parseCompactInput } from '@/lib/cnv';

const example = 'chr1:1000000-2500000,deletion,ALK,patientA';

export default function ManualForm({ onAdd }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const submit = (event) => {
    event.preventDefault();
    try { const rows = parseCompactInput(text); onAdd(rows); setText(''); setError(''); }
    catch (err) { setError(err.message); }
  };
  return <form onSubmit={submit} className="space-y-2.5">
    <label className="block text-xs font-medium text-muted-foreground">Region(s)</label>
    <textarea value={text} onChange={e=>setText(e.target.value)} rows={3} spellCheck={false} placeholder={example} className="w-full resize-none rounded-lg border bg-background px-3 py-2 font-mono text-xs leading-5" />
    <p className="text-[11px] leading-4 text-muted-foreground">Format: <span className="font-mono">chr:start-end,type,note1,note2…</span> · one per line</p>
    {error && <p className="text-xs text-destructive">{error}</p>}
    <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"><Plus size={15}/>Add to overview</button>
  </form>;
}
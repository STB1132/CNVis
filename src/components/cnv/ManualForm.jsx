import { useState } from 'react';
import { Plus } from 'lucide-react';

const initial = { chromosome: '1', start: '', end: '', type: 'deletion', label: '' };
export default function ManualForm({ onAdd }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const update = event => setForm({...form, [event.target.name]: event.target.value});
  const submit = event => {
    event.preventDefault(); const start = Number(form.start); const end = Number(form.end);
    if (!start || !end || end < start) return setError('Enter valid coordinates with the end after the start.');
    onAdd([{...form, chromosome: form.chromosome, start, end, id: `manual-${Date.now()}`, label: form.label || 'Manual variant', source: 'Manual entry', annotations: form.label ? {Note: form.label} : {}}]);
    setForm({...initial, chromosome: form.chromosome, type: form.type}); setError('');
  };
  return <form onSubmit={submit} className="space-y-3">
    <label className="block text-sm font-medium">Chromosome<select name="chromosome" value={form.chromosome} onChange={update} className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5">{[...Array(22)].map((_,i)=><option key={i+1}>{i+1}</option>)}<option>X</option><option>Y</option></select></label>
    <div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium">Start<input name="start" value={form.start} onChange={update} type="number" min="1" placeholder="12,345" className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5" /></label><label className="text-sm font-medium">End<input name="end" value={form.end} onChange={update} type="number" min="1" placeholder="67,890" className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5" /></label></div>
    <label className="block text-sm font-medium">Variant type<select name="type" value={form.type} onChange={update} className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5"><option value="deletion">Deletion</option><option value="duplication">Duplication</option><option value="cnv">Other CNV</option></select></label>
    <label className="block text-sm font-medium">Annotation <span className="font-normal text-muted-foreground">(optional)</span><input name="label" value={form.label} onChange={update} placeholder="Gene, sample, or note" className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5" /></label>
    {error && <p className="text-xs text-destructive">{error}</p>}<button className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"><Plus size={16} />Add to overview</button>
  </form>;
}
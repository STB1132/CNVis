import { useState } from 'react';
import FileUpload from '@/components/cnv/FileUpload';
import ManualForm from '@/components/cnv/ManualForm';

export default function InputPanel({ genome, setGenome, onAdd }) {
  const [mode, setMode] = useState('upload');
  return <aside className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
    <div className="mb-5"><label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reference genome</label><select aria-label="Reference genome" value={genome} onChange={e=>setGenome(e.target.value)} className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5 text-sm"><option value="GRCh38">GRCh38 / hg38</option><option value="GRCh37">GRCh37 / hg19</option></select></div>
    <div className="mb-5 grid grid-cols-2 rounded-lg bg-muted p-1"><button onClick={()=>setMode('upload')} className={`rounded-md px-3 py-2 text-sm font-medium transition ${mode==='upload'?'bg-card shadow-sm':'text-muted-foreground'}`}>Upload file</button><button onClick={()=>setMode('manual')} className={`rounded-md px-3 py-2 text-sm font-medium transition ${mode==='manual'?'bg-card shadow-sm':'text-muted-foreground'}`}>Enter manually</button></div>
    {mode === 'upload' ? <FileUpload onAdd={onAdd} /> : <ManualForm onAdd={onAdd} />}
  </aside>;
}
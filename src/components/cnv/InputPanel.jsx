import { useState } from 'react';
import { UploadCloud, Keyboard } from 'lucide-react';
import FileUpload from '@/components/cnv/FileUpload';
import ManualForm from '@/components/cnv/ManualForm';

export default function InputPanel({ genome, setGenome, onAdd }) {
  const [mode, setMode] = useState('upload');
  return <aside className="rounded-2xl border bg-card p-3.5 shadow-sm sm:p-4">
    <div className="mb-4"><label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Reference genome</label><select aria-label="Reference genome" value={genome} onChange={e=>setGenome(e.target.value)} className="mt-1.5 w-full rounded-lg border bg-background px-3 py-2 text-sm"><option value="GRCh38">GRCh38 / hg38</option><option value="GRCh37">GRCh37 / hg19</option></select></div>
    <div className="mb-4 grid grid-cols-2 rounded-lg bg-muted p-1 text-xs"><button onClick={()=>setMode('upload')} className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${mode==='upload'?'bg-card shadow-sm':'text-muted-foreground'}`}><UploadCloud size={13}/>Upload</button><button onClick={()=>setMode('manual')} className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${mode==='manual'?'bg-card shadow-sm':'text-muted-foreground'}`}><Keyboard size={13}/>Type</button></div>
    {mode === 'upload' ? <FileUpload onAdd={onAdd} /> : <ManualForm onAdd={onAdd} />}
  </aside>;
}
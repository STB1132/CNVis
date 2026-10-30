import { useState } from 'react';
import { UploadCloud, Keyboard, ChevronRight, ChevronLeft } from 'lucide-react';
import FileUpload from '@/components/cnv/FileUpload';
import ManualForm from '@/components/cnv/ManualForm';

export default function InputPanel({ genome, setGenome, onAdd, open, onToggle }) {
  const [mode, setMode] = useState('upload');
  if (!open) {
    return (
      <aside className="flex flex-col items-center rounded-2xl border bg-card py-3 shadow-sm">
        <button onClick={onToggle} title="Show input panel" aria-expanded={false} className="flex h-full flex-1 flex-col items-center gap-3 text-muted-foreground transition hover:text-foreground">
          <ChevronRight size={18} />
          <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] font-semibold uppercase tracking-wider">Input</span>
        </button>
      </aside>
    );
  }
  return (
    <aside className="relative z-20 overflow-visible rounded-2xl border bg-card shadow-sm">
      <button onClick={onToggle} aria-expanded={true} className="flex w-full items-center gap-2 border-b px-4 py-3 text-left transition hover:bg-muted/40">
        <span className="text-sm font-semibold">Input</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{mode === 'upload' ? 'Upload' : 'Manual'}</span>
        <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-md bg-muted text-muted-foreground"><ChevronLeft size={15} /></span>
      </button>
      <div className="px-4 pb-4 pt-3">
        <div className="mb-4"><label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Reference genome</label><select aria-label="Reference genome" value={genome} onChange={e=>setGenome(e.target.value)} className="mt-1.5 w-full rounded-lg border bg-background px-3 py-2 text-sm"><option value="GRCh38">GRCh38 / hg38</option><option value="GRCh37">GRCh37 / hg19</option></select></div>
        <div className="mb-4 grid grid-cols-2 rounded-lg bg-muted p-1 text-xs"><button onClick={()=>setMode('upload')} className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${mode==='upload'?'bg-card shadow-sm':'text-muted-foreground'}`}><UploadCloud size={13}/>Upload</button><button onClick={()=>setMode('manual')} className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${mode==='manual'?'bg-card shadow-sm':'text-muted-foreground'}`}><Keyboard size={13}/>Type</button></div>
        {mode === 'upload' ? <FileUpload onAdd={onAdd} /> : <ManualForm onAdd={onAdd} />}
      </div>
    </aside>
  );
}
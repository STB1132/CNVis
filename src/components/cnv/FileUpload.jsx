import { useRef, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { parseCnvFile } from '@/lib/cnv';

export default function FileUpload({ onAdd }) {
  const inputRef = useRef(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const handleFile = async file => {
    if (!file) return;
    setLoading(true); setMessage('');
    try { const rows = parseCnvFile(await file.text(), file.name); onAdd(rows); setMessage(`${rows.length} variant${rows.length === 1 ? '' : 's'} added from ${file.name}`); }
    catch (error) { setMessage(error.message); }
    finally { setLoading(false); if (inputRef.current) inputRef.current.value = ''; }
  };
  return <div className="space-y-3">
    <button type="button" onClick={() => inputRef.current?.click()} className="group flex min-h-40 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/40 px-5 text-center transition hover:border-primary/50 hover:bg-accent">
      {loading ? <Loader2 className="mb-3 animate-spin text-primary" /> : <FileUp className="mb-3 text-primary transition group-hover:-translate-y-1" />}
      <span className="font-medium">Choose a CNV file</span><span className="mt-1 text-sm text-muted-foreground">VCF, BED, or TXT</span>
    </button>
    <input ref={inputRef} className="hidden" type="file" accept=".vcf,.bed,.txt" onChange={e => handleFile(e.target.files?.[0])} />
    {message && <p role="status" className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">{message}</p>}
  </div>;
}
import { useRef, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { parseCnvFile } from '@/lib/cnv';
import { parseGenericFile } from '@/lib/aiParse';

export default function FileUpload({ onAdd }) {
  const inputRef = useRef(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const handleFile = async file => {
    if (!file) return;
    setLoading(true); setMessage('');
    try {
      const text = await file.text();
      const name = file.name;
      const ext = name.toLowerCase().split('.').pop();
      let rows;
      if (ext === 'vcf' || ext === 'bed') {
        rows = parseCnvFile(text, name);
      } else {
        // TXT/TSV: try standard parser first, fall back to pattern-based column detection
        try {
          rows = parseCnvFile(text, name);
        } catch {
          rows = parseGenericFile(text, name);
        }
      }
      onAdd(rows);
      setMessage(`${rows.length} variant${rows.length === 1 ? '' : 's'} added from ${name}`);
    }
    catch (error) { setMessage(error.message); }
    finally { setLoading(false); if (inputRef.current) inputRef.current.value = ''; }
  };
  return <div className="space-y-2.5">
    <button type="button" onClick={() => inputRef.current?.click()} className="group flex min-h-32 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/40 px-3 text-center transition hover:border-primary/50 hover:bg-accent">
      {loading ? <Loader2 className="mb-2 animate-spin text-primary" size={22} /> : <FileUp className="mb-2 text-primary transition group-hover:-translate-y-1" size={22} />}
      <span className="text-sm font-medium">Choose a CNV file</span><span className="mt-0.5 text-xs text-muted-foreground">VCF, BED, TXT, or TSV</span>
    </button>
    <p className="text-[10px] leading-relaxed text-muted-foreground/70">
      TXT/TSV columns: <span className="font-mono">patient_id, variant_id, variant_class, chr, start, end, phenotype</span> + any extra columns (kept as annotations). At minimum <span className="font-mono">chr, start, end</span> are required.
    </p>
    <input ref={inputRef} className="hidden" type="file" accept=".vcf,.bed,.txt,.tsv" onChange={e => handleFile(e.target.files?.[0])} />
    {message && <p role="status" className="rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">{message}</p>}
  </div>;
}
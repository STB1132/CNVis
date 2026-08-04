import { useState, useEffect, useMemo } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { packRows } from '@/lib/stacking';
import { formatPosition } from '@/lib/cnv';

const HOSTS = { GRCh38: 'https://rest.ensembl.org', GRCh37: 'https://grch37.rest.ensembl.org' };

async function fetchExons(chr, start, end, genome, signal) {
  const host = HOSTS[genome] || HOSTS.GRCh38;
  const url = `${host}/overlap/region/human/${chr}:${start}-${end}?feature=exon`;
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(`Ensembl ${res.status}`);
  const json = await res.json();
  return (Array.isArray(json) ? json : []).map(e => ({
    id: String(e.id),
    gene_id: e.Parent || e.gene_id || e.gene,
    start: e.start,
    end: e.end,
  }));
}

const ROW_H = 20;
const MAX_ROWS = 30;
const LIST_LIMIT = 20;

export default function GeneModels({ genes, win, genome, chr, track, query, onItemEnter, onItemMove, onItemLeave }) {
  const [exons, setExons] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [debounced, setDebounced] = useState(win);
  useEffect(() => { const id = setTimeout(() => setDebounced(win), 400); return () => clearTimeout(id); }, [win]);

  useEffect(() => {
    const ctrl = new AbortController();
    if (!genes || genes.length === 0) { setExons([]); return; }
    setLoading(true); setError('');
    fetchExons(chr, debounced.start, debounced.end, genome, ctrl.signal)
      .then(ex => { setExons(ex); setLoading(false); })
      .catch(e => { if (e.name === 'AbortError') return; setError(e.message); setLoading(false); });
    return () => { ctrl.abort(); };
  }, [chr, debounced.start, debounced.end, genome, genes.length]);

  const span = win.end - win.start || 1;
  const pct = pos => ((pos - win.start) / span) * 100;
  const ql = (query || '').toLowerCase();
  const hl = it => ql ? ((it.label || '').toLowerCase().includes(ql) ? 'ring-2 ring-amber-400 z-10' : 'opacity-30') : '';

  const [localQuery, setLocalQuery] = useState('');
  const lql = localQuery.trim().toLowerCase();
  const listGenes = useMemo(() => {
    if (!lql) return genes;
    return genes.filter(g => (g.label || g.id || '').toLowerCase().includes(lql));
  }, [genes, lql]);

  const models = useMemo(() => {
    const byGene = new Map();
    (exons || []).forEach(e => {
      const g = byGene.get(e.gene_id) || { exons: [], start: Infinity, end: -Infinity };
      g.exons.push(e); g.start = Math.min(g.start, e.start); g.end = Math.max(g.end, e.end); byGene.set(e.gene_id, g);
    });
    return genes.map(g => {
      const ex = byGene.get(g.id);
      const exonList = ex ? ex.exons.sort((a, b) => a.start - b.start) : [];
      return { ...g, exonList, modelStart: ex ? ex.start : g.start, modelEnd: ex ? ex.end : g.end };
    });
  }, [genes, exons]);

  const { rows, rowCount } = packRows(models);
  const capped = rowCount > MAX_ROWS;
  const visible = capped ? rows.filter(r => r.row < MAX_ROWS) : rows;
  const height = Math.min(rowCount, MAX_ROWS) * ROW_H + 8;

  if (loading && !exons) return <div className="flex items-center gap-2 py-3 text-[10px] text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />Loading exon structure…</div>;
  if (error) return <p className="py-2 text-[10px] text-destructive">{error}</p>;
  if (models.length === 0) return <p className="py-2 text-[10px] text-muted-foreground">No genes in view.</p>;

  return (
    <div>
      <div className="relative w-full overflow-hidden rounded bg-muted/20" style={{ height }}>
        {visible.map(({ item, row }) => {
          const clampStart = Math.max(item.modelStart, win.start);
          const clampEnd = Math.min(item.modelEnd, win.end);
          const cSpan = clampEnd - clampStart || 1;
          const left = pct(clampStart);
          const width = Math.max(pct(clampEnd) - left, 0.5);
          const top = row * ROW_H + 4;
          return (
            <div key={item.id} onMouseEnter={e => onItemEnter(e, item, track)} onMouseMove={onItemMove} onMouseLeave={onItemLeave} className={`absolute ${hl(item)}`} style={{ left: `${left}%`, width: `${width}%`, top, height: ROW_H - 8 }}>
              <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-muted-foreground/40" />
              {item.exonList.map(ex => {
                const es = Math.max(ex.start, clampStart);
                const ee = Math.min(ex.end, clampEnd);
                const el = ((es - clampStart) / cSpan) * 100;
                const ew = Math.max(((ee - es) / cSpan) * 100, 0.5);
                return <div key={ex.id} className="absolute top-0 bottom-0 rounded-sm bg-chart-4" style={{ left: `${el}%`, width: `${ew}%` }} />;
              })}
              {width > 4 && <span className="pointer-events-none absolute left-0 -bottom-2.5 max-w-full truncate text-[9px] font-medium text-foreground">{item.label}</span>}
            </div>
          );
        })}
      </div>
      {capped && <p className="mt-1 text-[10px] text-muted-foreground">Showing {MAX_ROWS} of {rowCount} rows to keep things responsive.</p>}
      <div className="mt-4 space-y-1">
        <div className="relative">
          <Search size={12} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={localQuery} onChange={e => setLocalQuery(e.target.value)} placeholder="Filter this track…" className="w-full rounded-md border bg-background py-1 pl-7 pr-6 text-[11px] outline-none focus:ring-1 focus:ring-primary" aria-label="Filter this track" />
          {localQuery && <button onClick={() => setLocalQuery('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear filter"><X size={11} /></button>}
        </div>
        <div className="space-y-0.5">
          {listGenes.slice(0, LIST_LIMIT).map(g => (
            <div key={g.id} className="flex items-center justify-between gap-2 border-b border-dashed py-0.5 last:border-0">
              <span className="min-w-0 truncate text-[10px] font-medium text-foreground">{g.label || g.id}</span>
              <span className="shrink-0 font-mono text-[9px] text-muted-foreground">{formatPosition(Math.round(g.start))}–{formatPosition(Math.round(g.end))}</span>
            </div>
          ))}
          {listGenes.length > LIST_LIMIT && <p className="py-0.5 text-[10px] text-muted-foreground">+{listGenes.length - LIST_LIMIT} more…</p>}
        </div>
      </div>
    </div>
  );
}
import { memo, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { GENOMES } from '@/lib/cnv';

const chromosomes = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-3';

const ROW_H = 20; // px — height of each chromosome row
const ChrRow = memo(function ChrRow({ chr, index, size, max, chrVariants, selectedId, onSelect, hint }) {
  const count = chrVariants.length;
  const thickness = count > 1 ? Math.max(ROW_H / count, 0.6) : ROW_H;
  return (
    <div className="grid grid-cols-[28px_1fr] items-center gap-2">
      <span className="text-right font-mono text-[11px] text-muted-foreground">{chr}</span>
      <div className="relative" style={{ height: `${ROW_H}px` }}>
        <div className="absolute inset-y-1 left-0 rounded-full bg-muted" style={{ width: `${size / max * 100}%` }} />
        {chrVariants.map((v, vi) => {
          const barW = size / max * 100;
          const s = Math.max(0, Math.min(v.start, size));
          const e = Math.max(s, Math.min(v.end, size));
          let ml = s / size * barW;
          let mw = Math.max((e - s) / size * barW, 0.45);
          if (ml + mw > barW) ml = Math.max(0, barW - mw);
          const top = vi * thickness;
          return (
            <div key={v.id} className="contents">
              <button aria-label={`${v.type} ${v.label} on chromosome ${chr}`} onClick={() => onSelect(v)} title={v.label} className={`absolute min-w-[2px] rounded-sm transition hover:scale-y-125 focus:outline-none focus:ring-2 focus:ring-ring ${typeColor(v.type)} ${selectedId === v.id ? 'z-10 ring-2 ring-foreground ring-offset-2' : ''}`} style={{ left: `${ml}%`, width: `${mw}%`, top: `${top}px`, height: `${thickness}px` }} />
              {hint && selectedId === v.id && (
                <motion.span key="mhint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} style={{ left: `${ml + mw / 2}%` }} className="pointer-events-none absolute top-6 z-30 flex -translate-x-1/2 flex-col items-center justify-center">
                  <span className="whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[10px] font-medium text-background shadow-lg">Mira abajo — specs de la variante</span>
                  <ChevronDown size={15} className="mt-0.5 animate-bounce text-foreground" />
                </motion.span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});

export default memo(function GenomeOverview({ genome, variants, selected, onSelect }) {
  const sizes = GENOMES[genome];
  const max = sizes[0];
  const [hint, setHint] = useState(false);

  const byChr = useMemo(() => {
    const map = new Map();
    chromosomes.forEach(c => map.set(c, []));
    variants.forEach(v => { if (map.has(v.chromosome)) map.get(v.chromosome).push(v); });
    return map;
  }, [variants]);

  return (
    <div className="relative overflow-visible rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">Whole genome overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">{variants.length} variant{variants.length === 1 ? '' : 's'} · {genome}</p>
        </div>
        <div className="flex gap-4 text-xs">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-1" />Deletion</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-2" />Duplication</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-3" />Other</span>
        </div>
      </div>
      <div className="space-y-2.5">
        {chromosomes.map((chr, index) => (
          <ChrRow key={chr} chr={chr} index={index} size={sizes[index]} max={max} chrVariants={byChr.get(chr)} selectedId={selected?.id} onSelect={onSelect} hint={hint} />
        ))}
      </div>
    </div>
  );
});
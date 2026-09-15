import { memo, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { GENOMES } from '@/lib/cnv';

const chromosomes = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-3';
const SAMPLES = 120;

// Build a density array: for each of SAMPLES bins across the chromosome,
// count how many variants overlap that bin.
function buildDensity(chrVariants, size, typeFilter) {
  const filtered = typeFilter ? chrVariants.filter(v => v.type === typeFilter) : chrVariants;
  if (!filtered.length) return { density: new Array(SAMPLES).fill(0), max: 0 };
  const density = new Array(SAMPLES).fill(0);
  const binSize = size / SAMPLES;
  for (const v of filtered) {
    const s = Math.max(0, Math.min(v.start, size));
    const e = Math.max(s, Math.min(v.end, size));
    const startBin = Math.floor(s / binSize);
    const endBin = Math.min(SAMPLES - 1, Math.floor(e / binSize));
    for (let b = startBin; b <= endBin; b++) density[b]++;
  }
  return { density, max: Math.max(...density) };
}

// SVG area path for a density array, oriented up (peak pointing up).
function areaPathUp(density, max, w, h) {
  if (max === 0) return '';
  const step = w / (SAMPLES - 1);
  let path = `M 0 ${h}`;
  density.forEach((c, i) => {
    const y = h - (c / max) * h;
    path += ` L ${(i * step).toFixed(1)} ${y.toFixed(1)}`;
  });
  path += ` L ${w} ${h} Z`;
  return path;
}

// SVG area path oriented down (peak pointing down).
function areaPathDown(density, max, w, h) {
  if (max === 0) return '';
  const step = w / (SAMPLES - 1);
  let path = `M 0 0`;
  density.forEach((c, i) => {
    const y = (c / max) * h;
    path += ` L ${(i * step).toFixed(1)} ${y.toFixed(1)}`;
  });
  path += ` L ${w} 0 Z`;
  return path;
}

const DensityPlot = memo(function DensityPlot({ density, max, side, widthPct }) {
  const W = 100, H = 14;
  const path = side === 'up' ? areaPathUp(density, max, W, H) : areaPathDown(density, max, W, H);
  if (max === 0) return <div style={{ height: H, width: `${widthPct}%` }} />;
  const colorClass = side === 'up' ? 'fill-chart-2/40 stroke-chart-2/70' : 'fill-chart-1/40 stroke-chart-1/70';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: `${widthPct}%`, height: H }}>
      <path d={path} className={colorClass} strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
});

const ChrRow = memo(function ChrRow({ chr, index, size, max, chrVariants, selectedId, onSelect, hint }) {
  const dupDensity = useMemo(() => buildDensity(chrVariants, size, 'duplication'), [chrVariants, size]);
  const delDensity = useMemo(() => buildDensity(chrVariants, size, 'deletion'), [chrVariants, size]);
  const widthPct = size / max * 100;
  return (
    <div className="grid grid-cols-[28px_1fr] items-center gap-2">
      <span className="text-right font-mono text-[11px] text-muted-foreground">{chr}</span>
      <div className="flex flex-col">
        <DensityPlot density={dupDensity.density} max={dupDensity.max} side="up" widthPct={widthPct} />
        <div className="relative h-5">
          <div className="absolute inset-y-1 left-0 rounded-full bg-muted" style={{ width: `${size / max * 100}%` }} />
          {chrVariants.map(v => {
            const barW = size / max * 100;
            const s = Math.max(0, Math.min(v.start, size));
            const e = Math.max(s, Math.min(v.end, size));
            let ml = s / size * barW;
            let mw = Math.max((e - s) / size * barW, 0.45);
            if (ml + mw > barW) ml = Math.max(0, barW - mw);
            return (
              <div key={v.id} className="contents">
                <button aria-label={`${v.type} ${v.label} on chromosome ${chr}`} onClick={() => onSelect(v)} title={v.label} className={`absolute top-0 h-5 min-w-[4px] rounded-sm transition hover:scale-y-125 focus:outline-none focus:ring-2 focus:ring-ring ${typeColor(v.type)} ${selectedId === v.id ? 'z-10 ring-2 ring-foreground ring-offset-2' : ''}`} style={{ left: `${ml}%`, width: `${mw}%` }} />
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
        <DensityPlot density={delDensity.density} max={delDensity.max} side="down" widthPct={widthPct} />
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
import { useMemo, useState, memo } from 'react';
import { motion } from 'framer-motion';
import { GENOMES, formatPosition } from '@/lib/cnv';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-3';
const ROW_HEIGHT = 7; // px per patient — slim

function PatientRow({ patient, variants, sizes, maxChrLen, selectedId, onSelect, index }) {
  const [hover, setHover] = useState(null);

  // Calculate total genome width: sum of all chromosome lengths
  const totalLen = useMemo(() => sizes.reduce((a, b) => a + b, 0), [sizes]);

  // Map a variant to an x-offset within the full genome width
  const variantX = (v) => {
    let offset = 0;
    const chrIdx = CHRS.indexOf(v.chromosome);
    for (let i = 0; i < chrIdx; i++) offset += sizes[i];
    const startFrac = offset + (v.start / sizes[chrIdx]) * sizes[chrIdx];
    return (startFrac / totalLen) * 100;
  };

  const variantWidth = (v) => {
    const chrIdx = CHRS.indexOf(v.chromosome);
    const len = v.end - v.start;
    return Math.max((len / totalLen) * 100, 0.08);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: Math.min(index * 0.01, 0.3) }}
      className="relative border-b border-border/30"
      style={{ height: ROW_HEIGHT }}
      onMouseLeave={() => setHover(null)}
    >
      {variants.map(v => {
        const left = variantX(v);
        const width = variantWidth(v);
        const isSel = selectedId === v.id;
        return (
          <button
            key={v.id}
            onClick={() => onSelect(v)}
            onMouseEnter={e => { const r = e.currentTarget.getBoundingClientRect(); setHover({ v, x: r.left + r.width / 2, y: r.top }); }}
            className={`absolute top-0 ${typeColor(v.type)} ${isSel ? 'ring-1 ring-foreground z-10' : ''} hover:brightness-125`}
            style={{ left: `${left}%`, width: `${width}%`, height: ROW_HEIGHT }}
            title={`${v.label || v.type} · chr${v.chromosome}:${formatPosition(v.start)}-${formatPosition(v.end)}`}
          />
        );
      })}
      {hover && (
        <div className="pointer-events-none fixed z-50 max-w-[220px] -translate-x-1/2 -translate-y-full rounded-lg bg-foreground px-2 py-1 text-background shadow-xl" style={{ left: hover.x, top: hover.y - 4 }}>
          <p className="text-[10px] font-semibold leading-tight">{hover.v.label || hover.v.type}</p>
          <p className="font-mono text-[9px] text-background/70">chr{hover.v.chromosome}:{formatPosition(hover.v.start)}-{formatPosition(hover.v.end)}</p>
        </div>
      )}
    </motion.div>
  );
}

export default memo(function PatientOverview({ variants, genome, selected, onSelect }) {
  const sizes = GENOMES[genome];
  const maxChrLen = sizes[0];

  // Group variants by patient
  const patients = useMemo(() => {
    const map = new Map();
    variants.forEach(v => {
      const ann = v.annotations || {};
      const pid = ann.patient_id || v.source || 'Unknown';
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(v);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [variants]);

  // Chromosome tick positions (cumulative offsets as % of total)
  const chrTicks = useMemo(() => {
    const totalLen = sizes.reduce((a, b) => a + b, 0);
    let cum = 0;
    const ticks = [];
    sizes.forEach((len, i) => {
      ticks.push({ chr: CHRS[i], pos: (cum / totalLen) * 100 });
      cum += len;
    });
    return ticks;
  }, [sizes]);

  if (variants.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">Add variants to see the patient overview.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">Patient overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">{patients.length} patient{patients.length === 1 ? '' : 's'} · {variants.length} variant{variants.length === 1 ? '' : 's'} · {genome}</p>
        </div>
        <div className="flex gap-4 text-xs">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-1" />Deletion</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-2" />Duplication</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-3" />Other</span>
        </div>
      </div>

      {/* Chromosome axis */}
      <div className="relative mb-1 h-5">
        {chrTicks.map((tick, i) => (
          <div key={tick.chr} className="absolute top-0 flex flex-col items-center" style={{ left: `${tick.pos}%` }}>
            <div className="h-2 w-px bg-border" />
            <span className="mt-0.5 text-[8px] font-mono text-muted-foreground">{tick.chr}</span>
          </div>
        ))}
      </div>

      {/* Stacked patient rows */}
      <div className="overflow-auto rounded-lg border" style={{ maxHeight: '50vh' }}>
        <div className="relative" style={{ minWidth: '600px' }}>
          {patients.map(([pid, pVariants], i) => (
            <PatientRow
              key={pid}
              patient={pid}
              variants={pVariants}
              sizes={sizes}
              maxChrLen={maxChrLen}
              selectedId={selected?.id}
              onSelect={onSelect}
              index={i}
            />
          ))}
          {/* Patient labels (left gutter) */}
          {patients.map(([pid], i) => (
            <div
              key={pid}
              className="absolute left-0 truncate bg-card/80 pr-2 text-right font-mono text-[8px] text-muted-foreground"
              style={{ top: i * ROW_HEIGHT, width: '70px', height: ROW_HEIGHT, lineHeight: `${ROW_HEIGHT}px` }}
            >
              {pid.length > 10 ? pid.slice(0, 8) + '…' : pid}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
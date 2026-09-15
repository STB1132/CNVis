import { useMemo, useState, memo } from 'react';
import { motion } from 'framer-motion';
import { GENOMES, formatPosition } from '@/lib/cnv';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-3';
const typeHex = t => t === 'deletion' ? 'hsl(var(--chart-1))' : t === 'duplication' ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-3))';
const ROW_HEIGHT = 7;
const GUTTER = 80; // left gutter for patient labels + vertical legend

function PatientRow({ patient, variants, totalLen, sizes, selectedId, onSelect, index }) {
  const [hover, setHover] = useState(null);

  const variantX = (v) => {
    let offset = 0;
    const chrIdx = CHRS.indexOf(v.chromosome);
    for (let i = 0; i < chrIdx; i++) offset += sizes[i];
    const startFrac = offset + (v.start / sizes[chrIdx]) * sizes[chrIdx];
    return (startFrac / totalLen) * 100;
  };

  const variantWidth = (v) => {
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

  const totalLen = useMemo(() => sizes.reduce((a, b) => a + b, 0), [sizes]);

  const chrTicks = useMemo(() => {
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
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">Patient overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">{patients.length} patient{patients.length === 1 ? '' : 's'} · {variants.length} variant{variants.length === 1 ? '' : 's'} · {genome}</p>
        </div>
      </div>

      <div className="flex gap-2">
        {/* Vertical legend on the left side */}
        <div className="flex w-[70px] shrink-0 flex-col gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-[9px]">
            <span className={`h-2.5 w-2.5 rounded-full ${typeColor('deletion')}`} /><span className="text-muted-foreground">Del</span>
          </div>
          <div className="flex items-center gap-1.5 text-[9px]">
            <span className={`h-2.5 w-2.5 rounded-full ${typeColor('duplication')}`} /><span className="text-muted-foreground">Dup</span>
          </div>
          <div className="flex items-center gap-1.5 text-[9px]">
            <span className={`h-2.5 w-2.5 rounded-full ${typeColor('cnv')}`} /><span className="text-muted-foreground">Other</span>
          </div>
        </div>

        {/* Main plot area */}
        <div className="flex-1 overflow-auto" style={{ maxHeight: '50vh' }}>
          <div style={{ minWidth: '600px' }}>
            {/* Chromosome axis — aligned with patient rows below */}
            <div className="relative mb-1 h-5" style={{ marginLeft: GUTTER - 70 }}>
              {chrTicks.map(tick => (
                <div key={tick.chr} className="absolute top-0 flex flex-col items-center" style={{ left: `${tick.pos}%` }}>
                  <div className="h-2 w-px bg-border" />
                  <span className="mt-0.5 text-[8px] font-mono text-muted-foreground">{tick.chr}</span>
                </div>
              ))}
            </div>

            {/* Patient rows with labels */}
            <div className="relative">
              {patients.map(([pid, pVariants], i) => (
                <div key={pid} className="flex items-center" style={{ height: ROW_HEIGHT }}>
                  <div
                    className="shrink-0 truncate pr-2 text-right font-mono text-[8px] text-muted-foreground"
                    style={{ width: GUTTER - 70, height: ROW_HEIGHT, lineHeight: `${ROW_HEIGHT}px` }}
                    title={pid}
                  >
                    {pid.length > 10 ? pid.slice(0, 8) + '…' : pid}
                  </div>
                  <div className="relative flex-1" style={{ height: ROW_HEIGHT }}>
                    <PatientRow
                      patient={pid}
                      variants={pVariants}
                      totalLen={totalLen}
                      sizes={sizes}
                      selectedId={selected?.id}
                      onSelect={onSelect}
                      index={i}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
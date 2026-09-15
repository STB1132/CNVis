import { useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import { formatPosition } from '@/lib/cnv';
import MetadataStats from '@/components/cnv/MetadataStats';
import PatientOverview from '@/components/cnv/PatientOverview';
import PhenotypeView from '@/components/cnv/PhenotypeView';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const PALETTE = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))',
  'hsl(340 70% 55%)', 'hsl(160 60% 45%)', 'hsl(30 80% 55%)',
  'hsl(280 65% 60%)', 'hsl(200 70% 50%)', 'hsl(100 55% 45%)', 'hsl(10 75% 55%)',
];
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-3';

function VariantClassMatrix({ variants, selected, onSelect }) {
  const yGroups = useMemo(() => {
    const map = new Map();
    variants.forEach(v => {
      const val = v.type || 'cnv';
      if (!map.has(val)) map.set(val, []);
      map.get(val).push(v);
    });
    return [...map.entries()];
  }, [variants]);

  const chrCounts = useMemo(() => {
    const map = new Map();
    CHRS.forEach(c => map.set(c, { deletion: 0, duplication: 0, cnv: 0 }));
    variants.forEach(v => {
      if (map.has(v.chromosome)) {
        const row = map.get(v.chromosome);
        const t = v.type || 'cnv';
        if (row[t] != null) row[t]++;
      }
    });
    return map;
  }, [variants]);

  if (variants.length === 0) {
    return <div className="rounded-2xl border bg-card p-8 text-center shadow-sm"><p className="text-sm text-muted-foreground">Add variants to see metadata plots.</p></div>;
  }

  const maxCount = Math.max(...[...chrCounts.values()].flatMap(r => Object.values(r)), 1);

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-4">
        <h2 className="font-heading text-xl font-semibold">Variant class × Chromosome</h2>
        <p className="mt-1 text-sm text-muted-foreground">{yGroups.length} class{yGroups.length === 1 ? '' : 'es'} · {variants.length} variant{variants.length === 1 ? '' : 's'}</p>
      </div>

      <div className="max-h-[50vh] overflow-auto rounded-lg border">
        <table className="border-separate" style={{ borderSpacing: '3px' }}>
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-card px-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Class</th>
              {CHRS.map(c => <th key={c} className="px-0.5 text-[9px] font-medium text-muted-foreground" style={{ minWidth: 28 }}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {yGroups.map(([group, gVariants], pi) => (
              <motion.tr key={group} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: pi * 0.03 }}>
                <td className="sticky left-0 z-10 bg-card px-2 py-1 text-right text-[10px] font-medium text-foreground" title={group}>
                  <span className="block max-w-[100px] truncate capitalize">{group}</span>
                </td>
                {CHRS.map(c => {
                  const cellVariants = gVariants.filter(v => v.chromosome === c);
                  return (
                    <td key={c} className="align-middle" style={{ minWidth: 28, height: 32 }}>
                      <div className="relative flex h-8 w-7 items-center justify-center">
                        {cellVariants.length === 0 && <span className="text-[8px] text-muted-foreground/20">·</span>}
                        {cellVariants.length <= 4 ? (
                          <div className="flex flex-wrap items-center justify-center gap-0.5">
                            {cellVariants.map(v => (
                              <button
                                key={v.id}
                                onClick={() => onSelect(v)}
                                title={`${v.label || v.type} · chr${v.chromosome}:${formatPosition(v.start)}-${formatPosition(v.end)}`}
                                className={`rounded-full transition hover:scale-150 focus:outline-none focus:ring-2 focus:ring-ring ${typeColor(v.type)}`}
                                style={{ width: 5, height: 5, outline: selected?.id === v.id ? '2px solid hsl(var(--foreground))' : 'none', outlineOffset: 1 }}
                              />
                            ))}
                          </div>
                        ) : (
                          <button
                            onClick={() => onSelect(cellVariants[0])}
                            className="flex items-center justify-center rounded-full bg-muted-foreground/30 text-[8px] font-bold text-background transition hover:scale-110"
                            style={{ width: 22, height: 22 }}
                            title={`${cellVariants.length} variants`}
                          >
                            {cellVariants.length}
                          </button>
                        )}
                      </div>
                    </td>
                  );
                })}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default memo(function MetadataPlot({ variants, genome, selected, onSelect }) {
  if (variants.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">Add variants to see metadata plots.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <MetadataStats variants={variants} />
      <VariantClassMatrix variants={variants} selected={selected} onSelect={onSelect} />
      <PatientOverview variants={variants} genome={genome} selected={selected} onSelect={onSelect} />
      <PhenotypeView variants={variants} selected={selected} onSelect={onSelect} />
    </div>
  );
});
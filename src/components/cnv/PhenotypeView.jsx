import { useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import { formatPosition } from '@/lib/cnv';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-3';

function PhenotypeRow({ pheno, variants, selectedId, onSelect, index }) {
  const total = variants.length;
  const byType = useMemo(() => {
    const m = { deletion: 0, duplication: 0, cnv: 0 };
    variants.forEach(v => { const t = v.type || 'cnv'; if (m[t] != null) m[t]++; });
    return m;
  }, [variants]);

  return (
    <motion.tr
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <td className="sticky left-0 z-10 bg-card px-2 py-1.5 text-right text-[10px] font-medium text-foreground" title={pheno}>
        <span className="block max-w-[120px] truncate">{pheno}</span>
      </td>
      <td className="px-2 py-1.5 text-right text-[10px] font-mono text-muted-foreground">{total}</td>
      <td className="px-2 py-1.5">
        <div className="flex h-4 items-center gap-px">
          {byType.deletion > 0 && (
            <div className={`${typeColor('deletion')} h-full rounded-l-sm`} style={{ width: `${(byType.deletion / total) * 100}%` }} title={`${byType.deletion} deletions`} />
          )}
          {byType.duplication > 0 && (
            <div className={`${typeColor('duplication')} h-full`} style={{ width: `${(byType.duplication / total) * 100}%` }} title={`${byType.duplication} duplications`} />
          )}
          {byType.cnv > 0 && (
            <div className={`${typeColor('cnv')} h-full rounded-r-sm`} style={{ width: `${(byType.cnv / total) * 100}%` }} title={`${byType.cnv} other`} />
          )}
        </div>
      </td>
      <td className="px-1 py-1.5">
        <div className="flex flex-wrap items-center gap-0.5">
          {variants.slice(0, 12).map(v => (
            <button
              key={v.id}
              onClick={() => onSelect(v)}
              title={`${v.label || v.type} · chr${v.chromosome}:${formatPosition(v.start)}-${formatPosition(v.end)}`}
              className={`h-3 w-3 rounded-full ${typeColor(v.type)} transition hover:scale-150`}
              style={{ outline: selectedId === v.id ? '2px solid hsl(var(--foreground))' : 'none', outlineOffset: 1 }}
            />
          ))}
          {variants.length > 12 && <span className="text-[8px] text-muted-foreground">+{variants.length - 12}</span>}
        </div>
      </td>
    </motion.tr>
  );
}

export default memo(function PhenotypeView({ variants, selected, onSelect }) {
  const phenotypes = useMemo(() => {
    const map = new Map();
    variants.forEach(v => {
      const ann = v.annotations || {};
      const pheno = ann.phenotype || ann.pheno || 'Unknown';
      if (!map.has(pheno)) map.set(pheno, []);
      map.get(pheno).push(v);
    });
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [variants]);

  if (variants.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">Add variants to see phenotype plots.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">Phenotype view</h2>
          <p className="mt-1 text-sm text-muted-foreground">{phenotypes.length} phenotype{phenotypes.length === 1 ? '' : 's'} · {variants.length} variant{variants.length === 1 ? '' : 's'}</p>
        </div>
        <div className="flex gap-4 text-xs">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-1" />Deletion</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-2" />Duplication</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-3" />Other</span>
        </div>
      </div>

      <div className="max-h-[50vh] overflow-auto rounded-lg border">
        <table className="w-full border-separate" style={{ borderSpacing: '3px' }}>
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-card px-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Phenotype</th>
              <th className="px-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Count</th>
              <th className="px-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Distribution</th>
              <th className="px-1 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Variants</th>
            </tr>
          </thead>
          <tbody>
            {phenotypes.map(([pheno, pVariants], i) => (
              <PhenotypeRow
                key={pheno}
                pheno={pheno}
                variants={pVariants}
                selectedId={selected?.id}
                onSelect={onSelect}
                index={i}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
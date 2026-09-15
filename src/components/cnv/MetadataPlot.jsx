import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { formatPosition } from '@/lib/cnv';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');

const PALETTE = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))',
  'hsl(340 70% 55%)', 'hsl(160 60% 45%)', 'hsl(30 80% 55%)',
  'hsl(280 65% 60%)', 'hsl(200 70% 50%)', 'hsl(100 55% 45%)', 'hsl(10 75% 55%)',
];

// Collect all annotation keys across variants and classify them as numeric or categorical.
function collectFields(variants) {
  const valueMap = new Map(); // key -> Set of values
  variants.forEach(v => {
    const ann = v.annotations || {};
    const builtins = {
      type: v.type,
      length: v.end - v.start,
      start: v.start,
      end: v.end,
      label: v.label,
      source: v.source,
      chromosome: v.chromosome,
    };
    const all = { ...builtins, ...ann };
    for (const [k, val] of Object.entries(all)) {
      if (val == null || val === '') continue;
      if (!valueMap.has(k)) valueMap.set(k, new Set());
      valueMap.get(k).add(val);
    }
  });
  const numeric = [], categorical = [];
  for (const [key, vals] of valueMap) {
    const arr = [...vals];
    const numCount = arr.filter(v => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v)) && v.trim() !== '')).length;
    if (numCount / arr.length > 0.7 && arr.length > 1) numeric.push(key);
    else if (arr.length > 1 && arr.length <= 50) categorical.push(key);
  }
  return { numeric, categorical };
}

const toNum = v => typeof v === 'number' ? v : Number(v);

export default function MetadataPlot({ variants, selected, onSelect }) {
  const { numeric, categorical } = useMemo(() => collectFields(variants), [variants]);

  const [yField, setYField] = useState('');
  const [xField, setXField] = useState('');
  const [sizeField, setSizeField] = useState('');
  const [colorField, setColorField] = useState('');

  // Auto-select defaults
  const effY = yField || (categorical.includes('source') ? 'source' : categorical[0] || '');
  const effX = xField || 'chromosome';
  const effSize = sizeField || (numeric.includes('length') ? 'length' : numeric[0] || '');
  const effColor = colorField || (categorical.includes('type') ? 'type' : categorical[0] || '');

  // Get all fields (numeric + categorical) for axis selection
  const allFields = useMemo(() => [...new Set([...numeric, ...categorical])], [numeric, categorical]);

  const getFieldVal = (v, field) => {
    if (!field) return null;
    const ann = v.annotations || {};
    const all = { type: v.type, length: v.end - v.start, start: v.start, end: v.end, label: v.label, source: v.source, chromosome: v.chromosome, ...ann };
    return all[field];
  };

  // Build Y axis groups (rows)
  const yGroups = useMemo(() => {
    if (!effY) return [['All', variants]];
    const map = new Map();
    variants.forEach(v => {
      const val = String(getFieldVal(v, effY) ?? 'Unknown');
      if (!map.has(val)) map.set(val, []);
      map.get(val).push(v);
    });
    return [...map.entries()];
  }, [variants, effY]);

  // Build X axis values (columns)
  const xValues = useMemo(() => {
    if (effX === 'chromosome') return CHRS;
    const set = new Set();
    variants.forEach(v => {
      const val = getFieldVal(v, effX);
      if (val != null && val !== '') set.add(String(val));
    });
    return [...set].sort((a, b) => {
      const na = Number(a), nb = Number(b);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [variants, effX]);

  // Build color legend
  const colorLegend = useMemo(() => {
    if (!effColor) return { map: {}, values: [] };
    const vals = new Set();
    variants.forEach(v => {
      const val = getFieldVal(v, effColor);
      if (val != null && val !== '') vals.add(String(val));
    });
    const values = [...vals];
    const map = {};
    values.forEach((v, i) => { map[v] = PALETTE[i % PALETTE.length]; });
    return { map, values };
  }, [variants, effColor]);

  // Compute numeric range for sizing
  const sizeRange = useMemo(() => {
    if (!effSize) return null;
    let min = Infinity, max = -Infinity;
    variants.forEach(v => {
      const val = getFieldVal(v, effSize);
      if (val != null && val !== '') {
        const n = toNum(val);
        if (!isNaN(n)) { if (n < min) min = n; if (n > max) max = n; }
      }
    });
    if (min === Infinity) return null;
    return { min, max };
  }, [variants, effSize]);

  const getRadius = (val) => {
    if (!sizeRange || val == null || val === '') return 5;
    const n = toNum(val);
    if (isNaN(n)) return 5;
    const range = sizeRange.max - sizeRange.min || 1;
    const norm = (n - sizeRange.min) / range;
    return 3 + norm * 9;
  };

  const getColor = (val) => {
    if (val == null || val === '') return 'hsl(var(--muted-foreground))';
    return colorLegend.map[String(val)] || 'hsl(var(--muted-foreground))';
  };

  if (variants.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">Add variants to see metadata plots.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-semibold">Metadata plots</h2>
          <p className="mt-1 text-sm text-muted-foreground">{yGroups.length} group{yGroups.length === 1 ? '' : 's'} · {variants.length} variant{variants.length === 1 ? '' : 's'}</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">Y axis (rows)</span>
            <select value={effY} onChange={e => setYField(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-xs">
              {categorical.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">X axis (columns)</span>
            <select value={effX} onChange={e => setXField(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-xs">
              {allFields.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">Dot size (numeric)</span>
            <select value={effSize} onChange={e => setSizeField(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-xs">
              <option value="">None (uniform)</option>
              {numeric.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">Dot color (category)</span>
            <select value={effColor} onChange={e => setColorField(e.target.value)} className="rounded-md border bg-background px-2 py-1.5 text-xs">
              <option value="">None (uniform)</option>
              {categorical.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
        </div>
      </div>

      {/* Legend */}
      {effColor && colorLegend.values.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-muted-foreground">{effColor}:</span>
          {colorLegend.values.map(v => (
            <span key={v} className="flex items-center gap-1.5 text-xs">
              <span className="h-3 w-3 rounded-full" style={{ background: colorLegend.map[v] }} />
              {v}
            </span>
          ))}
        </div>
      )}

      {/* Matrix table */}
      <div className="max-h-[60vh] overflow-auto rounded-lg border">
        <table className="border-separate" style={{ borderSpacing: '3px' }}>
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-card px-2 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{effY || 'Group'}</th>
              {xValues.map(c => (
                <th key={c} className="px-0.5 text-[9px] font-medium text-muted-foreground" style={{ minWidth: 28 }}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {yGroups.map(([group, gVariants], pi) => (
              <motion.tr
                key={group}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: pi * 0.03 }}
              >
                <td className="sticky left-0 z-10 bg-card px-2 py-1 text-right text-[10px] font-medium text-foreground" title={group}>
                  <span className="block max-w-[120px] truncate">{group}</span>
                </td>
                {xValues.map(c => {
                  const cellVariants = gVariants.filter(v => {
                    const val = getFieldVal(v, effX);
                    return val != null && String(val) === c;
                  });
                  return (
                    <td key={c} className="align-middle" style={{ minWidth: 28, height: 32 }}>
                      <div className="relative flex h-8 w-7 items-center justify-center">
                        {cellVariants.length === 0 && <span className="text-[8px] text-muted-foreground/20">·</span>}
                        {cellVariants.length <= 4 ? (
                          <div className="flex flex-wrap items-center justify-center gap-0.5">
                            {cellVariants.map(v => {
                              const r = getRadius(getFieldVal(v, effSize));
                              const bg = getColor(getFieldVal(v, effColor));
                              return (
                                <button
                                  key={v.id}
                                  onClick={() => onSelect(v)}
                                  title={`${v.label || v.type} · chr${v.chromosome}:${formatPosition(v.start)}-${formatPosition(v.end)}`}
                                  className="rounded-full transition hover:scale-150 focus:outline-none focus:ring-2 focus:ring-ring"
                                  style={{ width: r, height: r, background: bg, outline: selected?.id === v.id ? '2px solid hsl(var(--foreground))' : 'none', outlineOffset: 1 }}
                                />
                              );
                            })}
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

      {/* Size legend */}
      {effSize && sizeRange && (
        <div className="mt-4 flex items-center gap-3">
          <span className="text-xs font-semibold text-muted-foreground">{effSize}:</span>
          <span className="text-[10px] text-muted-foreground">{formatPosition(Math.round(sizeRange.min))}</span>
          <div className="flex items-center gap-1">
            {[3, 6, 9, 12].map(r => (
              <span key={r} className="rounded-full bg-muted-foreground/40" style={{ width: r, height: r }} />
            ))}
          </div>
          <span className="text-[10px] text-muted-foreground">{formatPosition(Math.round(sizeRange.max))}</span>
        </div>
      )}
    </div>
  );
}
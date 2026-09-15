import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { formatPosition } from '@/lib/cnv';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');

const MARGIN = { top: 10, right: 16, bottom: 28, left: 130 };
const CELL_W = 32;
const CELL_H = 36;

export default function MetadataScatter({ patients, effSize, effColor, getRadius, getColor, getFieldVal, selected, onSelect }) {
  const nPatients = patients.length;
  const nChrs = CHRS.length;
  const plotW = nChrs * CELL_W;
  const plotH = nPatients * CELL_H;
  const svgW = plotW + MARGIN.left + MARGIN.right;
  const svgH = plotH + MARGIN.top + MARGIN.bottom;

  // Collect all dots
  const dots = useMemo(() => {
    const arr = [];
    patients.forEach(([patient, pVariants], pi) => {
      pVariants.forEach(v => {
        const ci = CHRS.indexOf(v.chromosome);
        if (ci < 0) return;
        const r = getRadius(getFieldVal(v, effSize));
        const bg = getColor(getFieldVal(v, effColor));
        arr.push({
          id: v.id,
          variant: v,
          x: MARGIN.left + ci * CELL_W + CELL_W / 2,
          y: MARGIN.top + pi * CELL_H + CELL_H / 2,
          r,
          bg,
          isSel: selected?.id === v.id,
        });
      });
    });
    return arr;
  }, [patients, effSize, effColor, getRadius, getColor, getFieldVal, selected]);

  return (
    <div className="overflow-auto">
      <svg width={svgW} height={svgH} className="block" style={{ minWidth: '100%' }}>
        {/* Row backgrounds (alternating) */}
        {patients.map(([patient], pi) => (
          <rect
            key={`bg-${pi}`}
            x={MARGIN.left}
            y={MARGIN.top + pi * CELL_H}
            width={plotW}
            height={CELL_H}
            fill={pi % 2 === 0 ? 'hsl(var(--muted) / 0.3)' : 'transparent'}
          />
        ))}

        {/* Column grid lines */}
        {CHRS.map((c, ci) => (
          <line
            key={`vgrid-${ci}`}
            x1={MARGIN.left + ci * CELL_W}
            y1={MARGIN.top}
            x2={MARGIN.left + ci * CELL_W}
            y2={MARGIN.top + plotH}
            stroke="hsl(var(--border))"
            strokeWidth={0.5}
          />
        ))}

        {/* Row grid lines */}
        {patients.map(([patient], pi) => (
          <line
            key={`hgrid-${pi}`}
            x1={MARGIN.left}
            y1={MARGIN.top + pi * CELL_H}
            x2={MARGIN.left + plotW}
            y2={MARGIN.top + pi * CELL_H}
            stroke="hsl(var(--border))"
            strokeWidth={0.5}
          />
        ))}
        <line
          x1={MARGIN.left}
          y1={MARGIN.top + plotH}
          x2={MARGIN.left + plotW}
          y2={MARGIN.top + plotH}
          stroke="hsl(var(--border))"
          strokeWidth={0.5}
        />

        {/* Y axis: patient labels */}
        {patients.map(([patient], pi) => (
          <text
            key={`ylabel-${pi}`}
            x={MARGIN.left - 8}
            y={MARGIN.top + pi * CELL_H + CELL_H / 2 + 3}
            textAnchor="end"
            className="fill-foreground"
            style={{ fontSize: 10, fontFamily: 'var(--font-mono)' }}
          >
            {patient.length > 16 ? patient.slice(0, 15) + '…' : patient}
          </text>
        ))}

        {/* X axis: chromosome labels */}
        {CHRS.map((c, ci) => (
          <text
            key={`xlabel-${ci}`}
            x={MARGIN.left + ci * CELL_W + CELL_W / 2}
            y={MARGIN.top + plotH + 16}
            textAnchor="middle"
            className="fill-muted-foreground"
            style={{ fontSize: 9, fontFamily: 'var(--font-mono)' }}
          >
            {c}
          </text>
        ))}

        {/* Axis titles */}
        <text
          x={MARGIN.left + plotW / 2}
          y={svgH - 4}
          textAnchor="middle"
          className="fill-muted-foreground"
          style={{ fontSize: 10, fontWeight: 600 }}
        >
          Chromosome
        </text>
        <text
          x={14}
          y={MARGIN.top + plotH / 2}
          textAnchor="middle"
          className="fill-muted-foreground"
          style={{ fontSize: 10, fontWeight: 600 }}
          transform={`rotate(-90, 14, ${MARGIN.top + plotH / 2})`}
        >
          Patient
        </text>

        {/* Dots */}
        {dots.map(d => (
          <motion.circle
            key={d.id}
            cx={d.x}
            cy={d.y}
            r={d.r}
            fill={d.bg}
            stroke={d.isSel ? 'hsl(var(--foreground))' : 'none'}
            strokeWidth={d.isSel ? 2 : 0}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            style={{ cursor: 'pointer', transformOrigin: `${d.x}px ${d.y}px` }}
            onClick={() => onSelect(d.variant)}
          >
            <title>{`${d.variant.label || d.variant.type} · chr${d.variant.chromosome}:${formatPosition(d.variant.start)}-${formatPosition(d.variant.end)}`}</title>
          </motion.circle>
        ))}

        {/* Cluster count badges for cells with >4 variants */}
        {patients.map(([patient, pVariants], pi) =>
          CHRS.map((c, ci) => {
            const cellVariants = pVariants.filter(v => v.chromosome === c);
            if (cellVariants.length <= 4) return null;
            const cx = MARGIN.left + ci * CELL_W + CELL_W / 2;
            const cy = MARGIN.top + pi * CELL_H + CELL_H / 2;
            return (
              <g key={`cluster-${pi}-${ci}`} style={{ cursor: 'pointer' }} onClick={() => onSelect(cellVariants[0])}>
                <circle cx={cx} cy={cy} r={11} fill="hsl(var(--muted-foreground) / 0.3)" />
                <text x={cx} y={cy + 3} textAnchor="middle" className="fill-background" style={{ fontSize: 8, fontWeight: 700 }}>
                  {cellVariants.length}
                </text>
                <title>{`${cellVariants.length} variants in chr${c}`}</title>
              </g>
            );
          })
        )}
      </svg>
    </div>
  );
}
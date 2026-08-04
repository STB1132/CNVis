import { useRef } from 'react';
import hg38 from '@/data/cytoband_GRCh38.json';
import hg37 from '@/data/cytoband_GRCh37.json';

const DATA = { GRCh38: hg38, GRCh37: hg37 };
const STAIN = {
  gneg: '#ffffff', gpos25: '#d9d9d9', gpos50: '#a6a6a6', gpos75: '#595959', gpos100: '#262626',
  gvar: '#cc0000', acen: '#cc0000', stalk: '#a6a6a6'
};
const VAR_COLOR = { deletion: 'hsl(var(--chart-1))', duplication: 'hsl(var(--chart-2))', cnv: 'hsl(var(--chart-4))' };

export default function CytobandIdeogram({ genome, chr, chrLength, win, variants = [], onPan }) {
  const bands = (DATA[genome] && DATA[genome][chr]) || [];
  const span = chrLength || 1;
  const acen = bands.find(b => b[3] === 'acen');
  const cmX = acen ? ((acen[0] + acen[1]) / 2 / span) * 1000 : null;
  const R = 40, pw = 26, neckTop = 14, neckBot = 26;
  const bodyPath = cmX === null
    ? `M ${R},0 L ${1000 - R},0 A ${R},${R} 0 0 1 ${1000 - R},40 L ${R},40 A ${R},${R} 0 0 1 ${R},0 Z`
    : `M ${R},0 L ${cmX - pw},0 Q ${cmX},0 ${cmX},${neckTop} Q ${cmX},0 ${cmX + pw},0 L ${1000 - R},0 A ${R},${R} 0 0 1 ${1000 - R},40 L ${cmX + pw},40 Q ${cmX},40 ${cmX},${neckBot} Q ${cmX},40 ${cmX - pw},40 L ${R},40 A ${R},${R} 0 0 1 ${R},0 Z`;

  const wrapRef = useRef(null);
  const drag = useRef(null);

  const onDown = (e) => {
    if (!onPan || !win) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const sp = win.end - win.start;
    drag.current = { x: e.clientX, start: win.start, rect, sp };
    const onMove = ev => {
      const d = ((ev.clientX - drag.current.x) / drag.current.rect.width) * span;
      let s = drag.current.start + d;
      if (s < 0) s = 0;
      if (s + drag.current.sp > span) s = span - drag.current.sp;
      onPan(Math.round(s));
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); drag.current = null; };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  };

  const vLeft = win ? (win.start / span) * 1000 : 0;
  const vW = win ? Math.max((win.end - win.start) / span * 1000, 1) : 1000;

  return (
    <div className="rounded-md bg-background border border-border shadow-md">
      <div ref={wrapRef} onPointerDown={onDown} className={`relative h-8 w-full overflow-visible ${onPan ? 'cursor-grab active:cursor-grabbing' : ''}`}>
        <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <defs>
            <clipPath id={`chrclip-${chr}`}>
              <path d={bodyPath} />
            </clipPath>
          </defs>
          <g clipPath={`url(#chrclip-${chr})`}>
            <rect x="0" y="0" width="1000" height="40" fill="#ffffff" />
            {bands.map((b, i) => (
              <rect key={i} x={(b[0] / span) * 1000} y="0" width={Math.max(((b[1] - b[0]) / span) * 1000, 0.1)} height="40" fill={STAIN[b[3]] || '#cccccc'} />
            ))}
            {variants.map(v => (
              <rect key={v.id} x={(v.start / span) * 1000} y="0" width={Math.max((v.end - v.start) / span * 1000, 1)} height="7" fill={VAR_COLOR[v.type] || VAR_COLOR.cnv} />
            ))}
            {win && <rect x={vLeft} y="0" width={vW} height="40" fill="hsl(var(--primary))" fillOpacity="0.18" stroke="hsl(var(--primary))" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
          </g>
          <path d={bodyPath} fill="none" stroke="hsl(var(--border))" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="relative h-3 w-full overflow-hidden">
        {bands.map((b, i) => {
          const left = (b[0] / span) * 100;
          const width = ((b[1] - b[0]) / span) * 100;
          if (width < 2.4) return null;
          return <span key={i} className="absolute top-0 -translate-x-1/2 font-mono text-[8px] leading-3 text-muted-foreground" style={{ left: `${left + width / 2}%` }}>{b[2]}</span>;
        })}
      </div>
    </div>
  );
}
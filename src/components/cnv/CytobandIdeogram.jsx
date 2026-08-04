import hg38 from '@/data/cytoband_GRCh38.json';
import hg37 from '@/data/cytoband_GRCh37.json';

const DATA = { GRCh38: hg38, GRCh37: hg37 };
const STAIN = {
  gneg: '#ffffff', gpos25: '#d9d9d9', gpos50: '#a6a6a6', gpos75: '#595959', gpos100: '#262626',
  gvar: '#cc0000', acen: '#cc0000', stalk: '#a6a6a6'
};

export default function CytobandIdeogram({ genome, chr, chrLength }) {
  const bands = (DATA[genome] && DATA[genome][chr]) || [];
  const span = chrLength || 1;
  const acen = bands.find(b => b[3] === 'acen');
  const cmX = acen ? ((acen[0] + acen[1]) / 2 / span) * 1000 : null;
  const R = 18, pw = 22, neckTop = 15, neckBot = 25;
  const bodyPath = cmX === null
    ? `M ${R},0 L ${1000 - R},0 A ${R},${R} 0 0 1 ${1000 - R},40 L ${R},40 A ${R},${R} 0 0 1 ${R},0 Z`
    : `M ${R},0 L ${cmX - pw},0 Q ${cmX},0 ${cmX},${neckTop} Q ${cmX},0 ${cmX + pw},0 L ${1000 - R},0 A ${R},${R} 0 0 1 ${1000 - R},40 L ${cmX + pw},40 Q ${cmX},40 ${cmX},${neckBot} Q ${cmX},40 ${cmX - pw},40 L ${R},40 A ${R},${R} 0 0 1 ${R},0 Z`;

  return (
    <div className="rounded-md bg-background px-1">
      <div className="relative h-5 w-full">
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
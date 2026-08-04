import hg38 from '@/data/cytoband_GRCh38.json';
import hg37 from '@/data/cytoband_GRCh37.json';

const DATA = { GRCh38: hg38, GRCh37: hg37 };
const STAIN = {
  gneg: '#ffffff', gpos25: '#d9d9d9', gpos50: '#a6a6a6', gpos75: '#595959', gpos100: '#262626',
  gvar: '#cc0000', acen: '#cc0000', stalk: '#a6a6a6'
};

export default function CytobandIdeogram({ genome, chr, win, chrLength }) {
  const bands = (DATA[genome] && DATA[genome][chr]) || [];
  const span = chrLength || 1;
  const viewLeft = (win.start / span) * 100;
  const viewWidth = Math.max(((win.end - win.start) / span) * 100, 0.3);
  return (
    <div className="border-b bg-background">
      <div className="relative h-4 w-full overflow-hidden border-x border-border">
        {bands.map((b, i) => {
          const left = (b[0] / span) * 100;
          const width = Math.max(((b[1] - b[0]) / span) * 100, 0.1);
          const color = STAIN[b[3]] || '#cccccc';
          return <div key={i} title={`${b[2]} · ${b[3]}`} className="absolute top-0 bottom-0 border-r border-background" style={{ left: `${left}%`, width: `${width}%`, background: color }} />;
        })}
        <div className="pointer-events-none absolute inset-y-0 border-2 border-red-500 bg-red-500/10" style={{ left: `${viewLeft}%`, width: `${viewWidth}%` }} />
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
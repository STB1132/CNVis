import { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { packRows } from '@/lib/stacking';
import { formatPosition } from '@/lib/cnv';

const ROW_H = 16;
const MAX_ROWS = 25;
const LIST_LIMIT = 20;

export default function StackedItems({ items, win, track, query, colorFn, onSelect, selected, onItemEnter, onItemMove, onItemLeave, labelFn }) {
  const span = win.end - win.start || 1;
  const pct = pos => ((pos - win.start) / span) * 100;
  const ql = (query || '').toLowerCase();
  const hl = it => ql ? ((it.label || '').toLowerCase().includes(ql) ? 'ring-2 ring-amber-400 z-10' : 'opacity-30') : '';

  const [localQuery, setLocalQuery] = useState('');
  const lql = localQuery.trim().toLowerCase();
  const listItems = useMemo(() => {
    if (!lql) return items;
    return items.filter(it => (labelFn(it) || it.id || '').toLowerCase().includes(lql));
  }, [items, lql, labelFn]);

  if (!items || items.length === 0) return <p className="py-2 text-[10px] text-muted-foreground">No items in view.</p>;

  const { rows, rowCount } = packRows(items);
  const capped = rowCount > MAX_ROWS;
  const visible = capped ? rows.filter(r => r.row < MAX_ROWS) : rows;
  const height = Math.min(rowCount, MAX_ROWS) * ROW_H + 4;

  return (
    <div>
      <div className="relative w-full overflow-hidden rounded bg-muted/30" style={{ height }}>
        {visible.map(({ item, row }) => {
          const left = pct(Math.max(item.start, win.start));
          const width = Math.max(pct(Math.min(item.end, win.end)) - left, 0.5);
          const top = row * ROW_H + 2;
          return (
            <button key={item.id} onClick={onSelect ? () => onSelect(item) : undefined} onMouseEnter={e => onItemEnter(e, item, track)} onMouseMove={onItemMove} onMouseLeave={onItemLeave} className={`absolute min-w-[3px] rounded ${colorFn(item)} hover:brightness-110 ${selected?.id === item.id ? 'ring-2 ring-foreground' : ''} ${hl(item)}`} style={{ left: `${left}%`, width: `${width}%`, top, height: ROW_H - 4 }} title={labelFn(item)}>
              {width > 6 && <span className="pointer-events-none absolute left-0 top-0 max-w-full truncate px-0.5 text-[9px] font-medium text-primary-foreground">{labelFn(item)}</span>}
            </button>
          );
        })}
      </div>
      {capped && <p className="mt-1 text-[10px] text-muted-foreground">Showing {MAX_ROWS} of {rowCount} rows to keep things responsive.</p>}
      <div className="mt-2 space-y-1">
        <div className="relative">
          <Search size={12} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={localQuery} onChange={e => setLocalQuery(e.target.value)} placeholder="Filter this track…" className="w-full rounded-md border bg-background py-1 pl-7 pr-6 text-[11px] outline-none focus:ring-1 focus:ring-primary" aria-label="Filter this track" />
          {localQuery && <button onClick={() => setLocalQuery('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear filter"><X size={11} /></button>}
        </div>
        <div className="space-y-0.5">
          {listItems.slice(0, LIST_LIMIT).map(it => (
            <div key={it.id} className="flex items-center justify-between gap-2 border-b border-dashed py-0.5 last:border-0">
              <span className="flex min-w-0 items-center gap-1.5 truncate text-[10px] font-medium text-foreground"><span className={`h-2 w-2 shrink-0 rounded-sm ${colorFn(it)}`} />{labelFn(it) || it.id}</span>
              <span className="shrink-0 font-mono text-[9px] text-muted-foreground">{formatPosition(Math.round(it.start))}–{formatPosition(Math.round(it.end))}</span>
            </div>
          ))}
          {listItems.length > LIST_LIMIT && <p className="py-0.5 text-[10px] text-muted-foreground">+{listItems.length - LIST_LIMIT} more…</p>}
        </div>
      </div>
    </div>
  );
}
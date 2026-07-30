import { useRef, useState, useEffect } from 'react';
import { Plus, Minus, Maximize2 } from 'lucide-react';
import { GENOMES, formatPosition } from '@/lib/cnv';
import TrackManager from '@/components/cnv/TrackManager';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-4';

export default function ChromosomeBrowser({ genome, variants, selected, onSelect, tracks, onAddTrack, onRemoveTrack }) {
  const sizes = GENOMES[genome];
  const [chr, setChr] = useState(() => variants[0]?.chromosome || '1');
  const L = sizes[CHRS.indexOf(chr)];
  const [win, setWin] = useState({ start: 0, end: L });
  const trackRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => { setWin({ start: 0, end: sizes[CHRS.indexOf(chr)] }); }, [chr, genome]);
  useEffect(() => { if (selected && CHRS.includes(selected.chromosome) && selected.chromosome !== chr) setChr(selected.chromosome); }, [selected]);
  useEffect(() => {
    if (!selected || selected.chromosome !== chr) return;
    if (selected.start < win.start || selected.end > win.end) {
      const c = (selected.start + selected.end) / 2; const span = win.end - win.start;
      let s = c - span / 2; if (s < 0) s = 0; if (s + span > L) s = L - span;
      setWin({ start: Math.round(s), end: Math.round(Math.min(L, s + span)) });
    }
  }, [selected]);

  const chrVariants = variants.filter(v => v.chromosome === chr);
  const inView = chrVariants.filter(v => v.end >= win.start && v.start <= win.end);
  const span = win.end - win.start || 1;
  const clampWin = w => ({ start: Math.max(0, Math.round(w.start)), end: Math.min(L, Math.round(w.end)) });

  const onTrackPointerDown = (e) => {
    const rect = trackRef.current.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const curSpan = win.end - win.start;
    let c = frac * L; let s = c - curSpan / 2; if (s < 0) s = 0; if (s + curSpan > L) s = L - curSpan;
    const newWin = clampWin({ start: s, end: s + curSpan });
    setWin(newWin);
    drag.current = { x: e.clientX, start: newWin.start, rect };
    const onMove = (ev) => {
      if (!drag.current) return;
      const dPos = ((ev.clientX - drag.current.x) / drag.current.rect.width) * L;
      let ns = drag.current.start + dPos; let ne = ns + curSpan;
      if (ns < 0) { ns = 0; ne = curSpan; }
      if (ne > L) { ne = L; ns = L - curSpan; }
      setWin(clampWin({ start: ns, end: ne }));
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); drag.current = null; };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  };

  const zoom = factor => {
    const c = (win.start + win.end) / 2; let ns = span * factor; if (ns < 200) ns = 200;
    let s = c - ns / 2; let e = s + ns; if (s < 0) s = 0; if (e > L) { e = L; s = L - ns; }
    setWin(clampWin({ start: s, end: e }));
  };
  const reset = () => setWin({ start: 0, end: L });
  const pct = pos => ((pos - win.start) / span) * 100;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => Math.round(win.start + f * span));

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-heading text-lg font-semibold">Chromosome browser</h2><p className="mt-0.5 text-sm text-muted-foreground">Drag the window to browse · chr{chr} · {formatPosition(L)} bp</p></div>
        <div className="flex items-center gap-2">
          <select aria-label="Chromosome" value={chr} onChange={e => setChr(e.target.value)} className="rounded-lg border bg-background px-2.5 py-1.5 text-sm">
            {CHRS.map(c => <option key={c} value={c}>chr{c}</option>)}
          </select>
          <div className="flex items-center rounded-lg border">
            <button aria-label="Zoom in" onClick={() => zoom(0.5)} className="rounded-l-lg px-2.5 py-1.5 text-muted-foreground hover:bg-muted"><Minus size={15} /></button>
            <button aria-label="Zoom out" onClick={() => zoom(2)} className="border-x px-2.5 py-1.5 text-muted-foreground hover:bg-muted"><Plus size={15} /></button>
            <button aria-label="Reset" onClick={reset} className="rounded-r-lg px-2.5 py-1.5 text-muted-foreground hover:bg-muted"><Maximize2 size={14} /></button>
          </div>
        </div>
      </div>

      {/* minimap */}
      <div ref={trackRef} onPointerDown={onTrackPointerDown} className="relative h-11 cursor-pointer touch-none rounded-lg bg-muted">
        {chrVariants.map(v => (
          <span key={v.id} title={`${v.type} · ${v.label}`} className={`absolute top-1.5 h-2 min-w-[2px] rounded-sm ${typeColor(v.type)}`} style={{ left: `${(v.start / L) * 100}%`, width: `${Math.max((v.end - v.start) / L * 100, 0.3)}%` }} />
        ))}
        <span className="absolute inset-y-0 border-2 border-foreground/70 rounded-md bg-foreground/5" style={{ left: `${(win.start / L) * 100}%`, width: `${(win.end - win.start) / L * 100}%` }} />
      </div>

      {/* detail */}
      <div className="relative mt-3 h-24 overflow-hidden rounded-lg border bg-muted/30">
        <div className="absolute inset-x-0 top-0 flex justify-between px-2 py-1 text-[10px] font-mono text-muted-foreground">
          <span>{formatPosition(win.start)}</span><span>{formatPosition(win.end)}</span>
        </div>
        {ticks.slice(1, -1).map((t, i) => (
          <span key={i} className="absolute top-6 bottom-2 w-px bg-foreground/10" style={{ left: `${pct(t)}%` }}>
            <span className="absolute bottom-0 left-1 text-[9px] font-mono text-muted-foreground">{formatPosition(t)}</span>
          </span>
        ))}
        {inView.map(v => (
          <button key={v.id} onClick={() => onSelect(v)} title={v.label} className={`absolute top-7 bottom-5 min-w-[3px] rounded-sm transition hover:brightness-110 ${typeColor(v.type)} ${selected?.id === v.id ? 'ring-2 ring-foreground' : ''}`} style={{ left: `${pct(Math.max(v.start, win.start))}%`, width: `${Math.max(pct(Math.min(v.end, win.end)) - pct(Math.max(v.start, win.start)), 0.5)}%` }} />
        ))}
        {!inView.length && <p className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">No variants in this region</p>}
      </div>

      {/* annotation tracks */}
      {tracks.map(track => {
        const items = track.items.filter(it => it.chromosome === chr && it.end >= win.start && it.start <= win.end);
        return (
          <div key={track.id} className="mt-3">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium"><span className={`h-2.5 w-2.5 rounded-full ${track.color}`} />{track.name}</div>
            <div className="relative h-8 overflow-hidden rounded-lg border bg-muted/20">
              {items.map(it => {
                const left = pct(Math.max(it.start, win.start)); const width = Math.max(pct(Math.min(it.end, win.end)) - left, 0.5);
                return (
                  <span key={it.id} title={`${it.label} · ${formatPosition(it.start)}–${formatPosition(it.end)}`} className={`absolute top-1 bottom-1 min-w-[3px] rounded-sm ${track.color}`} style={{ left: `${left}%`, width: `${width}%` }}>
                    {width > 6 && <span className="absolute left-1 top-0.5 max-w-full truncate text-[10px] font-medium text-foreground/90">{it.label}</span>}
                  </span>
                );
              })}
              {!items.length && <p className="absolute inset-0 flex items-center justify-center text-[11px] text-muted-foreground">No features in this region</p>}
            </div>
          </div>
        );
      })}

      <TrackManager tracks={tracks} onAddTrack={onAddTrack} onRemoveTrack={onRemoveTrack} />
    </div>
  );
}
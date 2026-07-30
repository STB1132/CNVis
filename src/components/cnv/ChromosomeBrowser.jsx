import { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Maximize2, ChevronLeft, ChevronRight, ChevronDown, Loader2 } from 'lucide-react';
import { GENOMES, formatPosition, parsePosition } from '@/lib/cnv';
import { OFFICIAL_TRACKS, fetchOfficial, officialNeedsZoom } from '@/lib/officialTracks';

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-4';

export default function ChromosomeBrowser({ genome, variants, selected, onSelect, tracks, hidden = new Set(OFFICIAL_TRACKS.map(t => t.id)) }) {
  const sizes = GENOMES[genome];
  const [chr, setChr] = useState(() => variants[0]?.chromosome || '1');
  const L = sizes[CHRS.indexOf(chr)];
  const [win, setWin] = useState({ start: 0, end: L });
  const [official, setOfficial] = useState({});
  const [posInput, setPosInput] = useState('');
  const [posErr, setPosErr] = useState('');
  const trackRef = useRef(null);
  const rulerRef = useRef(null);
  const drag = useRef(null);
  const sel = useRef(null);
  const [selRect, setSelRect] = useState(null);
  const [hint, setHint] = useState(false);
  const hintTimer = useRef(null);
  const showHint = () => { clearTimeout(hintTimer.current); setHint(true); hintTimer.current = setTimeout(() => setHint(false), 2600); };
  useEffect(() => () => clearTimeout(hintTimer.current), []);

  useEffect(() => { setWin({ start: 0, end: sizes[CHRS.indexOf(chr)] }); }, [genome]);
  useEffect(() => {
    if (!selected) return;
    if (CHRS.includes(selected.chromosome) && selected.chromosome !== chr) { setChr(selected.chromosome); setWin({ start: 0, end: sizes[CHRS.indexOf(selected.chromosome)] }); return; }
    if (selected.chromosome === chr && (selected.start < win.start || selected.end > win.end)) {
      const c = (selected.start + selected.end) / 2; const span = win.end - win.start;
      let s = c - span / 2; if (s < 0) s = 0; if (s + span > L) s = L - span;
      setWin({ start: Math.round(s), end: Math.round(Math.min(L, s + span)) });
    }
  }, [selected]);

  // live-load enabled official tracks for the current view
  const spanW = win.end - win.start;
  useEffect(() => {
    let cancelled = false;
    OFFICIAL_TRACKS.forEach(async t => {
      if (hidden.has(t.id)) return;
      if (officialNeedsZoom(spanW)) { setOfficial(d => ({ ...d, [t.id]: { features: [], loading: false, big: true } })); return; }
      setOfficial(d => ({ ...d, [t.id]: { features: [], loading: true, big: false } }));
      try { const feats = await fetchOfficial(t, chr, win.start, win.end, genome); if (!cancelled) setOfficial(d => ({ ...d, [t.id]: { features: feats, loading: false, big: false } })); }
      catch (e) { if (!cancelled) setOfficial(d => ({ ...d, [t.id]: { features: [], loading: false, error: e.message, big: false } })); }
    });
    return () => { cancelled = true; };
  }, [chr, win.start, win.end, hidden, genome]);

  const clampWin = w => ({ start: Math.max(0, Math.round(w.start)), end: Math.min(L, Math.round(w.end)) });
  const allTracks = [
    { id: '__variants__', name: 'CNV variants', color: 'bg-chart-2', type: 'variants', items: variants.filter(v => v.chromosome === chr) },
    ...tracks.map(t => ({ ...t, type: 'custom', items: t.items.filter(it => it.chromosome === chr) })),
    ...OFFICIAL_TRACKS,
  ];
  const visibleTracks = allTracks.filter(t => !hidden.has(t.id));

  const span = spanW || 1;
  const centerAtFraction = frac => { let c = win.start + frac * span; let s = c - span / 2; if (s < 0) s = 0; if (s + span > L) s = L - span; setWin(clampWin({ start: s, end: s + span })); };

  const onMiniDown = (e) => {
    const rect = trackRef.current.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    centerAtFraction(frac);
    drag.current = { x: e.clientX, start: win.start, rect };
    const onMove = ev => { const dPos = ((ev.clientX - drag.current.x) / drag.current.rect.width) * L; let ns = drag.current.start + dPos; let ne = ns + span; if (ns < 0) { ns = 0; ne = span; } if (ne > L) { ne = L; ns = L - span; } setWin(clampWin({ start: ns, end: ne })); };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); drag.current = null; };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  };

  const onRulerDown = (e) => {
    const rect = rulerRef.current.getBoundingClientRect();
    const x0 = e.clientX - rect.left;
    sel.current = { rect, x0 };
    setSelRect({ left: x0, width: 0 });
    const onMove = ev => { const x = ev.clientX - sel.current.rect.left; const a = Math.min(sel.current.x0, x), b = Math.max(sel.current.x0, x); setSelRect({ left: a, width: b - a }); };
    const onUp = ev => {
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
      const xEnd = ev.clientX - sel.current.rect.left;
      const a = Math.min(sel.current.x0, xEnd) / rect.width, b = Math.max(sel.current.x0, xEnd) / rect.width;
      if (b - a > 0.015) { setWin(clampWin({ start: win.start + a * span, end: win.start + b * span })); }
      else centerAtFraction(sel.current.x0 / rect.width);
      setSelRect(null); sel.current = null;
    };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  };

  const zoom = f => { const c = (win.start + win.end) / 2; let ns = span * f; if (ns < 200) ns = 200; let s = c - ns / 2; let e = s + ns; if (s < 0) s = 0; if (e > L) { e = L; s = L - ns; } setWin(clampWin({ start: s, end: e })); };
  const move = dir => { const d = dir * span / 2; setWin(clampWin({ start: win.start + d, end: win.end + d })); };
  const reset = () => setWin({ start: 0, end: L });
  const jump = (e) => { e.preventDefault(); try { const p = parsePosition(posInput); const len = sizes[CHRS.indexOf(p.chromosome)]; setChr(p.chromosome); setWin({ start: Math.max(0, p.start), end: Math.min(len, p.end) }); setPosErr(''); setPosInput(''); } catch (err) { setPosErr(err.message); } };

  const pct = pos => ((pos - win.start) / span) * 100;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => Math.round(win.start + f * span));

  const laneMarkers = (track) => {
    if (track.type === 'official') {
      const d = official[track.id];
      if (!d) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">enabling…</span>;
      if (d.loading) return <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground/70" />;
      if (d.big) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">Zoom in (≤5 Mb) to load</span>;
      if (d.error) return <span className="absolute right-2 top-1/2 -translate-y-1/2 max-w-[60%] truncate text-[9px] text-destructive/80">{d.error}</span>;
      const items = d.features.filter(it => it.end >= win.start && it.start <= win.end);
      if (items.length === 0) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">no features in view</span>;
      return <>{items.map(it => { const left = pct(Math.max(it.start, win.start)); const width = Math.max(pct(Math.min(it.end, win.end)) - left, 0.5); return <span key={it.id} title={`${it.label} · ${formatPosition(Math.round(it.start))}–${formatPosition(Math.round(it.end))}`} className={`absolute bottom-1 top-1 min-w-[3px] rounded-sm ${track.color}`} style={{ left: `${left}%`, width: `${width}%` }}>{width > 8 && <span className="absolute left-1 top-0 max-w-full truncate text-[9px] font-medium text-foreground">{it.label}</span>}</span>; })}</>;
    }
    if (track.type === 'variants') {
      const items = track.items.filter(v => v.end >= win.start && v.start <= win.end);
      if (!items.length) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">no variants in view</span>;
      return <>{items.map(v => { const left = pct(Math.max(v.start, win.start)); const width = Math.max(pct(Math.min(v.end, win.end)) - left, 0.5); return <button key={v.id} onClick={() => { onSelect(v); showHint(); }} title={v.label} className={`absolute bottom-1 top-5 min-w-[3px] rounded-sm ${typeColor(v.type)} hover:brightness-110 ${selected?.id === v.id ? 'ring-2 ring-foreground' : ''}`} style={{ left: `${left}%`, width: `${width}%` }} />; })}</>;
    }
    const items = track.items.filter(it => it.end >= win.start && it.start <= win.end);
    if (!items.length) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">no features in view</span>;
    return <>{items.map(it => { const left = pct(Math.max(it.start, win.start)); const width = Math.max(pct(Math.min(it.end, win.end)) - left, 0.5); return <span key={it.id} title={`${it.label} · ${formatPosition(Math.round(it.start))}–${formatPosition(Math.round(it.end))}`} className={`absolute bottom-1 top-1 min-w-[3px] rounded-sm ${track.color}`} style={{ left: `${left}%`, width: `${width}%` }}>{width > 8 && <span className="absolute left-1 top-0 max-w-full truncate text-[9px] font-medium text-foreground">{it.label}</span>}</span>; })}</>;
  };

  return (
    <div className="relative overflow-visible rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      {/* position + nav bar */}
      <div className="mb-3 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={jump} className="flex items-center gap-1.5">
            <label htmlFor="goto" className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Go to</label>
            <input id="goto" value={posInput} onChange={e => setPosInput(e.target.value)} placeholder="chr7:155799529-155812871" className="w-52 rounded-md border bg-background px-2.5 py-1.5 font-mono text-xs" />
            <button type="submit" className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90">Go</button>
          </form>
          <span className="text-[11px] text-muted-foreground">or view whole</span>
          <select aria-label="Chromosome" value={chr} onChange={e => { setChr(e.target.value); setWin({ start: 0, end: sizes[CHRS.indexOf(e.target.value)] }); }} className="rounded-md border bg-background px-2 py-1.5 font-mono text-xs" title="Show a whole chromosome">
            {CHRS.map(c => <option key={c} value={c}>chr{c}</option>)}
          </select>
          {posErr && <span className="text-[11px] text-destructive">{posErr}</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-[11px] text-foreground/80" title="Current view">chr{chr}:{formatPosition(win.start)}-{formatPosition(win.end)} <span className="text-muted-foreground">· {formatPosition(span)} bp</span></span>
          <div className="flex items-center gap-0.5 rounded-lg border p-0.5" role="group" aria-label="Pan and zoom">
            <button onClick={() => move(-1)} title="Pan left" className="rounded-md px-2.5 py-1 text-muted-foreground hover:bg-muted"><ChevronLeft size={15} /></button>
            <button onClick={() => zoom(0.5)} title="Zoom in" className="rounded-md px-2.5 py-1 text-muted-foreground hover:bg-muted"><Minus size={15} /></button>
            <button onClick={() => zoom(2)} title="Zoom out" className="rounded-md px-2.5 py-1 text-muted-foreground hover:bg-muted"><Plus size={15} /></button>
            <button onClick={() => move(1)} title="Pan right" className="rounded-md px-2.5 py-1 text-muted-foreground hover:bg-muted"><ChevronRight size={15} /></button>
            <span className="mx-0.5 h-4 w-px bg-border" />
            <button onClick={reset} title="Show whole chromosome" className="rounded-md px-2.5 py-1 text-muted-foreground hover:bg-muted"><Maximize2 size={14} /></button>
          </div>
        </div>
      </div>

      {/* minimap */}
      <div ref={trackRef} onPointerDown={onMiniDown} className="relative h-10 cursor-pointer touch-none rounded-lg bg-muted">
        {variants.filter(v => v.chromosome === chr).map(v => (
          <span key={v.id} title={v.label} className={`absolute top-1 h-2 min-w-[2px] rounded-sm ${typeColor(v.type)}`} style={{ left: `${(v.start / L) * 100}%`, width: `${Math.max((v.end - v.start) / L * 100, 0.3)}%` }} />
        ))}
        <span className="absolute inset-y-0 border-2 border-foreground/70 rounded-md bg-foreground/5" style={{ left: `${(win.start / L) * 100}%`, width: `${(win.end - win.start) / L * 100}%` }} />
      </div>

      {/* canvas */}
      <div className="mt-3 overflow-hidden rounded-lg border bg-muted/10">
        {/* ruler / drag-select */}
        <div ref={rulerRef} onPointerDown={onRulerDown} className="relative h-7 cursor-crosshair touch-none border-b bg-background">
          {ticks.map((t, i) => (
            <div key={i} className="absolute top-0 bottom-0 flex flex-col items-center" style={{ left: `${i * 25}%` }}>
              <div className="h-3 w-px bg-foreground/20" />
              <span className="mt-0.5 text-[9px] font-mono text-muted-foreground">{formatPosition(t)}</span>
            </div>
          ))}
          {selRect && <div className="absolute inset-y-0 bg-primary/25 ring-1 ring-primary" style={{ left: `${selRect.left}px`, width: `${selRect.width}px` }} />}
        </div>
        {/* lanes */}
        {visibleTracks.length === 0 && <p className="px-3 py-4 text-xs text-muted-foreground">No visible tracks.</p>}
        {visibleTracks.map(track => (
          <div key={track.id} className="relative h-10 overflow-hidden border-b bg-muted/20">
            <span className="pointer-events-none absolute left-1 top-0.5 z-10 max-w-[40%] truncate rounded bg-background/70 px-1 text-[9px] font-medium text-muted-foreground">{track.name}</span>
            {laneMarkers(track)}
          </div>
        ))}
      </div>
      <AnimatePresence>
        {hint && (
          <motion.div key="vhint" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }} className="pointer-events-none absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
            <span className="rounded-full bg-foreground px-3 py-1 text-[11px] font-medium text-background shadow-lg">Mira abajo — tienes los detalles de la variante</span>
            <ChevronDown size={20} className="mt-0.5 animate-bounce text-foreground" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
import { useRef, useState, useEffect, useMemo, memo, useCallback } from 'react';
import { Plus, Minus, Maximize2, ChevronLeft, ChevronRight, Loader2, ChevronDown, Search, X } from 'lucide-react';
import { GENOMES, formatPosition, parsePosition, parseCytoband } from '@/lib/cnv';
import { OFFICIAL_TRACKS, fetchOfficial, officialNeedsZoom } from '@/lib/officialTracks';
import { preloadGenes, findGeneByName } from '@/lib/localGenes';
import CytobandIdeogram from '@/components/cnv/CytobandIdeogram';
import StackedItems from '@/components/cnv/StackedItems';

const TYPE_LABEL = { deletion: 'Deletion', duplication: 'Duplication', cnv: 'CNV' };
const itemMeta = (item, track) => track.type === 'official'
  ? { title: item.label, subtitle: item.biotype || track.feature, source: track.source }
  : track.type === 'variants'
    ? { title: item.label || TYPE_LABEL[item.type] || 'Variant', subtitle: TYPE_LABEL[item.type] || item.type, source: item.source || 'Your input' }
    : { title: item.label, subtitle: 'Custom annotation', source: 'User-created' };

const CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');
const typeColor = t => t === 'deletion' ? 'bg-chart-1' : t === 'duplication' ? 'bg-chart-2' : 'bg-chart-4';

function ChromosomeBrowser({ genome, variants, selected, onSelect, tracks, hidden = new Set(OFFICIAL_TRACKS.map(t => t.id)), includeNonCoding, dataSource = 'local' }) {
  const sizes = GENOMES[genome];
  const [chr, setChr] = useState(() => variants[0]?.chromosome || '1');
  const L = sizes[CHRS.indexOf(chr)];
  const [win, setWin] = useState({ start: 0, end: L });
  const [official, setOfficial] = useState({});
  const [debouncedWin, setDebouncedWin] = useState(win);
  useEffect(() => { const id = setTimeout(() => setDebouncedWin(win), 350); return () => clearTimeout(id); }, [win]);
  const [posInput, setPosInput] = useState('');
  const [posErr, setPosErr] = useState('');
  const rulerRef = useRef(null);
  const sel = useRef(null);
  const [selRect, setSelRect] = useState(null);
  const [expanded, setExpanded] = useState(new Set());
  const toggleExpand = id => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const [hover, setHover] = useState(null);
  const onItemEnter = useCallback((e, item, track) => { const r = e.currentTarget.getBoundingClientRect(); setHover({ item, track, x: r.left + r.width / 2, y: r.top }); }, []);
  const onItemMove = useCallback((e) => { setHover(h => h ? { ...h, x: e.clientX, y: e.clientY } : h); }, []);
  const onItemLeave = useCallback(() => setHover(null), []);

  const trackItems = (track) => {
    if (track.type === 'official') { const d = official[track.id]; return (d?.features || []).filter(it => it.end >= win.start && it.start <= win.end); }
    if (track.type === 'variants') return track.items.filter(v => v.chromosome === chr && v.end >= win.start && v.start <= win.end);
    return track.items.filter(it => it.chromosome === chr && it.end >= win.start && it.start <= win.end);
  };

  useEffect(() => { setWin({ start: 0, end: sizes[CHRS.indexOf(chr)] }); }, [genome]);
  useEffect(() => { preloadGenes(chr, genome); }, [chr, genome]);
  useEffect(() => {
    if (!selected) return;
    if (CHRS.includes(selected.chromosome) && selected.chromosome !== chr) { setChr(selected.chromosome); setWin({ start: 0, end: sizes[CHRS.indexOf(selected.chromosome)] }); return; }
    if (selected.chromosome === chr && (selected.start < win.start || selected.end > win.end)) {
      const c = (selected.start + selected.end) / 2; const span = win.end - win.start;
      let s = c - span / 2; if (s < 0) s = 0; if (s + span > L) s = L - span;
      setWin({ start: Math.round(s), end: Math.round(Math.min(L, s + span)) });
    }
  }, [selected]);

  // live-load enabled official tracks for the current view (debounced)
  const spanW = win.end - win.start;
  useEffect(() => {
    const ctrl = new AbortController();
    const dSpan = debouncedWin.end - debouncedWin.start;
    OFFICIAL_TRACKS.forEach(async t => {
      if (hidden.has(t.id)) return;
      if (officialNeedsZoom(dSpan)) { setOfficial(d => ({ ...d, [t.id]: { features: [], loading: false, big: true } })); return; }
      setOfficial(d => ({ ...d, [t.id]: { features: [], loading: true, big: false } }));
      try { const feats = await fetchOfficial(t, chr, debouncedWin.start, debouncedWin.end, genome, { includeNonCoding, signal: ctrl.signal, dataSource }); setOfficial(d => ({ ...d, [t.id]: { features: feats, loading: false, big: false } })); }
      catch (e) { if (e.name === 'AbortError') return; setOfficial(d => ({ ...d, [t.id]: { features: [], loading: false, error: e.message, big: false } })); }
    });
    return () => { ctrl.abort(); };
  }, [chr, debouncedWin, hidden, genome, includeNonCoding, dataSource]);

  const clampWin = w => ({ start: Math.max(0, Math.round(w.start)), end: Math.min(L, Math.round(w.end)) });
  const allTracks = [
    { id: '__variants__', name: 'CNV variants', color: 'bg-chart-2', type: 'variants', items: variants.filter(v => v.chromosome === chr) },
    ...tracks.map(t => ({ ...t, type: 'custom', items: t.items.filter(it => it.chromosome === chr) })),
    ...OFFICIAL_TRACKS,
  ];
  const visibleTracks = allTracks.filter(t => !hidden.has(t.id));

  // --- track search (debounced, highlights matches, pans to first) ---
  const [query, setQuery] = useState('');
  const [dQuery, setDQuery] = useState('');
  useEffect(() => { const id = setTimeout(() => setDQuery(query.trim()), 150); setShowMatchList(true); return () => clearTimeout(id); }, [query]);
  const searchPool = useMemo(() => {
    const arr = [];
    allTracks.forEach(t => {
      if (t.type === 'official') { const d = official[t.id]; (d?.features || []).forEach(it => arr.push(it)); }
      else if (t.type === 'variants') t.items.forEach(v => arr.push(v));
      else t.items.forEach(it => arr.push(it));
    });
    return arr;
  }, [allTracks, official, chr]);
  const matchesQuery = useCallback((it, q) => {
    const fields = [it.label, it.source, it.type, it.biotype, it.chromosome, it.id];
    if (it.start != null) fields.push(`chr${it.chromosome}:${it.start}-${it.end}`);
    return fields.some(f => f != null && String(f).toLowerCase().includes(q));
  }, []);
  const [geneMatches, setGeneMatches] = useState([]);
  useEffect(() => {
    if (!dQuery || parseCytoband(dQuery, genome)) { setGeneMatches([]); return; }
    let cancelled = false;
    findGeneByName(dQuery, genome).then(genes => { if (!cancelled) setGeneMatches(genes); });
    return () => { cancelled = true; };
  }, [dQuery, genome]);
  const matches = useMemo(() => { if (!dQuery) return []; const q = dQuery.toLowerCase(); return searchPool.filter(it => matchesQuery(it, q)); }, [searchPool, dQuery, matchesQuery]);
  const navigateToItem = useCallback((m) => {
    if (!m.chromosome || !CHRS.includes(m.chromosome)) return;
    const targetL = sizes[CHRS.indexOf(m.chromosome)];
    if (m.chromosome !== chr) { setChr(m.chromosome); }
    const sp = Math.min(Math.max(m.end - m.start + 100000, 500000), targetL);
    let s = (m.start + m.end) / 2 - sp / 2;
    if (s < 0) s = 0; if (s + sp > targetL) s = targetL - sp;
    setWin({ start: Math.round(s), end: Math.round(Math.min(targetL, s + sp)) });
  }, [chr, genome]);
  useEffect(() => {
    if (!dQuery) return;
    const region = parseCytoband(dQuery, genome);
    if (region) {
      if (CHRS.includes(region.chromosome) && region.chromosome !== chr) { setChr(region.chromosome); setWin({ start: 0, end: sizes[CHRS.indexOf(region.chromosome)] }); }
      const targetChr = region.chromosome;
      const targetL = sizes[CHRS.indexOf(targetChr)];
      setWin({ start: Math.max(0, region.start), end: Math.min(targetL, region.end) });
      return;
    }
    if (geneMatches.length > 0) { navigateToItem(geneMatches[0]); return; }
    if (matches.length > 0) { navigateToItem(matches[0]); return; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dQuery, geneMatches]);
  const [showMatchList, setShowMatchList] = useState(false);
  const matchListRef = useRef(null);
  useEffect(() => {
    if (!showMatchList) return;
    const onClick = (e) => { if (matchListRef.current && !matchListRef.current.contains(e.target)) setShowMatchList(false); };
    document.addEventListener('pointerdown', onClick);
    return () => document.removeEventListener('pointerdown', onClick);
  }, [showMatchList]);
  const allMatches = useMemo(() => [...geneMatches, ...matches], [geneMatches, matches]);
  const matchClass = useCallback((item) => {
    if (!dQuery) return '';
    const q = dQuery.toLowerCase();
    return matchesQuery(item, q) ? 'ring-2 ring-amber-400 z-10' : 'opacity-30';
  }, [dQuery, matchesQuery]);

  const span = spanW || 1;
  const centerAtFraction = frac => { let c = win.start + frac * span; let s = c - span / 2; if (s < 0) s = 0; if (s + span > L) s = L - span; setWin(clampWin({ start: s, end: s + span })); };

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
  const onPan = (newStart) => { const sp = win.end - win.start; setWin(clampWin({ start: newStart, end: newStart + sp })); };
  const jump = (e) => { e.preventDefault(); try { const p = parsePosition(posInput); const len = sizes[CHRS.indexOf(p.chromosome)]; setChr(p.chromosome); setWin({ start: Math.max(0, p.start), end: Math.min(len, p.end) }); setPosErr(''); setPosInput(''); } catch (err) { setPosErr(err.message); } };

  const pct = pos => ((pos - win.start) / span) * 100;

  const laneMarkers = (track) => {
    if (track.type === 'official') {
      const d = official[track.id];
      if (!d) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">enabling…</span>;
      if (d.loading) return <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground/70" />;
      if (d.big) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">Zoom in (≤5 Mb) to load</span>;
      if (d.error) return <span className="absolute right-2 top-1/2 -translate-y-1/2 max-w-[60%] truncate text-[9px] text-destructive/80">{d.error}</span>;
      const items = d.features.filter(it => it.end >= win.start && it.start <= win.end);
      if (items.length === 0) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">no features in view</span>;
      return <>{items.map(it => { const left = pct(Math.max(it.start, win.start)); const width = Math.max(pct(Math.min(it.end, win.end)) - left, 0.5); return <span key={it.id} onMouseEnter={e => onItemEnter(e, it, track)} onMouseMove={onItemMove} onMouseLeave={onItemLeave} className={`absolute bottom-1 top-1 min-w-[3px] rounded-sm ${track.color} ${matchClass(it)}`} style={{ left: `${left}%`, width: `${width}%` }}>{width > 8 && <span className="pointer-events-none absolute left-1 top-0 max-w-full truncate text-[9px] font-medium text-foreground">{it.label}</span>}</span>; })}</>;
    }
    if (track.type === 'variants') {
      const items = track.items.filter(v => v.end >= win.start && v.start <= win.end);
      if (!items.length) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">no variants in view</span>;
      return <>{items.map(v => { const left = pct(Math.max(v.start, win.start)); const width = Math.max(pct(Math.min(v.end, win.end)) - left, 0.5); return <button key={v.id} onClick={() => onSelect(v)} onMouseEnter={e => onItemEnter(e, v, track)} onMouseMove={onItemMove} onMouseLeave={onItemLeave} className={`absolute bottom-1 top-5 min-w-[3px] rounded-sm ${typeColor(v.type)} hover:brightness-110 ${selected?.id === v.id ? 'ring-2 ring-foreground' : ''} ${matchClass(v)}`} style={{ left: `${left}%`, width: `${width}%` }} />; })}</>;
    }
    const items = track.items.filter(it => it.end >= win.start && it.start <= win.end);
    if (!items.length) return <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground/60">no features in view</span>;
    return <>{items.map(it => { const left = pct(Math.max(it.start, win.start)); const width = Math.max(pct(Math.min(it.end, win.end)) - left, 0.5); return <span key={it.id} onMouseEnter={e => onItemEnter(e, it, track)} onMouseMove={onItemMove} onMouseLeave={onItemLeave} className={`absolute bottom-1 top-1 min-w-[3px] rounded-sm ${track.color} ${matchClass(it)}`} style={{ left: `${left}%`, width: `${width}%` }}>{width > 8 && <span className="pointer-events-none absolute left-1 top-0 max-w-full truncate text-[9px] font-medium text-foreground">{it.label}</span>}</span>; })}</>;
  };

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-[11px] text-foreground/80" title="Current view">chr{chr}:{formatPosition(win.start)}-{formatPosition(win.end)} <span className="font-bold text-foreground">· {formatPosition(span)} bp</span></span>
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tracks…" className="w-44 rounded-md border bg-background py-1 pl-7 pr-6 text-xs outline-none focus:ring-1 focus:ring-primary" aria-label="Search tracks" />
              {query && <button onClick={() => setQuery('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear search"><X size={12} /></button>}
            </div>
            {dQuery && allMatches.length > 0 && (
              <div className="relative" ref={matchListRef}>
                <button onClick={() => setShowMatchList(s => !s)} className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 transition hover:bg-amber-200">
                  {allMatches.length} match{allMatches.length === 1 ? '' : 'es'}
                  <ChevronDown size={10} className={`transition ${showMatchList ? '' : '-rotate-90'}`} />
                </button>
                {showMatchList && (
                  <div className="absolute top-full left-0 z-50 mt-1 max-h-64 w-80 overflow-y-auto rounded-lg border bg-popover p-1 shadow-xl">
                    {allMatches.map((m, i) => (
                      <button key={`${m.id || i}`} onClick={() => { navigateToItem(m); setShowMatchList(false); }} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent">
                        <span className="min-w-0 flex-1">
                          <span className="font-medium">{m.label || itemMeta(m, { type: 'official' }).title}</span>
                          {m.biotype && <span className="ml-1 text-[9px] text-muted-foreground">{m.biotype}</span>}
                          {m.type && <span className="ml-1 text-[9px] text-muted-foreground">{TYPE_LABEL[m.type] || m.type}</span>}
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-muted-foreground">chr{m.chromosome}:{formatPosition(m.start)}-{formatPosition(m.end)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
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

      {/* canvas */}
      <div className="mt-3 space-y-2 overflow-hidden rounded-lg border bg-muted/10 p-2.5">
        <div className="relative">
          <CytobandIdeogram genome={genome} chr={chr} chrLength={L} win={win} variants={variants.filter(v => v.chromosome === chr)} onPan={onPan} />
        {/* ruler / drag-select */}
        <div ref={rulerRef} onPointerDown={onRulerDown} className="relative h-7 cursor-crosshair touch-none overflow-hidden rounded-md border border-primary/30 bg-background">
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary/60" />
          {[...Array(21)].map((_, i) => {
            const frac = i * 5;
            const major = frac % 25 === 0;
            return (
              <div key={i} className="absolute top-0 bottom-0 flex flex-col items-center" style={{ left: `${frac}%` }}>
                <div className={major ? 'h-3.5 w-px bg-primary/70' : 'h-1.5 w-px bg-primary/30'} />
                {major && <span className="mt-0.5 text-[9px] font-mono text-primary">{formatPosition(Math.round(win.start + (frac / 100) * span))}</span>}
              </div>
            );
          })}
          {selRect && <div className="absolute inset-y-0 bg-primary/25 ring-1 ring-primary" style={{ left: `${selRect.left}px`, width: `${selRect.width}px` }} />}
        </div>
        </div>
        {/* lanes */}
        {visibleTracks.length === 0 && <p className="px-3 py-4 text-xs text-muted-foreground">No visible tracks.</p>}
        {visibleTracks.map(track => {
          const items = trackItems(track);
          const isOpen = expanded.has(track.id);
          return (
            <div key={track.id} className="border-b border-foreground/15 bg-muted/20">
              <div className="relative h-10 overflow-hidden">
                {laneMarkers(track)}
                <button onClick={() => toggleExpand(track.id)} className="absolute right-1 top-0.5 z-20 flex max-w-[55%] items-center gap-1 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold text-foreground shadow-sm hover:bg-background" aria-expanded={isOpen}>
                  {items.length > 0 && <span className="shrink-0 text-muted-foreground/70">({items.length})</span>}
                  <span className="truncate">{track.name}</span>
                  <ChevronDown size={12} className={`shrink-0 transition-transform ${isOpen ? '' : '-rotate-90'}`} />
                </button>
              </div>
              {isOpen && (
                <div className="border-t bg-background/40 px-2 py-2">
                  <StackedItems items={items} win={win} track={track} query={dQuery} colorFn={track.type === 'variants' ? v => typeColor(v.type) : () => track.color} onSelect={track.type === 'variants' ? onSelect : undefined} selected={selected} onItemEnter={onItemEnter} onItemMove={onItemMove} onItemLeave={onItemLeave} labelFn={it => it.label || TYPE_LABEL[it.type] || it.id} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {hover && (
        <div className="pointer-events-none fixed z-50 max-w-[260px] -translate-x-1/2 -translate-y-full space-y-1 rounded-lg bg-foreground px-2.5 py-1.5 text-left text-background shadow-xl" style={{ left: hover.x, top: hover.y - 6 }}>
          <p className="text-[11px] font-semibold leading-tight">{itemMeta(hover.item, hover.track).title}</p>
          <p className="text-[10px] text-background/80">{itemMeta(hover.item, hover.track).subtitle}</p>
          <p className="font-mono text-[9px] text-background/70">{formatPosition(Math.round(hover.item.start))}–{formatPosition(Math.round(hover.item.end))} · {formatPosition(Math.round(hover.item.end - hover.item.start))} bp</p>
          <p className="text-[9px] text-background/60">Source: {itemMeta(hover.item, hover.track).source}</p>
        </div>
      )}
    </div>
  );
}

export default memo(ChromosomeBrowser);
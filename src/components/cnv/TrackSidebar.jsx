import { useState } from 'react';
import { Eye, EyeOff, Plus, Trash2, ChevronDown, Layers, Database, Wifi } from 'lucide-react';
import { parseTrackInput } from '@/lib/cnv';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';

function trackMeta(track, dataSource) {
  if (track.type === 'official') {
    const isLocal = track.feature === 'gene' || dataSource === 'local';
    return { description: track.description, source: isLocal ? track.localVersion : track.source, isLocal };
  }
  if (track.type === 'variants') return { description: 'Copy number variants you have added — from file uploads or manual entry.', source: 'Your input', isLocal: false };
  return { description: `Custom annotation track: ${track.name}.`, source: 'User-created', isLocal: false };
}

function Row({ track, hidden, onToggle, onRemove, dataSource }) {
  const meta = trackMeta(track, dataSource);
  const count = track.type === 'official'
    ? (meta.isLocal ? 'local' : 'live')
    : track.items ? `${track.items.length} feat${track.items.length === 1 ? '' : 's'}` : '';
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex cursor-help items-center justify-between rounded-md px-2 py-1.5 hover:bg-background">
            <div className="flex min-w-0 items-center gap-2">
              <button onClick={() => onToggle(track.id)} aria-label={hidden ? 'Show track' : 'Hide track'} className="text-muted-foreground hover:text-foreground">
                {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${track.color}`} />
              <span className="truncate text-xs font-medium">{track.name}</span>
            </div>
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              {count}
              {onRemove && <button onClick={() => onRemove(track.id)} aria-label={`Remove ${track.name}`} className="rounded p-1 hover:bg-muted"><Trash2 size={12} /></button>}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-[220px] space-y-1 text-left">
          <p className="font-semibold">{track.name}</p>
          <p className="text-primary-foreground/90">{meta.description}</p>
          <p className="text-[10px] text-primary-foreground/70">Source: {meta.source}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function Group({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-2">
      <button onClick={() => setOpen(o => !o)} className="flex w-full items-center gap-1 rounded-md px-1 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground">
        <ChevronDown size={13} className={`transition ${open ? '' : '-rotate-90'}`} />{title}
      </button>
      {open && <div className="ml-2 border-l pl-1">{children}</div>}
    </div>
  );
}

export default function TrackSidebar({ tracks, hidden, onToggle, onCreate, onRemove, includeNonCoding, onToggleNonCoding, maxVisible = 6, dataSource, onToggleDataSource }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const variation = tracks.filter(t => t.type === 'variants');
  const official = tracks.filter(t => t.type === 'official');
  const custom = tracks.filter(t => t.type === 'custom');
  const visibleCount = tracks.length - hidden.size;
  const atLimit = visibleCount >= maxVisible;

  const create = (e) => {
    e.preventDefault();
    try { onCreate((name || 'Custom track').trim(), parseTrackInput(text)); setName(''); setText(''); setError(''); setShowForm(false); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="rounded-xl border border-l-2 border-l-chart-4 bg-muted/30 p-2.5 text-sm">
      <div className="mb-2.5 flex items-center gap-2 border-b border-dashed pb-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-chart-4/15 text-chart-4"><Layers size={14} /></span>
        <span className="text-sm font-semibold">Tracks</span>
      </div>

      {/* Data source toggle */}
      <div className="mb-2.5 rounded-md border bg-background/60 p-2">
        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {dataSource === 'local' ? <Database size={11} /> : <Wifi size={11} />}
          Data source
        </div>
        <div role="radiogroup" aria-label="Data source" className="flex rounded-md border p-0.5 text-[11px]">
          <button role="radio" aria-checked={dataSource === 'local'} onClick={() => onToggleDataSource('local')} className={`flex-1 rounded px-2 py-1 font-medium transition ${dataSource === 'local' ? 'bg-chart-4 text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}>
            Local (cached)
          </button>
          <button role="radio" aria-checked={dataSource === 'live'} onClick={() => onToggleDataSource('live')} className={`flex-1 rounded px-2 py-1 font-medium transition ${dataSource === 'live' ? 'bg-chart-2 text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}>
            Live (API)
          </button>
        </div>
        <p className="mt-1 text-[9px] leading-3 text-muted-foreground">
          {dataSource === 'local'
            ? 'Cached locally after first fetch — instant navigation on repeat visits.'
            : 'Always fetches fresh data from Ensembl — slower but always current.'}
        </p>
      </div>

      <Group title="Official tracks">
        {official.map(t => (
          <div key={t.id}>
            <Row track={t} hidden={hidden.has(t.id)} onToggle={onToggle} dataSource={dataSource} />
            {t.id === 'off_gene' && !hidden.has(t.id) && (
              <button onClick={onToggleNonCoding} className="ml-7 mb-1 mt-0.5 flex items-center gap-1 rounded-md border border-dashed border-chart-4/40 px-2 py-0.5 text-[10px] text-muted-foreground hover:bg-background">
                {includeNonCoding ? <span className="h-1.5 w-1.5 rounded-full bg-chart-4" /> : <Plus size={10} />}
                {includeNonCoding ? 'Including non-coding genes' : 'Include non-coding genes'}
              </button>
            )}
          </div>
        ))}
      </Group>
      <Group title="Variation">
        {variation.map(t => <Row key={t.id} track={t} hidden={hidden.has(t.id)} onToggle={onToggle} dataSource={dataSource} />)}
      </Group>
      <Group title="My tracks">
        {custom.length === 0 && <p className="px-2 py-1 text-[11px] text-muted-foreground">No tracks yet</p>}
        {custom.map(t => <Row key={t.id} track={t} hidden={hidden.has(t.id)} onToggle={onToggle} onRemove={onRemove} dataSource={dataSource} />)}
        {showForm ? (
          <form onSubmit={create} className="mt-2 space-y-2 rounded-md border bg-background p-2">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Track name (e.g. RefSeq genes)" className="w-full rounded-md border bg-background px-2 py-1 text-xs" />
            <textarea value={text} onChange={e => setText(e.target.value)} rows={3} spellCheck={false} placeholder={'chr7:55000000-55800000,EGFR\nchr17:75600000-75900000,TP53'} className="w-full resize-none rounded-md border bg-background px-2 py-1 font-mono text-[11px] leading-5" />
            {error && <p className="text-[11px] text-destructive">{error}</p>}
            <div className="flex gap-2">
              <button type="submit" className="flex flex-1 items-center justify-center gap-1 rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground"><Plus size={12} />Add</button>
              <button type="button" onClick={() => { setShowForm(false); setError(''); }} className="rounded-md border px-2 py-1 text-xs">Cancel</button>
            </div>
          </form>
        ) : (
          <button onClick={() => setShowForm(true)} className="mt-1 flex w-full items-center gap-1 rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground hover:bg-background"><Plus size={12} />Add track</button>
        )}
      </Group>
      <p className="mt-2 px-1 text-[10px] leading-3 text-muted-foreground">Gene data is stored locally (Ensembl BioMart r112). Other official tracks are cached locally after first fetch. Zoom in (≤5 Mb) to populate them.</p>
      {atLimit && <p className="mt-1 rounded-md bg-amber-100 px-2 py-1 text-[10px] font-medium leading-3 text-amber-800">Too many tracks — the track limit is to avoid unnecessary noise on the variant analysis.</p>}
    </div>
  );
}
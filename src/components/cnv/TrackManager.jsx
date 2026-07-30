import { useState } from 'react';
import { Plus, Trash2, ChevronDown } from 'lucide-react';
import { parseTrackInput } from '@/lib/cnv';

export default function TrackManager({ tracks, onAddTrack, onRemoveTrack }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const add = (e) => {
    e.preventDefault();
    try { const items = parseTrackInput(text); onAddTrack((name || 'Custom track').trim(), items); setName(''); setText(''); setError(''); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="mt-5 border-t pt-4">
      <button onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between text-sm font-semibold">
        Annotation tracks <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground">{tracks.length} track{tracks.length === 1 ? '' : 's'}<ChevronDown size={15} className={`transition ${open ? 'rotate-180' : ''}`} /></span>
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          {[...tracks].reverse().map(t => (
            <div key={t.id} className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
              <div className="flex items-center gap-2 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${t.color}`} />
                <span className="font-medium">{t.name}</span>
                <span className="text-xs text-muted-foreground">{t.items.length} feature{t.items.length === 1 ? '' : 's'}</span>
              </div>
              <button onClick={() => onRemoveTrack(t.id)} aria-label={`Remove ${t.name}`} className="rounded-md p-1.5 text-muted-foreground hover:bg-background"><Trash2 size={14} /></button>
            </div>
          ))}

          <form onSubmit={add} className="space-y-2 rounded-lg border bg-background p-3">
            <p className="text-xs text-muted-foreground">Add a track of reference genes or custom annotations, one per line: <span className="font-mono">chr:start-end,label</span></p>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Track name (e.g. Reference genes)" className="w-full rounded-md border bg-background px-2.5 py-1.5 text-sm" />
            <textarea value={text} onChange={e => setText(e.target.value)} rows={3} spellCheck={false} placeholder={'chr7:55000000-55800000,EGFR\nchr17:75600000-75900000,TP53'} className="w-full resize-none rounded-md border bg-background px-2.5 py-2 font-mono text-xs leading-5" />
            {error && <p className="text-xs text-destructive">{error}</p>}
            <button className="flex w-full items-center justify-center gap-2 rounded-md border bg-muted px-3 py-1.5 text-sm font-medium hover:bg-accent"><Plus size={14} />Add track</button>
          </form>
        </div>
      )}
    </div>
  );
}
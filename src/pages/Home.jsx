import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Trash2, Loader2, Download } from 'lucide-react';
import AppHeader from '@/components/cnv/AppHeader';
import Hero from '@/components/cnv/Hero';
import InputPanel from '@/components/cnv/InputPanel';
import GenomeOverview from '@/components/cnv/GenomeOverview';
import ChromosomeBrowser from '@/components/cnv/ChromosomeBrowser';
import MetadataPlot from '@/components/cnv/MetadataPlot';
import VariantDetails from '@/components/cnv/VariantDetails';
import TrackSidebar from '@/components/cnv/TrackSidebar';
import { OFFICIAL_TRACKS } from '@/lib/officialTracks';
import { exportVariantsToCsv } from '@/lib/cnv';
import { loadLocalWorkspace, saveLocalWorkspace } from '@/lib/localWorkspace';
import { toast } from '@/components/ui/use-toast';

const panel = { hidden: { opacity: 0, y: 12 }, show: i => ({ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1], delay: 0.05 + i * 0.03 } }) };
const TRACK_COLORS = ['bg-chart-2', 'bg-chart-4', 'bg-chart-5', 'bg-chart-3', 'bg-chart-1'];
const MAX_VISIBLE = 5;

export default function Home() {
  const [genome, setGenome] = useState('GRCh38');
  const [variants, setVariants] = useState([]);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('genome');
  const [tracks, setTracks] = useState([]);
  const [inputOpen, setInputOpen] = useState(true);
  const [hiddenTracks, setHiddenTracks] = useState(() => new Set(OFFICIAL_TRACKS.map(t => t.id)));
  const [includeNonCoding, setIncludeNonCoding] = useState(false);
  const [dataSource, setDataSource] = useState('local');
  const toggleTrack = id => setHiddenTracks(s => { const n = new Set(s); if (n.has(id)) { n.delete(id); } else { if (tracks.length - n.size >= MAX_VISIBLE) return s; n.add(id); } return n; });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const workspace = loadLocalWorkspace();
      setVariants(workspace.variants);
      setTracks(workspace.tracks);
    } catch (error) {
      toast({
        title: 'Could not load saved browser data',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const saveWorkspace = (nextVariants, nextTracks) => {
    try {
      saveLocalWorkspace({ variants: nextVariants, tracks: nextTracks });
      setVariants(nextVariants);
      setTracks(nextTracks);
      return true;
    } catch (error) {
      toast({
        title: 'Could not save to this browser',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };

  const viewVariants = useMemo(() => variants.filter(v => (v.genome || 'GRCh38') === genome), [variants, genome]);
  const trackList = useMemo(() => [
    { id: '__variants__', name: 'CNV variants', color: 'bg-chart-2', type: 'variants', items: viewVariants },
    ...tracks.map(t => ({ ...t, type: 'custom', items: t.items })),
    ...OFFICIAL_TRACKS,
  ], [viewVariants, tracks]);
  const onSelect = useCallback(setSelected, []);

  const addVariants = rows => {
    const added = rows.map(row => ({
      ...row,
      id: crypto.randomUUID(),
      genome,
      annotations: row.annotations || {},
    }));
    const nextVariants = [...variants, ...added];
    if (saveWorkspace(nextVariants, tracks)) {
      setSelected(added[0] || null);
    }
  };
  const clear = () => {
    if (saveWorkspace([], tracks)) {
      setSelected(null);
    }
  };
  const addTrack = (name, items) => {
    const track = {
      id: crypto.randomUUID(),
      name,
      color: TRACK_COLORS[tracks.length % TRACK_COLORS.length],
      items,
    };
    saveWorkspace(variants, [...tracks, track]);
  };
  const removeTrack = id => {
    saveWorkspace(variants, tracks.filter(track => track.id !== id));
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><div className="flex flex-col items-center gap-3 text-muted-foreground"><Loader2 className="h-7 w-7 animate-spin text-primary" /><p className="text-sm">Loading saved data…</p></div></div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}><AppHeader /></motion.div>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <Hero />
        <div className={`grid items-start gap-5 ${inputOpen ? 'lg:grid-cols-[300px_1fr]' : 'lg:grid-cols-[2.5rem_1fr]'}`}>
          <motion.div custom={0} variants={panel} initial="hidden" animate="show" className="space-y-5">
            <InputPanel genome={genome} setGenome={setGenome} onAdd={addVariants} open={inputOpen} onToggle={() => setInputOpen(o => !o)} />
            {inputOpen && view === 'chromosome' && <TrackSidebar tracks={trackList} hidden={hiddenTracks} onToggle={toggleTrack} onCreate={addTrack} onRemove={removeTrack} includeNonCoding={includeNonCoding} onToggleNonCoding={() => setIncludeNonCoding(v => !v)} maxVisible={MAX_VISIBLE} dataSource={dataSource} onToggleDataSource={setDataSource} />}
          </motion.div>
          <div className="space-y-5">
            <motion.div custom={1} variants={panel} initial="hidden" animate="show" className="flex min-h-9 flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="View" className="inline-flex rounded-lg bg-muted p-1 text-sm">
                <button role="tab" aria-selected={view === 'genome'} onClick={() => setView('genome')} className={`rounded-md px-3 py-1.5 font-medium transition ${view === 'genome' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>Whole genome</button>
                <button role="tab" aria-selected={view === 'chromosome'} onClick={() => setView('chromosome')} className={`rounded-md px-3 py-1.5 font-medium transition ${view === 'chromosome' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>Chromosome browser</button>
                <button role="tab" aria-selected={view === 'metadata'} onClick={() => setView('metadata')} className={`rounded-md px-3 py-1.5 font-medium transition ${view === 'metadata' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>Metadata plots</button>
              </div>
              {variants.length > 0 && (
                <div className="flex items-center gap-2">
                  <button onClick={() => exportVariantsToCsv(viewVariants)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"><Download size={14} />Export Excel</button>
                  <button onClick={clear} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"><Trash2 size={14} />Clear all</button>
                </div>
              )}
            </motion.div>
            <motion.div custom={2} variants={panel} initial="hidden" animate="show">
              {view === 'genome'
                ? <GenomeOverview genome={genome} variants={viewVariants} selected={selected} onSelect={onSelect} />
                : view === 'chromosome'
                  ? <ChromosomeBrowser genome={genome} variants={viewVariants} selected={selected} onSelect={onSelect} tracks={tracks} hidden={hiddenTracks} includeNonCoding={includeNonCoding} dataSource={dataSource} />
                  : <MetadataPlot variants={viewVariants} genome={genome} selected={selected} onSelect={onSelect} />}
            </motion.div>
            <motion.div custom={3} variants={panel} initial="hidden" animate="show"><VariantDetails variant={selected} onClose={() => setSelected(null)} /></motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
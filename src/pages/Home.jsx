import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import AppHeader from '@/components/cnv/AppHeader';
import InputPanel from '@/components/cnv/InputPanel';
import GenomeOverview from '@/components/cnv/GenomeOverview';
import VariantDetails from '@/components/cnv/VariantDetails';

export default function Home() {
  const [genome, setGenome] = useState('GRCh38');
  const [variants, setVariants] = useState([]);
  const [selected, setSelected] = useState(null);
  const addVariants = rows => { setVariants(current => [...current, ...rows]); setSelected(rows[0]); };
  const clear = () => { setVariants([]); setSelected(null); };
  return <div className="min-h-screen bg-background text-foreground"><AppHeader/><main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8"><div className="mb-6"><p className="text-sm font-medium text-primary">Explore copy number changes</p><h2 className="mt-1 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">From coordinates to clarity.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Upload your data or enter one region by hand. Deletions, duplications, and annotations appear together across the genome.</p></div><div className="grid items-start gap-5 lg:grid-cols-[300px_1fr]"><InputPanel genome={genome} setGenome={setGenome} onAdd={addVariants}/><div className="space-y-5"><div className="flex min-h-9 justify-end">{variants.length>0&&<button onClick={clear} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"><Trash2 size={14}/>Clear all</button>}</div><GenomeOverview genome={genome} variants={variants} selected={selected} onSelect={setSelected}/><VariantDetails variant={selected} onClose={()=>setSelected(null)}/></div></div></main></div>;
}
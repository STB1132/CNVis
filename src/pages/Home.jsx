import { useState } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import AppHeader from '@/components/cnv/AppHeader';
import Hero from '@/components/cnv/Hero';
import InputPanel from '@/components/cnv/InputPanel';
import GenomeOverview from '@/components/cnv/GenomeOverview';
import ChromosomeBrowser from '@/components/cnv/ChromosomeBrowser';
import VariantDetails from '@/components/cnv/VariantDetails';

const panel = { hidden: { opacity: 0, y: 28 }, show: i => ({ opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.5 + i * 0.12 } }) };

export default function Home() {
  const [genome, setGenome] = useState('GRCh38');
  const [variants, setVariants] = useState([]);
  const [selected, setSelected] = useState(null);
  const addVariants = rows => { setVariants(current => [...current, ...rows]); setSelected(rows[0]); };
  const clear = () => { setVariants([]); setSelected(null); };
  return <div className="min-h-screen bg-background text-foreground"><motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.4}}><AppHeader/></motion.div><main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10"><Hero/><div className="grid items-start gap-5 lg:grid-cols-[300px_1fr]"><motion.div custom={0} variants={panel} initial="hidden" animate="show"><InputPanel genome={genome} setGenome={setGenome} onAdd={addVariants}/></motion.div><div className="space-y-5"><motion.div custom={1} variants={panel} initial="hidden" animate="show" className="flex min-h-9 justify-end">{variants.length>0&&<button onClick={clear} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"><Trash2 size={14}/>Clear all</button>}</motion.div><motion.div custom={2} variants={panel} initial="hidden" animate="show"><GenomeOverview genome={genome} variants={variants} selected={selected} onSelect={setSelected}/></motion.div><motion.div custom={3} variants={panel} initial="hidden" animate="show"><ChromosomeBrowser genome={genome} variants={variants} selected={selected} onSelect={setSelected}/></motion.div><motion.div custom={4} variants={panel} initial="hidden" animate="show"><VariantDetails variant={selected} onClose={()=>setSelected(null)}/></motion.div></div></div></main></div>;
  }
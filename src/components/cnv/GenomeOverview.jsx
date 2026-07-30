import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { GENOMES } from '@/lib/cnv';

const chromosomes = [...Array(22)].map((_,i)=>String(i+1)).concat('X','Y');
export default function GenomeOverview({ genome, variants, selected, onSelect }) {
  const sizes = GENOMES[genome]; const max = sizes[0];
  const [hint, setHint] = useState(false);
  const hintTimer = useRef(null);
  const showHint = () => { clearTimeout(hintTimer.current); setHint(true); hintTimer.current = setTimeout(() => setHint(false), 2600); };
  useEffect(() => () => clearTimeout(hintTimer.current), []);
  return <div className="relative overflow-visible rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-xl font-semibold">Whole genome overview</h2><p className="mt-1 text-sm text-muted-foreground">{variants.length} variant{variants.length===1?'':'s'} · {genome}</p></div><div className="flex gap-4 text-xs"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-1"/>Deletion</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-2"/>Duplication</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-chart-3"/>Other</span></div></div>
    <div className="space-y-2.5">{chromosomes.map((chr,index)=>{const chrVariants=variants.filter(v=>v.chromosome===chr); return <div key={chr} className="grid grid-cols-[28px_1fr] items-center gap-2"><span className="text-right font-mono text-[11px] text-muted-foreground">{chr}</span><div className="relative h-5"><div className="absolute inset-y-1 left-0 rounded-full bg-muted" style={{width:`${sizes[index]/max*100}%`}} />{chrVariants.map(v=>{const ml=Math.min(v.start/sizes[index]*100,99);const mw=Math.max((v.end-v.start)/sizes[index]*100,.45);return <div key={v.id} className="contents"><button aria-label={`${v.type} ${v.label} on chromosome ${chr}`} onClick={()=>{ onSelect(v); showHint(); }} title={v.label} className={`absolute top-0 h-5 min-w-[4px] rounded-sm transition hover:scale-y-125 focus:outline-none focus:ring-2 focus:ring-ring ${v.type==='deletion'?'bg-chart-1':v.type==='duplication'?'bg-chart-2':'bg-chart-3'} ${selected?.id===v.id?'z-10 ring-2 ring-foreground ring-offset-2':''}`} style={{left:`${ml}%`,width:`${mw}%`}} /><AnimatePresence>{hint&&selected?.id===v.id&&<motion.span key="mhint" initial={{opacity:0,scale:.85}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:.85}} transition={{duration:.22}} style={{left:`${ml+mw/2}%`}} className="pointer-events-none absolute top-6 z-30 flex -translate-x-1/2 flex-col items-center justify-center"><span className="whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[10px] font-medium text-background shadow-lg">Mira abajo — specs de la variante</span><ChevronDown size={15} className="mt-0.5 animate-bounce text-foreground" /></motion.span>}</AnimatePresence></div>;})}</div></div>})}</div>
  </div>;
}
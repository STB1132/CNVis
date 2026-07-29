import { motion } from 'framer-motion';
import { Dna } from 'lucide-react';

export default function AppHeader() {
  return <motion.header initial={{opacity:0, y:-20}} animate={{opacity:1, y:0}} transition={{duration:0.6, ease:[0.22,1,0.36,1]}} className="sticky top-0 z-20 border-b bg-card/80 backdrop-blur"><div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6"><motion.div initial={{rotate:-90, scale:0.6}} animate={{rotate:0, scale:1}} transition={{duration:0.7, ease:[0.22,1,0.36,1], delay:0.15}} className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-chart-2 to-primary text-primary-foreground shadow-sm"><Dna size={21} /></motion.div><div><h1 className="font-heading text-lg font-semibold tracking-tight">CNV Explorer</h1><p className="text-xs text-muted-foreground">Copy number variation, made visual</p></div></div></motion.header>;
}
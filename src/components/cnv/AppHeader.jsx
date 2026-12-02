import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dna, Info } from 'lucide-react';

export default function AppHeader() {
  return (
    <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="sticky top-0 z-20 border-b bg-card/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3.5 sm:px-6">
        <motion.div initial={{ rotate: -90, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }} className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-chart-2 to-primary text-primary-foreground shadow-sm"><Dna size={21} /></motion.div>
        <div className="min-w-0">
          <h1 className="font-heading text-lg font-semibold tracking-tight">CNV Explorer</h1>
          <p className="truncate text-xs text-muted-foreground">Copy number variation, made visual</p>
        </div>
        <nav className="ml-auto flex items-center gap-2">
          <Link to="/about" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"><Info size={15} />About</Link>
        </nav>
      </div>
    </motion.header>
  );
}
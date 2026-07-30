import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import CoordinatesWord from '@/components/cnv/CoordinatesWord';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } } };

export default function Hero() {
  return (
    <motion.div className="relative mb-8 overflow-hidden" variants={container} initial="hidden" animate="show">
      <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-chart-2/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 top-8 h-52 w-52 rounded-full bg-chart-1/15 blur-3xl" />
      <motion.span variants={item} className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs font-medium text-primary backdrop-blur"><Sparkles size={13}/> Explore copy number changes</motion.span>
      <motion.h1 variants={item} className="mt-4 max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">From <CoordinatesWord /> to <span className="bg-gradient-to-r from-chart-1 via-chart-2 to-chart-3 bg-clip-text text-transparent">clarity.</span></motion.h1>
      <motion.p variants={item} className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Upload your data, or type a region like <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">chr1:1000000-2500000,deletion,ALK</code> — deletions, duplications, and annotations appear together across the genome.</motion.p>
    </motion.div>
  );
}
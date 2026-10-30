import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AppHeader from '@/components/cnv/AppHeader';
import DataSourcesGuide from '@/components/cnv/DataSourcesGuide';
import TutorialGuide from '@/components/cnv/TutorialGuide';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } };

export default function About() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}><AppHeader /></motion.div>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <motion.div variants={container} initial="hidden" animate="show">
          <motion.div variants={item}><Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={15} />Back to your bench</Link></motion.div>
          <motion.h1 variants={item} className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">How to use CNV Explorer</motion.h1>
          <motion.p variants={item} className="mt-3 text-base leading-7 text-muted-foreground">Step-by-step tutorials for every workflow — from a quick variant upload to full genotype-phenotype analysis.</motion.p>
          <TutorialGuide />
          <motion.h2 variants={item} className="mt-10 font-display text-2xl font-semibold tracking-tight">Data sources</motion.h2>
          <motion.p variants={item} className="mt-2 text-base leading-7 text-muted-foreground">Every track and annotation in CNV Explorer traces back to a specific, versioned source. Here's the full breakdown — no black boxes.</motion.p>
          <DataSourcesGuide />
        </motion.div>
      </main>
    </div>
  );
}
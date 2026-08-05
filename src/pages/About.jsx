import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, Dna, Layers, MousePointerClick, Heart } from 'lucide-react';
import AppHeader from '@/components/cnv/AppHeader';
import { Image } from '@/components/ui/image';
import DataSourcesGuide from '@/components/cnv/DataSourcesGuide';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } };

const MEMES = [
  { top: 'Me opening a 400 MB VCF', bottom: '"I\'ll just take a quick look"', emoji: '👀' },
  { top: 'When the deletion is actually a duplication 😱', bottom: 'CNVs: am I a joke to you?', emoji: '🔀' },
  { top: 'Nobody:', bottom: 'Geneticists: "is chr7 a gain or just vibes?"', emoji: '🧬' },
  { top: 'That one perfect reference track aligned on the first try', bottom: 'rare and beautiful', emoji: '✨' },
  { top: 'Drag-select to zoom like it\'s 2009 UCSC', bottom: 'some things never change', emoji: '🖱️' },
];

const WHY = [
  { icon: Dna, title: 'From mush to meaning', text: 'Copy number variants are just "how many copies of this bit?". Your files make that question invisible — we draw the answer.' },
  { icon: Layers, title: 'Your space, your tracks', text: 'Every account is a personal bench: saved variants, custom tracks, and a chromosome browser you own.' },
  { icon: MousePointerClick, title: 'Click, drag, decide', text: 'Zoom in with a drag, read off the coordinates, drop a note. A 3-minute task, not a 3-day one.' },
];

export default function About() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}><AppHeader /></motion.div>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <motion.div variants={container} initial="hidden" animate="show">
          <motion.div variants={item}><Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={15} />Back to your bench</Link></motion.div>
          <motion.h1 variants={item} className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">What is this, and why? <span className="bg-gradient-to-r from-chart-1 via-chart-2 to-chart-3 bg-clip-text text-transparent">(mostly the memes)</span></motion.h1>
          <motion.p variants={item} className="mt-3 text-base leading-7 text-muted-foreground">CNV Explorer turns copy-number-variant files and typed coordinates into clean, readable charts — so you can see a deletion or duplication in seconds instead of squinting at a spreadsheet. It's your private genomic workbench in the browser.</motion.p>

          <motion.div variants={item} className="mt-8 overflow-hidden rounded-2xl border bg-card">
            <div className="relative aspect-[16/10] w-full bg-muted">
              <Image src="https://media.base44.com/images/public/6a69ead7f07136767392d6fb/844ef424e_generated_image.png" alt="A very focused pug contemplating a tangled DNA helix" fittingType="fit" className="h-full w-full" />
            </div>
            <p className="border-t px-4 py-2 text-center text-sm font-medium text-muted-foreground">Me trying to parse your VCF by hand so you don't have to.</p>
          </motion.div>

          <motion.div variants={item} className="mt-8 grid gap-4 sm:grid-cols-3">
            {WHY.map(w => (
              <div key={w.title} className="rounded-xl border bg-card p-4">
                <w.icon className="mb-2 text-primary" size={20} />
                <h3 className="text-sm font-semibold">{w.title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{w.text}</p>
              </div>
            ))}
          </motion.div>

          <motion.h2 variants={item} className="mt-12 text-xl font-semibold">A few honest memes</motion.h2>
          <div className="mt-4 columns-1 gap-4 sm:columns-2">
            {MEMES.map((m, i) => (
              <motion.div key={i} variants={item} className="mb-4 break-inside-avoid rounded-xl border bg-muted/40 p-4">
                <div className="text-3xl">{m.emoji}</div>
                <p className="mt-2 text-sm font-semibold">{m.top}</p>
                <p className="text-xs text-muted-foreground">{m.bottom}</p>
              </motion.div>
            ))}
          </div>

          <DataSourcesGuide />

          <motion.div variants={item} className="mt-12 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Heart size={13} className="text-chart-1" /> Built for people who'd rather see their genome than scroll through it.
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dna, Copy, Check, Info } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function AppHeader() {
  const [handle, setHandle] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => { base44.auth.me().then(m => setHandle(m?.handle || '')).catch(() => {}); }, []);
  const copy = () => { if (!handle) return; navigator.clipboard?.writeText(handle); setCopied(true); setTimeout(() => setCopied(false), 1500); };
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
          {handle && (
            <button onClick={copy} title="Your personal-space handle — click to copy" className="flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-2 font-mono text-xs transition hover:bg-muted">
              <span className="max-w-[10rem] truncate text-foreground/80">@{handle}</span>
              {copied ? <Check size={13} className="text-primary" /> : <Copy size={13} className="text-muted-foreground" />}
            </button>
          )}
        </nav>
      </div>
    </motion.header>
  );
}
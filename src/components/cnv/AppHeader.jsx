import { Dna } from 'lucide-react';

export default function AppHeader() {
  return <header className="border-b bg-card">
    <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Dna size={21} /></div>
      <div><h1 className="font-heading text-lg font-semibold tracking-tight">CNV Explorer</h1><p className="text-xs text-muted-foreground">Copy number variation, made visual</p></div>
    </div>
  </header>;
}
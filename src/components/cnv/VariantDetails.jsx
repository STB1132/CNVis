import { X, MapPin, FileText } from 'lucide-react';
import { formatPosition } from '@/lib/cnv';
import VepAnnotation from '@/components/cnv/VepAnnotation';

export default function VariantDetails({ variant, onClose }) {
  if (!variant) return <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed bg-muted/30 p-6 text-center"><MapPin className="mb-3 text-muted-foreground" /><p className="font-medium">Select a variant</p><p className="mt-1 text-sm text-muted-foreground">Click any colored marker to see its annotations.</p></div>;
  return <div className="rounded-xl border bg-card p-3">
    <div className="flex items-center justify-between gap-2"><span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${variant.type==='deletion'?'bg-chart-1/15 text-chart-1':variant.type==='duplication'?'bg-chart-2/15 text-chart-2':'bg-chart-3/15 text-chart-3'}`}>{variant.type}</span><button aria-label="Close details" onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted"><X size={15}/></button></div>
    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px]">
      <h3 className="font-heading text-sm font-semibold">{variant.label}</h3>
      <span className="font-medium">chr{variant.chromosome}</span>
      <span className="font-mono text-[11px] font-medium">{formatPosition(variant.start)}–{formatPosition(variant.end)}</span>
      <span className="text-muted-foreground">{formatPosition(variant.end-variant.start+1)} bp</span>
    </div>
    <div className="mt-2.5 border-t pt-2"><h4 className="flex items-center gap-1.5 text-[11px] font-semibold"><FileText size={12}/>Annotations</h4><div className="mt-1.5 space-y-1">{Object.entries(variant.annotations||{}).length ? Object.entries(variant.annotations).map(([key,value])=><div key={key} className="grid grid-cols-[80px_1fr] gap-2 text-[11px]"><span className="text-muted-foreground">{key}</span><span className="break-all font-medium">{String(value)}</span></div>) : <p className="text-[11px] text-muted-foreground">No annotations supplied.</p>}</div><p className="mt-2 text-[10px] text-muted-foreground">Source: {variant.source}</p></div>
    <div className="mt-2.5"><VepAnnotation variant={variant} /></div>
  </div>;
}
import { useState } from 'react';
import { Loader2, FlaskConical, AlertCircle, ChevronDown } from 'lucide-react';
import { annotateCNVWithVEP, buildVepUrl } from '@/lib/vep';

function ConsequenceBadge({ impact }) {
  const styles = {
    HIGH: 'bg-red-100 text-red-700',
    MODERATE: 'bg-amber-100 text-amber-700',
    LOW: 'bg-blue-100 text-blue-700',
    MODIFIER: 'bg-slate-100 text-slate-600',
  };
  const cls = styles[impact] || 'bg-muted text-muted-foreground';
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${cls}`}>{impact || 'UNKNOWN'}</span>;
}

export default function VepAnnotation({ variant }) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);

  const run = async () => {
    setLoading(true);
    setError('');
    setResults(null);
    try {
      const data = await annotateCNVWithVEP(variant);
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Flatten all transcript_consequences from all results
  const allConsequences = results
    ? results.flatMap(r => r.transcript_consequences || []).sort((a, b) => {
        const order = { HIGH: 0, MODERATE: 1, LOW: 2, MODIFIER: 3 };
        return (order[a.impact] ?? 4) - (order[b.impact] ?? 4);
      })
    : [];

  return (
    <div className="rounded-lg border border-l-2 border-l-chart-3 bg-muted/30 p-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FlaskConical size={13} className="text-chart-3" />
          <span className="text-[11px] font-semibold">VEP annotation</span>
        </div>
        {!results && !loading && (
          <button onClick={run} className="rounded-md bg-primary px-2.5 py-0.5 text-[10px] font-medium text-primary-foreground transition hover:opacity-90">
            Run VEP
          </button>
        )}
        {loading && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <Loader2 size={12} className="animate-spin text-muted-foreground" />
              <span className="text-[9px] text-muted-foreground">Querying Ensembl VEP…</span>
            </div>
            <code className="block max-w-full overflow-x-auto rounded bg-background px-1.5 py-0.5 font-mono text-[9px] text-primary/80">
              GET {buildVepUrl(variant)}
            </code>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-1.5 rounded-md bg-destructive/10 p-2 text-[11px] text-destructive">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {/* Summary */}
          <div className="flex flex-wrap gap-1.5 text-[9px] text-muted-foreground">
            <span className="rounded bg-background px-1.5 py-0.5">
              {allConsequences.length} transcript consequence{allConsequences.length === 1 ? '' : 's'}
            </span>
            {results[0]?.colocated_variants && (
              <span className="rounded bg-background px-1.5 py-0.5">
                {results[0].colocated_variants.length} colocated variant{results[0].colocated_variants.length === 1 ? '' : 's'}
              </span>
            )}
            <span className="rounded bg-background px-1.5 py-0.5 font-mono">
              {variant.genome || 'GRCh38'}
            </span>
          </div>

          {/* Transcript consequences */}
          {allConsequences.length > 0 && (
            <div>
              <button onClick={() => setExpanded(o => !o)} className="mb-1 flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground">
                <ChevronDown size={11} className={`transition ${expanded ? '' : '-rotate-90'}`} />
                Transcript consequences
              </button>
              {expanded && (
                <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                  {allConsequences.map((c, i) => (
                    <div key={i} className="rounded border bg-background p-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[10px] font-medium text-primary">{c.gene_symbol || c.gene_id}</span>
                        <ConsequenceBadge impact={c.impact} />
                      </div>
                      {c.consequence_terms && c.consequence_terms.length > 0 && (
                        <p className="mt-0.5 text-[9px] text-muted-foreground">{c.consequence_terms.join(', ')}</p>
                      )}
                      {c.transcript_id && (
                        <p className="mt-0.5 font-mono text-[8px] text-foreground/50">{c.transcript_id}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {allConsequences.length === 0 && (
            <p className="text-[11px] text-muted-foreground">No transcript consequences predicted for this region.</p>
          )}
        </div>
      )}
    </div>
  );
}
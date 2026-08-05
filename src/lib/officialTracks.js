// Official reference tracks.
// Gene data is served from local static JSON files (bulk-exported from Ensembl BioMart).
// Exon/regulatory/variant tracks still use the Ensembl REST API with IndexedDB caching.
import { getCached, setCached, buildKey } from '@/lib/ensemblCache';
import { queryGenes, GENE_DATA_VERSION } from '@/lib/localGenes';

export const OFFICIAL_TRACKS = [
  { id: 'off_gene', name: 'GENCODE genes', feature: 'gene', color: 'bg-chart-4', type: 'official', description: 'Gene annotations — protein-coding and non-coding — from the GENCODE reference set.', source: GENE_DATA_VERSION },
  { id: 'off_exon', name: 'Exons & CDS', feature: 'exon', color: 'bg-chart-2', type: 'official', description: 'Exons and coding sequences (CDS) within genes.', source: 'Ensembl REST API (GENCODE)' },
  { id: 'off_reg', name: 'Regulatory features', feature: 'regulatory', color: 'bg-chart-5', type: 'official', description: 'Regulatory regions: promoters, enhancers, and other regulatory elements.', source: 'Ensembl REST API (Ensembl Regulatory Build)' },
  { id: 'off_var', name: 'ClinVar variants', feature: 'variation', color: 'bg-chart-3', type: 'official', description: 'Clinically significant sequence variants from NCBI ClinVar.', source: 'Ensembl REST API (ClinVar)' },
  { id: 'off_sv', name: 'Structural variants (dbVar)', feature: 'structural_variation', color: 'bg-chart-1', type: 'official', description: 'Structural variants and copy number variants curated by dbVar.', source: 'Ensembl REST API (dbVar)' },
];

const MAX_REGION = 5_000_000; // Ensembl overlap endpoint caps region size

export const officialNeedsZoom = span => span > MAX_REGION;

export async function fetchOfficial(track, chr, start, end, genome, opts = {}) {
  // Gene track: use local static files — instant, no network
  if (track.feature === 'gene') {
    return queryGenes(chr, start, end, genome, { proteinCodingOnly: !opts.includeNonCoding });
  }

  // Other tracks: Ensembl REST API with IndexedDB cache
  const key = buildKey(genome, chr, start, end, track.feature, opts.includeNonCoding);
  const cached = await getCached(key);
  if (cached) return cached;

  const host = genome === 'GRCh37' ? 'https://grch37.rest.ensembl.org' : 'https://rest.ensembl.org';
  const url = `${host}/overlap/region/human/${chr}:${start}-${end}?feature=${track.feature}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: opts.signal });
  if (!res.ok) throw new Error(`Ensembl ${res.status}`);
  const json = await res.json();
  let features = (Array.isArray(json) ? json : []).map(f => ({
    id: String(f.id || `${track.id}-${f.start}`),
    chromosome: chr,
    start: f.start,
    end: f.end,
    label: f.external_name || f.id || track.feature,
    biotype: f.biotype,
  }));

  await setCached(key, features);
  return features;
}
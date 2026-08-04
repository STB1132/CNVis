// Official reference tracks, live-loaded from the Ensembl REST API
// (the same public genome annotations UCSC serves, but over a CORS-friendly HTTP API
// that returns the slice for just the region in view — no FTP mirror required).
export const OFFICIAL_TRACKS = [
  { id: 'off_gene', name: 'GENCODE genes', feature: 'gene', color: 'bg-chart-4', type: 'official', description: 'Gene annotations — protein-coding and non-coding — from the GENCODE reference set.', source: 'Ensembl REST API (GENCODE)' },
  { id: 'off_exon', name: 'Exons & CDS', feature: 'exon', color: 'bg-chart-2', type: 'official', description: 'Exons and coding sequences (CDS) within genes.', source: 'Ensembl REST API (GENCODE)' },
  { id: 'off_reg', name: 'Regulatory features', feature: 'regulatory', color: 'bg-chart-5', type: 'official', description: 'Regulatory regions: promoters, enhancers, and other regulatory elements.', source: 'Ensembl REST API (Ensembl Regulatory Build)' },
  { id: 'off_var', name: 'ClinVar variants', feature: 'variation', color: 'bg-chart-3', type: 'official', description: 'Clinically significant sequence variants from NCBI ClinVar.', source: 'Ensembl REST API (ClinVar)' },
  { id: 'off_sv', name: 'Structural variants (dbVar)', feature: 'structural_variation', color: 'bg-chart-1', type: 'official', description: 'Structural variants and copy number variants curated by dbVar.', source: 'Ensembl REST API (dbVar)' },
];

const MAX_REGION = 5_000_000; // Ensembl overlap endpoint caps region size

export const officialNeedsZoom = span => span > MAX_REGION;

export async function fetchOfficial(track, chr, start, end, genome, opts = {}) {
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
  if (track.feature === 'gene' && !opts.includeNonCoding) {
    features = features.filter(f => f.biotype === 'protein_coding');
  }
  return features;
}
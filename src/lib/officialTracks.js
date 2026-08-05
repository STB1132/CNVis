// Official reference tracks.
// All tracks use local static JSON files (bulk-exported from Ensembl) in "local" mode.
// In "live" mode, data is fetched fresh from the Ensembl REST API on every request.
import { queryGenes, GENE_DATA_VERSION } from '@/lib/localGenes';
import { queryLocalTrack, LOCAL_TRACK_VERSION } from '@/lib/localTracks';

const ENS_API_VERSION = 'Ensembl REST API r112';

export const OFFICIAL_TRACKS = [
  { id: 'off_gene', name: 'GENCODE genes', feature: 'gene', color: 'bg-chart-4', type: 'official', description: 'Gene annotations — protein-coding and non-coding — from the GENCODE reference set.', source: GENE_DATA_VERSION, localVersion: GENE_DATA_VERSION },
  { id: 'off_exon', name: 'Exons & CDS', feature: 'exon', color: 'bg-chart-2', type: 'official', description: 'Exons and coding sequences (CDS) within genes.', source: ENS_API_VERSION, localVersion: LOCAL_TRACK_VERSION },
  { id: 'off_reg', name: 'Regulatory features', feature: 'regulatory', color: 'bg-chart-5', type: 'official', description: 'Regulatory regions: promoters, enhancers, and other regulatory elements.', source: ENS_API_VERSION, localVersion: LOCAL_TRACK_VERSION },
  { id: 'off_var', name: 'ClinVar variants', feature: 'variation', color: 'bg-chart-3', type: 'official', description: 'Clinically significant sequence variants from NCBI ClinVar.', source: ENS_API_VERSION, localVersion: LOCAL_TRACK_VERSION },
  { id: 'off_sv', name: 'Structural variants (dbVar)', feature: 'structural_variation', color: 'bg-chart-1', type: 'official', description: 'Structural variants and copy number variants curated by dbVar.', source: ENS_API_VERSION, localVersion: LOCAL_TRACK_VERSION },
];

const MAX_REGION = 5_000_000; // Ensembl overlap endpoint caps region size

export const officialNeedsZoom = span => span > MAX_REGION;

export async function fetchOfficial(track, chr, start, end, genome, opts = {}) {
  // Gene track: always use local static files — instant, no network
  if (track.feature === 'gene') {
    return queryGenes(chr, start, end, genome, { proteinCodingOnly: !opts.includeNonCoding });
  }

  // Local mode: serve from static JSON files in src/data/
  if (opts.dataSource !== 'live') {
    return queryLocalTrack(track.feature, chr, start, end, genome);
  }

  // Live mode: fetch fresh from the Ensembl REST API
  const host = genome === 'GRCh37' ? 'https://grch37.rest.ensembl.org' : 'https://rest.ensembl.org';
  const url = `${host}/overlap/region/human/${chr}:${start}-${end}?feature=${track.feature}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: opts.signal });
  if (!res.ok) throw new Error(`Ensembl ${res.status}`);
  const json = await res.json();
  return (Array.isArray(json) ? json : []).map(f => ({
    id: String(f.id || `${track.id}-${f.start}`),
    chromosome: chr,
    start: f.start,
    end: f.end,
    label: f.external_name || f.id || track.feature,
    biotype: f.biotype,
  }));
}
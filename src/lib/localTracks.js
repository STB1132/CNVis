// Local track data — loaded from static JSON files, no live API calls.
// Exon, regulatory, ClinVar, and structural-variant data is bulk-exported
// from the Ensembl REST API and stored per-chromosome under src/data/.
// See src/data/genome_versions.json for version/release metadata.

const globs = {
  exon: {
    GRCh38: import.meta.glob('/src/data/exons/exons_chr*.json'),
    GRCh37: import.meta.glob('/src/data/exons_grch37/exons_chr*.json'),
  },
  regulatory: {
    GRCh38: import.meta.glob('/src/data/regulatory/regulatory_chr*.json'),
    GRCh37: import.meta.glob('/src/data/regulatory_grch37/regulatory_chr*.json'),
  },
  variation: {
    GRCh38: import.meta.glob('/src/data/clinvar/clinvar_chr*.json'),
    GRCh37: import.meta.glob('/src/data/clinvar_grch37/clinvar_chr*.json'),
  },
  structural_variation: {
    GRCh38: import.meta.glob('/src/data/dbvar/dbvar_chr*.json'),
    GRCh37: import.meta.glob('/src/data/dbvar_grch37/dbvar_chr*.json'),
  },
};

const cache = {};
for (const f of Object.keys(globs)) {
  cache[f] = { GRCh38: new Map(), GRCh37: new Map() };
}

function chrFromPath(p) {
  const m = p.match(/chr(.+?)\.json$/);
  return m ? m[1] : null;
}

export async function loadTrackForChr(feature, chr, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  const f = globs[feature];
  if (!f) return [];
  if (cache[feature][g].has(chr)) return cache[feature][g].get(chr);

  const glob = f[g];
  const entry = Object.entries(glob).find(([p]) => chrFromPath(p) === chr);
  if (!entry) { cache[feature][g].set(chr, []); return []; }

  try {
    const mod = await entry[1]();
    const items = mod.default || mod;
    cache[feature][g].set(chr, items);
    return items;
  } catch {
    cache[feature][g].set(chr, []);
    return [];
  }
}

export function getCachedTrack(feature, chr, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  return cache[feature]?.[g]?.get(chr) || null;
}

export function preloadTrack(feature, chr, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  if (!cache[feature]?.[g]?.has(chr)) loadTrackForChr(feature, chr, g);
}

// Query features overlapping a genomic region from local files (instant after first load).
export async function queryLocalTrack(feature, chr, start, end, genome = 'GRCh38') {
  const items = await loadTrackForChr(feature, chr, genome);
  // binary search for the first item with end >= start
  let lo = 0, hi = items.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (items[mid].end < start) lo = mid + 1; else hi = mid; }
  const result = [];
  for (let i = lo; i < items.length && items[i].start <= end; i++) {
    result.push({
      id: String(items[i].id || `${feature}-${items[i].start}`),
      chromosome: chr,
      start: items[i].start,
      end: items[i].end,
      label: items[i].label || items[i].id || feature,
      biotype: items[i].biotype,
    });
  }
  return result;
}

export const LOCAL_TRACK_VERSION = 'Ensembl REST API r112 (bulk-exported)';
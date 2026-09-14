// Local gene data — loaded from static JSON files, no live API calls.
// Gene data was bulk-exported from Ensembl BioMart and stored per-chromosome.
// See src/data/genome_versions.json for version/release metadata.

// Vite import.meta.glob — pre-resolves all gene JSON files at build time.
// Each entry is an async () => module, so files load on demand.
const glob38 = import.meta.glob('/src/data/genes/genes_chr*.json');
const glob37 = import.meta.glob('/src/data/genes_grch37/genes_chr*.json');

const cache = { GRCh38: new Map(), GRCh37: new Map() };
const globs = { GRCh38: glob38, GRCh37: glob37 };

// Extract chromosome from file path: /src/data/genes/genes_chr1.json -> "1"
function chrFromPath(p) {
  const m = p.match(/genes_chr(.+?)\.json$/);
  return m ? m[1] : null;
}

export async function loadGenesForChr(chr, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  if (cache[g].has(chr)) return cache[g].get(chr);

  const glob = globs[g];
  const entry = Object.entries(glob).find(([p]) => chrFromPath(p) === chr);
  if (!entry) { cache[g].set(chr, []); return []; }

  try {
    const mod = await entry[1]();
    const genes = mod.default || mod;
    cache[g].set(chr, genes);
    return genes;
  } catch {
    cache[g].set(chr, []);
    return [];
  }
}

// Synchronous access — returns cached genes or null if not yet loaded.
export function getCachedGenes(chr, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  return cache[g].get(chr) || null;
}

// Preload genes for a chromosome (fire-and-forget) so they're ready when needed.
export function preloadGenes(chr, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  if (!cache[g].has(chr)) loadGenesForChr(chr, g);
}

// Query genes overlapping a genomic region from local files (instant after first load).
export async function queryGenes(chr, start, end, genome = 'GRCh38', opts = {}) {
  const genes = await loadGenesForChr(chr, genome);
  // binary search for the first gene with end >= start
  let lo = 0, hi = genes.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (genes[mid].end < start) lo = mid + 1; else hi = mid; }
  const result = [];
  for (let i = lo; i < genes.length && genes[i].start <= end; i++) {
    const gene = genes[i];
    if (opts.proteinCodingOnly && gene.biotype !== 'protein_coding') continue;
    result.push({ id: gene.id, label: gene.label, chromosome: chr, start: gene.start, end: gene.end, biotype: gene.biotype });
  }
  return result;
}

export const GENE_DATA_VERSION = 'Ensembl BioMart (GRCh38 r112 / GRCh37 r87)';

const ALL_CHRS = [...Array(22)].map((_, i) => String(i + 1)).concat('X', 'Y');

export async function findGeneByName(query, genome = 'GRCh38') {
  const g = genome === 'GRCh37' ? 'GRCh37' : 'GRCh38';
  const q = String(query).trim().toLowerCase();
  if (!q) return [];
  const results = [];
  for (const chr of ALL_CHRS) {
    const genes = await loadGenesForChr(chr, g);
    for (const gene of genes) {
      if (gene.label && gene.label.toLowerCase().includes(q)) {
        results.push({ id: gene.id, label: gene.label, chromosome: chr, start: gene.start, end: gene.end, biotype: gene.biotype });
        if (results.length >= 50) return results;
      }
    }
  }
  return results;
}
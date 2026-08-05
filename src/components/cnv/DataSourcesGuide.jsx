import { motion } from 'framer-motion';
import { Database, Wifi, HardDrive, Globe, FileText, Dna, Microscope, BookOpen, ExternalLink } from 'lucide-react';

const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } };

const DATA_SOURCES = [
  {
    icon: Dna,
    title: 'GENCODE genes (protein-coding & non-coding)',
    source: 'Ensembl BioMart',
    versions: 'GRCh38 — Ensembl release 112 (78,696 genes) · GRCh37 — Ensembl release 87 (57,736 genes)',
    how: 'Bulk-exported per chromosome from the Ensembl BioMart web service and stored as static JSON files inside the app (src/data/genes/ and src/data/genes_grch37/). Loaded on demand via Vite import.meta.glob — no network call. The gene track is always instant and offline-ready.',
    url: 'https://www.ensembl.org/biomart/martservice',
    type: 'local',
  },
  {
    icon: Microscope,
    title: 'Exons & CDS',
    source: 'Ensembl REST API',
    versions: 'Ensembl REST API r112',
    how: 'Fetched live from the /overlap/region/human endpoint (feature=exon). Results are cached permanently in IndexedDB on first fetch, so repeat visits to the same region are instant. Requires zoom ≤ 5 Mb.',
    url: 'https://rest.ensembl.org/documentation/info/overlap_region',
    type: 'live+cache',
  },
  {
    icon: BookOpen,
    title: 'Regulatory features',
    source: 'Ensembl REST API',
    versions: 'Ensembl REST API r112',
    how: 'Fetched live from the /overlap/region/human endpoint (feature=regulatory). Includes promoters, enhancers, and other regulatory elements. Cached in IndexedDB after first fetch.',
    url: 'https://rest.ensembl.org/documentation/info/overlap_region',
    type: 'live+cache',
  },
  {
    icon: FileText,
    title: 'ClinVar variants',
    source: 'Ensembl REST API (NCBI ClinVar)',
    versions: 'Ensembl REST API r112',
    how: 'Fetched live from the /overlap/region/human endpoint (feature=variation). Clinically significant sequence variants curated by NCBI ClinVar. Cached in IndexedDB after first fetch.',
    url: 'https://rest.ensembl.org/documentation/info/overlap_region',
    type: 'live+cache',
  },
  {
    icon: Globe,
    title: 'Structural variants (dbVar)',
    source: 'Ensembl REST API (dbVar)',
    versions: 'Ensembl REST API r112',
    how: 'Fetched live from the /overlap/region/human endpoint (feature=structural_variation). Structural variants and CNVs curated by dbVar. Cached in IndexedDB after first fetch.',
    url: 'https://rest.ensembl.org/documentation/info/overlap_region',
    type: 'live+cache',
  },
  {
    icon: HardDrive,
    title: 'Cytogenetic bands (ideogram)',
    source: 'UCSC Genome Browser — cytoBand table',
    versions: 'GRCh38/hg38 · GRCh37/hg19',
    how: 'Cytoband definitions (coordinates, names, and Giemsa stain types) are stored as static JSON files (src/data/cytoband_GRCh38.json and cytoband_GRCh37.json). Rendered as an ideogram above the chromosome browser — no network call needed.',
    url: 'https://genome.ucsc.edu/cgi-bin/hgTrackUi?db=hg38&g=cytoBand',
    type: 'local',
  },
  {
    icon: HardDrive,
    title: 'Chromosome lengths',
    source: 'Ensembl / Genome Reference Consortium',
    versions: 'GRCh38 (248,956,422 bp for chr1) · GRCh37 (249,250,621 bp for chr1)',
    how: 'Hard-coded base-pair lengths for all 24 chromosomes (1–22, X, Y) for each genome build. Used to scale the whole-genome overview and the chromosome browser ruler.',
    url: 'https://www.ensembl.org/Homo_sapiens/Info/Index',
    type: 'local',
  },
  {
    icon: Database,
    title: 'Your CNV variants & custom tracks',
    source: 'You — uploaded or typed',
    versions: 'Per-user, stored in the app database',
    how: 'Variants and custom annotation tracks you add (via VCF/CSV file upload or manual coordinate entry) are saved to your private account. Row-level security ensures only you can read or modify your data. Exportable to CSV at any time.',
    type: 'user',
  },
];

const TYPE_LABELS = {
  local: { icon: HardDrive, text: 'Static local file', color: 'text-chart-4' },
  'live+cache': { icon: Wifi, text: 'Live API + IndexedDB cache', color: 'text-chart-2' },
  user: { icon: Database, text: 'Your private data', color: 'text-chart-3' },
};

function SourceCard({ source }) {
  const tl = TYPE_LABELS[source.type];
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <source.icon className="mt-0.5 shrink-0 text-primary" size={18} />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-tight">{source.title}</h3>
          <p className="mt-0.5 text-xs font-medium text-muted-foreground">{source.source}</p>
        </div>
        <span className={`flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium ${tl.color}`}>
          <tl.icon size={10} />
          {tl.text}
        </span>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{source.how}</p>
      <div className="mt-2 space-y-1">
        <p className="font-mono text-[10px] leading-4 text-foreground/70">{source.versions}</p>
        {source.url && (
          <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline">
            <ExternalLink size={10} />
            {source.url.replace(/^https?:\/\//, '').slice(0, 50)}
          </a>
        )}
      </div>
    </div>
  );
}

export default function DataSourcesGuide() {
  return (
    <motion.div variants={item} className="mt-12">
      <motion.h2 variants={item} className="text-xl font-semibold">Where does the data come from?</motion.h2>
      <motion.p variants={item} className="mt-2 text-sm leading-6 text-muted-foreground">
        Every track and annotation in CNV Explorer traces back to a specific, versioned source. Here's the full breakdown — no black boxes.
      </motion.p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {DATA_SOURCES.map(source => (
          <SourceCard key={source.title} source={source} />
        ))}
      </div>

      <motion.div variants={item} className="mt-6 rounded-xl border border-dashed bg-muted/30 p-4">
        <h3 className="text-sm font-semibold">Data source toggle: Local vs. Live</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          The gene track is always served from local files (instant). For exon, regulatory, ClinVar, and dbVar tracks, you can switch between
          <span className="font-medium text-foreground"> Local (cached)</span> — serves from IndexedDB if a region was previously fetched — and
          <span className="font-medium text-foreground"> Live (API)</span> — always fetches fresh from Ensembl. The current version of each track
          is displayed in the sidebar next to its name.
        </p>
      </motion.div>

      <motion.div variants={item} className="mt-4 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1"><HardDrive size={11} className="text-chart-4" /> Static local file</span>
        <span className="flex items-center gap-1"><Wifi size={11} className="text-chart-2" /> Live API + IndexedDB cache</span>
        <span className="flex items-center gap-1"><Database size={11} className="text-chart-3" /> Your private data</span>
      </motion.div>
    </motion.div>
  );
}
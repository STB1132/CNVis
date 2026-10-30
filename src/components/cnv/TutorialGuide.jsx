import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Play, Users, Dna, Microscope, FileText, Download } from 'lucide-react';

const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } };

const TUTORIALS = [
  {
    icon: Play,
    color: 'text-chart-2',
    bg: 'bg-chart-2/10',
    question: 'Running variants only',
    subtitle: 'Quick-start: upload variants and explore the genome',
    steps: [
      { title: 'Pick your reference genome', body: 'In the Input panel (left sidebar), choose GRCh38 or GRCh37 from the dropdown. This determines which gene data and chromosome lengths are used throughout the app.' },
      { title: 'Upload a file or type coordinates', body: 'Click "Choose a CNV file" to upload a VCF, BED, TXT, or TSV file. Or switch to "Type" mode and enter compact notation like chr1:1000000-2500000,deletion,ALK — one per line.' },
      { title: 'View the whole genome', body: 'The Whole Genome view shows all 24 chromosomes as bars with your variants as colored markers. Red = deletions, green = duplications. Density plots above (duplications) and below (deletions) each bar show where variants cluster.' },
      { title: 'Click a variant', body: 'Click any colored marker to see its details — chromosome, coordinates, length, annotations, and source — in the panel below the visualization.' },
      { title: 'Export your data', body: 'Click "Export Excel" to download all visible variants as a CSV file, ready for spreadsheets or further analysis.' },
    ],
  },
  {
    icon: Users,
    color: 'text-chart-4',
    bg: 'bg-chart-4/10',
    question: 'Analysing variants and patients',
    subtitle: 'Compare genotypes across patients with phenotype grouping',
    steps: [
      { title: 'Upload a file with patient data', body: 'Use a TSV/TXT file with columns like patient_id, variant_class, chr, start, end, and phenotype. The smart parser auto-detects column names — patient_id, sample_id, case_id all work. Extra columns are kept as annotations.' },
      { title: 'Switch to Metadata plots', body: 'Click the "Metadata plots" tab in the view switcher at the top. You\'ll see summary stat cards showing total variants, unique variants, variant classes, patient count, and average variants per patient.' },
      { title: 'Explore the Patient overview', body: 'The Patient overview shows each patient as a slim row with all their variants positioned across the whole genome. Compare patterns between patients at a glance — who has more deletions, who has variants on the same chromosomes.' },
      { title: 'Check the Phenotype view', body: 'The Phenotype view groups variants by diagnosis. Each row shows a count, a stacked distribution bar (deletions vs. duplications vs. other), and clickable variant dots. Sort is automatic by count, so the most affected phenotypes appear first.' },
      { title: 'Cross-reference with the genome view', body: 'Click any variant dot in the Patient or Phenotype views to select it. Switch back to "Whole genome" or "Chromosome browser" to see it in genomic context with reference tracks.' },
    ],
  },
  {
    icon: Dna,
    color: 'text-chart-3',
    bg: 'bg-chart-3/10',
    question: 'Annotating variants with reference tracks',
    subtitle: 'Overlay genes, exons, ClinVar, and regulatory data',
    steps: [
      { title: 'Switch to the Chromosome browser', body: 'Click the "Chromosome browser" tab. This gives you a zoomable view of a single chromosome with track lanes.' },
      { title: 'Enable official tracks', body: 'In the Tracks sidebar, click the eye icon next to any official track to show it. Options include GENCODE genes, Exons & CDS, Regulatory features, ClinVar variants, and Structural variants (dbVar).' },
      { title: 'Zoom in to load data', body: 'Tracks require zoom of 5 Mb or less to populate. Use the zoom controls or drag-to-select on the ruler to zoom in. Gene data loads instantly from bundled local files; other tracks load from local files (or the Ensembl API in Live mode).' },
      { title: 'Search for a gene', body: 'Type a gene name like EGFR or TP53 in the search box. The app finds matching genes across all chromosomes and pans to the first match. Click the match counter to see all results.' },
      { title: 'Run VEP annotation', body: 'Select a variant and click "Run VEP" in the details panel. This calls Ensembl\'s Variant Effect Predictor API and shows transcript consequences sorted by impact (HIGH, MODERATE, LOW, MODIFIER).' },
    ],
  },
  {
    icon: Microscope,
    color: 'text-chart-5',
    bg: 'bg-chart-5/10',
    question: 'Comparing genotypes and phenotypes',
    subtitle: 'Identify patterns across patients and diagnoses',
    steps: [
      { title: 'Ensure your file has phenotype data', body: 'Your uploaded file should include a phenotype column (also accepts diagnosis, condition, disease, or trait). Each variant gets tagged with its patient\'s phenotype.' },
      { title: 'Open the Phenotype view', body: 'In Metadata plots, scroll to the Phenotype view table. Each row is a phenotype with its variant count and type distribution bar.' },
      { title: 'Identify hotspots', body: 'Look for phenotypes with many variants, or phenotypes where the distribution bar is mostly one color (e.g., mostly red = mostly deletions). Click variant dots to inspect individual cases.' },
      { title: 'Compare with Patient overview', body: 'Scroll up to the Patient overview. Look for patients who share similar variant patterns — same chromosomes affected, same variant types. This can reveal shared genetic mechanisms.' },
      { title: 'Go deeper in the browser', body: 'Select a variant of interest, then switch to the Chromosome browser. The view auto-centers on the selected variant. Enable the ClinVar track to check if the region is a known clinically significant locus.' },
    ],
  },
  {
    icon: FileText,
    color: 'text-chart-1',
    bg: 'bg-chart-1/10',
    question: 'Creating custom annotation tracks',
    subtitle: 'Add your own reference regions alongside official tracks',
    steps: [
      { title: 'Open the Tracks sidebar', body: 'In the Chromosome browser view, the Tracks sidebar appears in the left panel. Scroll to the "My tracks" section.' },
      { title: 'Click "Add track"', body: 'Enter a track name (e.g., "RefSeq genes") and type your features in compact notation: chr7:55000000-55800000,EGFR — one per line.' },
      { title: 'Toggle and explore', body: 'Your custom track appears with a colored dot. Click the eye icon to show/hide it. Expand it to see a stacked view with search.' },
      { title: 'Manage tracks', body: 'Custom tracks are saved to your account. Use the trash icon to remove a track. You can have up to 5 visible tracks at once (including official tracks).' },
    ],
  },
  {
    icon: Download,
    color: 'text-primary',
    bg: 'bg-primary/10',
    question: 'Exporting and sharing results',
    subtitle: 'Download your data and save your findings',
    steps: [
      { title: 'Export to CSV', body: 'Click "Export Excel" in the top toolbar. This downloads all visible variants (for the current genome) as a CSV file with columns: Chromosome, Start, End, Type, Label, Source, Genome, Length, Annotations.' },
      { title: 'Copy your handle', body: 'Click your handle (e.g., @cosmic-fox-4271) in the header to copy it. This is your personal space identifier — your data is private and tied to your account.' },
      { title: 'Clear all data', body: 'Click "Clear all" to permanently delete all your variants from the database. This cannot be undone, but you can always re-upload your files.' },
    ],
  },
];

function TutorialCard({ tutorial, index }) {
  const [open, setOpen] = useState(index === 0);
  return (
    <motion.div
      variants={item}
      className="overflow-hidden rounded-2xl border bg-card shadow-sm"
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-muted/40"
        aria-expanded={open}
      >
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tutorial.bg} ${tutorial.color}`}>
          <tutorial.icon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-tight sm:text-base">{tutorial.question}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{tutorial.subtitle}</p>
        </div>
        <ChevronDown size={18} className={`shrink-0 text-muted-foreground transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="border-t bg-muted/20"
        >
          <ol className="space-y-0">
            {tutorial.steps.map((step, i) => (
              <li key={i} className="flex gap-3 border-b border-border/30 px-4 py-3 last:border-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-tight">{step.title}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </motion.div>
      )}
    </motion.div>
  );
}

export default function TutorialGuide() {
  return (
    <motion.div variants={item} className="space-y-3">
      {TUTORIALS.map((t, i) => (
        <TutorialCard key={t.question} tutorial={t} index={i} />
      ))}
    </motion.div>
  );
}
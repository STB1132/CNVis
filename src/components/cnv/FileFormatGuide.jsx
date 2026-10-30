import { useState } from 'react';
import { ChevronDown, FileText, Database, Table } from 'lucide-react';

const FORMATS = [
  {
    id: 'txt',
    name: 'TXT / TSV',
    icon: Table,
    description: 'Tab-separated or comma-separated text file. The most flexible format — extra columns are kept as annotations.',
    required: ['chr', 'start', 'end'],
    optional: ['patient_id', 'variant_id', 'variant_class', 'phenotype', '+ any extra columns'],
    example: `chr	start	end	variant_class	patient_id	phenotype
1	1200000	3500000	deletion	P001	autism
7	5567000	5582000	duplication	P002	ID
15	23000000	25100000	cnv	P003	schizophrenia`,
    note: 'Chromosome can be written as "1", "chr1", "Chr1" — all accepted. start and end are in base pairs (e.g. 155799529).'
  },
  {
    id: 'bed',
    name: 'BED',
    icon: Database,
    description: 'Standard UCSC BED format. At least 3 columns required; an optional 4th column becomes the label.',
    required: ['chrom', 'chromStart', 'chromEnd'],
    optional: ['name (label)', 'score', 'strand'],
    example: `1	1200000	3500000	del_1p36
7	5567000	5582000	dup_7q11
15	23000000	25100000	cnv_15q`,
    note: 'BED uses 0-based start coordinates. Chromosomes can be "1" or "chr1".'
  },
  {
    id: 'vcf',
    name: 'VCF',
    icon: FileText,
    description: 'Variant Call Format with SVTYPE or CNV info in the INFO field. Header lines (starting with ##) are skipped automatically.',
    required: ['#CHROM', 'POS', 'ID', 'REF', 'ALT', 'QUAL', 'FILTER', 'INFO'],
    optional: ['SVTYPE in INFO (DEL/DUP/CNV)'],
    example: `#CHROM	POS	ID	REF	ALT	QUAL	FILTER	INFO
1	1200000	variant1	C	<DEL>	.	PASS	SVTYPE=DEL;END=3500000
7	5567000	variant2	C	<DUP>	.	PASS	SVTYPE=DUP;END=5582000`,
    note: 'CNV type is inferred from SVTYPE (DEL→deletion, DUP→duplication). The END field defines the variant end position.'
  }
];

export default function FileFormatGuide() {
  const [open, setOpen] = useState('txt');

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-muted-foreground">Supported formats — click to see examples:</p>
      {FORMATS.map(fmt => {
        const isOpen = open === fmt.id;
        const Icon = fmt.icon;
        return (
          <div key={fmt.id} className="overflow-hidden rounded-lg border border-border/60">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : fmt.id)}
              className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition hover:bg-muted/50"
            >
              <Icon size={14} className="shrink-0 text-primary" />
              <span className="shrink-0 text-[11px] font-semibold">{fmt.name}</span>
              <span className="ml-1 text-[10px] leading-tight text-muted-foreground">{fmt.description}</span>
              <ChevronDown size={13} className={`ml-auto shrink-0 transition-transform ${isOpen ? '' : '-rotate-90'}`} />
            </button>
            {isOpen && (
              <div className="space-y-2 border-t bg-muted/20 px-2.5 py-2">
                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Required:</span>
                  {fmt.required.map(c => <span key={c} className="font-mono text-[9px] text-foreground">{c}</span>)}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Optional:</span>
                  {fmt.optional.map(c => <span key={c} className="font-mono text-[9px] text-muted-foreground">{c}</span>)}
                </div>
                <pre className="overflow-x-auto rounded-md bg-background p-2 font-mono text-[9px] leading-relaxed text-foreground/90">{fmt.example}</pre>
                <p className="text-[9px] leading-relaxed text-muted-foreground">{fmt.note}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
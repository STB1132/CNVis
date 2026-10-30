import { useState } from 'react';
import { ChevronDown, FileText, Database, Table } from 'lucide-react';

const FORMATS = [
  {
    id: 'txt',
    name: 'TXT / TSV',
    icon: Table,
    tagline: 'Most flexible',
    description: 'Tab or comma-separated text. Extra columns are automatically kept as annotations, so you can include patient IDs, phenotypes, or anything else alongside your coordinates.',
    required: ['chr', 'start', 'end'],
    optional: ['patient_id', 'variant_class', 'phenotype', '…any extra column'],
    example: `chr	start	end	variant_class	patient_id	phenotype
1	1200000	3500000	deletion	P001	autism
7	5567000	5582000	duplication	P002	ID
15	23000000	25100000	cnv	P003	schizophrenia`,
    note: 'Chromosome can be "1", "chr1", or "Chr1" — all accepted. Coordinates are in base pairs.'
  },
  {
    id: 'bed',
    name: 'BED',
    icon: Database,
    tagline: 'UCSC standard',
    description: 'Standard UCSC BED format. The optional 4th column becomes the variant label.',
    required: ['chrom', 'chromStart', 'chromEnd'],
    optional: ['name (label)', 'score', 'strand'],
    example: `1	1200000	3500000	del_1p36
7	5567000	5582000	dup_7q11
15	23000000	25100000	cnv_15q`,
    note: 'BED uses 0-based start coordinates.'
  },
  {
    id: 'vcf',
    name: 'VCF',
    icon: FileText,
    tagline: 'Variant Call Format',
    description: 'Standard VCF with SVTYPE or CNV info in the INFO field. Header lines (##) are skipped automatically.',
    required: ['#CHROM', 'POS', 'ID', 'REF', 'ALT', 'QUAL', 'FILTER', 'INFO'],
    optional: ['SVTYPE in INFO (DEL / DUP / CNV)'],
    example: `#CHROM	POS	ID	REF	ALT	QUAL	FILTER	INFO
1	1200000	variant1	C	<DEL>	.	PASS	SVTYPE=DEL;END=3500000
7	5567000	variant2	C	<DUP>	.	PASS	SVTYPE=DUP;END=5582000`,
    note: 'CNV type is inferred from SVTYPE (DEL → deletion, DUP → duplication). END sets the variant end position.'
  }
];

function ColumnList({ label, columns, muted }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
      {columns.map((c, i) => (
        <span key={c} className="font-mono text-[10px] text-foreground/80">
          {c}{i < columns.length - 1 && <span className="text-muted-foreground/50"> ·</span>}
        </span>
      ))}
    </div>
  );
}

export default function FileFormatGuide() {
  const [open, setOpen] = useState('txt');

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-muted-foreground">Supported formats — tap to expand:</p>
      {FORMATS.map(fmt => {
        const isOpen = open === fmt.id;
        const Icon = fmt.icon;
        return (
          <div key={fmt.id} className="overflow-hidden rounded-lg border border-border/60">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : fmt.id)}
              className="flex w-full items-center gap-2 px-2.5 py-2 text-left transition hover:bg-muted/50"
            >
              <Icon size={14} className="shrink-0 text-primary" />
              <span className="text-[11px] font-semibold">{fmt.name}</span>
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">{fmt.tagline}</span>
              <ChevronDown size={13} className={`ml-auto shrink-0 text-muted-foreground transition-transform ${isOpen ? '' : '-rotate-90'}`} />
            </button>
            {isOpen && (
              <div className="space-y-2.5 border-t bg-muted/20 px-2.5 py-2.5">
                <p className="text-[10px] leading-relaxed text-foreground/80">{fmt.description}</p>
                <div className="space-y-1">
                  <ColumnList label="Required:" columns={fmt.required} />
                  <ColumnList label="Optional:" columns={fmt.optional} muted />
                </div>
                <pre className="overflow-x-auto rounded-md bg-background p-2 font-mono text-[9px] leading-relaxed text-foreground/90">{fmt.example}</pre>
                <p className="text-[9px] leading-relaxed text-muted-foreground">ℹ {fmt.note}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
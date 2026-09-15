const cleanChr = (value) => String(value || '').replace(/^chr/i, '').toUpperCase();

const inferType = (text) => /dup|gain/i.test(text) ? 'duplication' : /del|loss/i.test(text) ? 'deletion' : 'cnv';

// Pattern definitions: canonical field -> list of accepted header patterns (lowercase substrings)
const FIELD_PATTERNS = {
  chr: ['chr', 'chromosome', 'chrom'],
  start: ['start', 'pos_start', 'pos_begin', 'begin', 'start_pos'],
  end: ['end', 'pos_end', 'stop', 'end_pos', 'pos_stop'],
  patient_id: ['patient_id', 'patient', 'patientid', 'sample', 'sample_id', 'case_id', 'subject', 'subject_id'],
  variant_id: ['variant_id', 'variantid', 'variant_name', 'vid', 'name'],
  variant_class: ['variant_class', 'variant_type', 'type', 'class', 'svtype', 'cnv_type', 'event_type'],
  phenotype: ['phenotype', 'pheno', 'trait', 'diagnosis', 'condition', 'disease'],
};

// Match a header to a canonical field via pattern search
function matchHeader(header) {
  const h = header.toLowerCase().trim().replace(/[\s\-]+/g, '_');
  // Exact match first
  for (const [field, patterns] of Object.entries(FIELD_PATTERNS)) {
    if (patterns.includes(h)) return field;
  }
  // Substring match
  for (const [field, patterns] of Object.entries(FIELD_PATTERNS)) {
    if (patterns.some(p => h === p || h.includes(p))) return field;
  }
  return null;
}

/**
 * Parses a generic tab/CSV/TXT/TSV file using pattern-based column detection.
 * Required: chr, start, end. Extra columns become annotations.
 */
export function parseGenericFile(text, filename) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) throw new Error('File is empty.');

  // Detect delimiter: tab, comma, semicolon, or whitespace
  const firstLine = lines[0];
  let delim = '\t';
  if (firstLine.includes('\t')) delim = '\t';
  else if (firstLine.includes(',')) delim = ',';
  else if (firstLine.includes(';')) delim = ';';
  else delim = /\s+/;

  const splitLine = (line) => delim instanceof RegExp ? line.trim().split(delim) : line.split(delim);
  const headers = splitLine(firstLine).map(h => h.trim().replace(/^["']|["']$/g, ''));

  // Build mapping: column index -> canonical field
  const colMap = {}; // canonical field -> column index
  const extraCols = []; // { name, idx }

  headers.forEach((header, idx) => {
    const field = matchHeader(header);
    if (field && !(field in colMap)) {
      colMap[field] = idx;
    } else {
      extraCols.push({ name: header || `column_${idx}`, idx });
    }
  });

  // Validate required fields
  const missing = [];
  if (!('chr' in colMap)) missing.push('chr');
  if (!('start' in colMap)) missing.push('start');
  if (!('end' in colMap)) missing.push('end');
  if (missing.length) {
    throw new Error(
      `Missing required column(s): ${missing.join(', ')}. ` +
      `Accepted column names: patient_id, variant_id, variant_class, chr, start, end, phenotype. ` +
      `Extra columns are kept as annotations.`
    );
  }

  // Detect if the first row is a header (contains non-numeric chr values)
  const firstDataRow = lines[1] ? splitLine(lines[1]) : [];
  const firstChrVal = firstDataRow[colMap.chr];
  const hasHeader = firstChrVal != null && isNaN(Number(firstChrVal.toString().replace(/^chr/i, '')));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const chrIdx = colMap.chr;
  const startIdx = colMap.start;
  const endIdx = colMap.end;
  const typeIdx = colMap.variant_class ?? null;
  const labelIdx = colMap.variant_id ?? null;
  const patientIdx = colMap.patient_id ?? null;
  const phenoIdx = colMap.phenotype ?? null;

  const variants = dataLines.map((line, index) => {
    const cols = splitLine(line).map(c => c.trim().replace(/^["']|["']$/g, ''));
    const chr = cleanChr(cols[chrIdx]);
    const start = Number(cols[startIdx]);
    const end = Number(cols[endIdx]);

    if (!/^(?:[1-9]|1\d|2[0-2]|X|Y)$/.test(chr) || !Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;

    const typeRaw = typeIdx != null ? cols[typeIdx] || '' : '';
    const label = labelIdx != null ? cols[labelIdx] : '';
    const patient = patientIdx != null ? cols[patientIdx] : '';
    const phenotype = phenoIdx != null ? cols[phenoIdx] : '';

    const annotations = {};
    if (patient) annotations.patient_id = patient;
    if (phenotype) annotations.phenotype = phenotype;
    extraCols.forEach(({ name, idx }) => {
      const val = cols[idx];
      if (val != null && val !== '') annotations[name] = val;
    });

    return {
      id: `${filename}-${index}`,
      chromosome: chr,
      start,
      end,
      type: inferType(`${typeRaw} ${label}`),
      label: label || `${chr}:${start}-${end}`,
      source: patient || filename,
      annotations
    };
  }).filter(Boolean);

  if (!variants.length) throw new Error('No valid rows found. Check that chr, start, and end columns contain valid values.');

  return variants;
}
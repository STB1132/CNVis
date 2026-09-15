import { base44 } from '@/api/base44Client';

const cleanChr = (value) => String(value || '').replace(/^chr/i, '').toUpperCase();

/**
 * Uses AI to detect column mapping in a generic tab/CSV/TXT file.
 * Returns a mapping like { chromosome: 0, start: 1, end: 2, type: 3, label: 4, ...extra }
 */
export async function detectColumnsWithAI(text, filename) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const sample = lines.slice(0, 15).join('\n');

  const prompt = `You are analyzing a genomic data file. Here are the first 15 lines of a file named "${filename}":

\`\`\`
${sample}
\`\`\`

Identify which column index (0-based) corresponds to each of these fields, if present:
- chromosome: the chromosome number/letter (e.g. 1, 2, X, Y, chr1)
- start: the start genomic coordinate (integer)
- end: the end genomic coordinate (integer)
- type: the variant type (e.g. deletion, duplication, gain, loss, CNV)
- label: a name or identifier for the variant (e.g. gene name, variant ID)

Also identify any additional annotation columns and give them a short descriptive name.

Return a JSON object where keys are field names and values are 0-based column indices. Only include fields you can identify. For extra annotation columns, use snake_case names. Example: {"chromosome": 0, "start": 1, "end": 2, "type": 3, "label": 4, "copy_number": 5}`;

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: {
      type: 'object',
      properties: {
        mapping: {
          type: 'object',
          description: 'Field name to 0-based column index',
          additionalProperties: { type: 'integer' }
        }
      },
      required: ['mapping']
    }
  });

  return result.mapping || result;
}

const inferType = (text) => /dup|gain/i.test(text) ? 'duplication' : /del|loss/i.test(text) ? 'deletion' : 'cnv';

/**
 * Parses a generic tab/CSV/TXT file using an AI-detected column mapping.
 */
export async function parseGenericFile(text, filename) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) throw new Error('File is empty.');

  // Detect delimiter: tab, comma, or whitespace
  const firstLine = lines[0];
  const delim = firstLine.includes('\t') ? '\t' : firstLine.includes(',') ? ',' : /\s+/;

  // Try AI detection
  let mapping;
  try {
    mapping = await detectColumnsWithAI(text, filename);
  } catch (e) {
    throw new Error('Could not analyze file columns. Try a VCF or BED file instead.');
  }

  if (!mapping || (!mapping.chromosome && mapping.chromosome !== 0) || (!mapping.start && mapping.start !== 0)) {
    throw new Error('Could not identify chromosome and position columns. Try a VCF or BED file instead.');
  }

  // Detect if there's a header row
  const firstRow = lines[0].split(delim);
  const hasHeader = isNaN(Number(firstRow[mapping.chromosome]));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const chrIdx = mapping.chromosome;
  const startIdx = mapping.start;
  const endIdx = mapping.end ?? mapping.start;
  const typeIdx = mapping.type;
  const labelIdx = mapping.label;

  // Collect extra annotation fields
  const extraFields = Object.entries(mapping)
    .filter(([k]) => !['chromosome', 'start', 'end', 'type', 'label'].includes(k))
    .map(([name, idx]) => ({ name, idx }));

  const variants = dataLines.map((line, index) => {
    const cols = line.split(delim).map(c => c.trim());
    const chr = cleanChr(cols[chrIdx]);
    const start = Number(cols[startIdx]);
    const end = Number(cols[endIdx] ?? cols[startIdx]);

    if (!/^(?:[1-9]|1\d|2[0-2]|X|Y)$/.test(chr) || !Number.isFinite(start) || !Number.isFinite(end)) return null;

    const typeRaw = typeIdx != null ? cols[typeIdx] || '' : '';
    const label = labelIdx != null ? cols[labelIdx] : '';

    const annotations = {};
    extraFields.forEach(({ name, idx }) => {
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
      source: filename,
      annotations
    };
  }).filter(Boolean);

  if (!variants.length) throw new Error('No valid rows found. Check that the file has chromosome, start, and end columns.');

  return variants;
}
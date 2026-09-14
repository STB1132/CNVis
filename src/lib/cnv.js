export const GENOMES = {
  GRCh38: [248956422,242193529,198295559,190214555,181538259,170805979,159345973,145138636,138394717,133797422,135086622,133275309,114364328,107043718,101991189,90338345,83257441,80373285,58617616,64444167,46709983,50818468,156040895,57227415],
  GRCh37: [249250621,243199373,198022430,191154276,180915260,171115067,159138663,146364022,141213431,135534747,135006516,133851895,115169878,107349540,102531392,90354753,81195210,78077248,59128983,63025520,48129895,51304566,155270560,59373566]
};

const cleanChr = (value) => String(value || '').replace(/^chr/i, '').toUpperCase();

export function exportVariantsToCsv(variants, filename = 'cnv_variants.csv') {
  const headers = ['Chromosome', 'Start', 'End', 'Type', 'Label', 'Source', 'Genome', 'Length_bp', 'Annotations'];
  const rows = variants.map(v => {
    const ann = typeof v.annotations === 'string' ? v.annotations : JSON.stringify(v.annotations || {});
    const length = (v.end || 0) - (v.start || 0);
    return [v.chromosome || '', v.start || '', v.end || '', v.type || '', v.label || '', v.source || '', v.genome || 'GRCh38', length, ann];
  });
  const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};
const inferType = (text) => /dup|gain/i.test(text) ? 'duplication' : /del|loss/i.test(text) ? 'deletion' : 'cnv';
const infoObject = (info = '') => Object.fromEntries(info.split(';').filter(Boolean).map(item => {
  const [key, ...value] = item.split('=');
  return [key, value.join('=') || 'true'];
}));

export function parseCnvFile(text, filename) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() && !line.startsWith('##'));
  // Detect compact notation (chr:start-end,...) and delegate
  const firstData = lines.find(l => !l.startsWith('#')) || '';
  if (/^\s*chr?[0-9XY]+:/i.test(firstData)) {
    return parseCompactInput(text);
  }
  const isVcf = filename.toLowerCase().endsWith('.vcf') || lines.some(line => line.startsWith('#CHROM'));
  const dataLines = lines.filter(line => !line.startsWith('#'));
  const variants = dataLines.map((line, index) => {
    const columns = line.trim().split(filename.toLowerCase().endsWith('.txt') ? /[\t, ]+/ : /\t+/);
    if (isVcf) {
      const [chrom, pos, id, ref, alt, qual, filter, info] = columns;
      const details = infoObject(info);
      return { id: `${filename}-${index}`, chromosome: cleanChr(chrom), start: Number(pos), end: Number(details.END || pos), type: inferType(`${details.SVTYPE || ''} ${alt}`), label: id !== '.' ? id : details.GENE || details.SYMBOL || 'Unnamed variant', source: filename, annotations: {...details, REF: ref, ALT: alt, QUAL: qual, FILTER: filter} };
    }
    const [chrom, start, end, label = 'Unnamed variant', ...rest] = columns;
    const annotation = rest.join(' ');
    return { id: `${filename}-${index}`, chromosome: cleanChr(chrom), start: Number(start), end: Number(end), type: inferType(`${label} ${annotation}`), label, source: filename, annotations: annotation ? {Annotation: annotation} : {} };
  }).filter(v => /^(?:[1-9]|1\d|2[0-2]|X|Y)$/.test(v.chromosome) && Number.isFinite(v.start) && Number.isFinite(v.end) && v.end >= v.start);
  if (!variants.length) throw new Error('No valid CNV rows were found. Check chromosome, start, and end columns.');
  return variants;
}

export function parseCompactInput(text) {
  const lines = String(text).split(/\n|;/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Enter at least one region, e.g. chr1:1000000-2500000,deletion,ALK');
  const rows = [];
  lines.forEach((line, idx) => {
    const colon = line.indexOf(':');
    if (colon < 0) throw new Error(`Line ${idx+1}: use chr:start-end,type,...`);
    const chr = cleanChr(line.slice(0, colon));
    const parts = line.slice(colon+1).split(',').map(s => s.trim());
    const range = parts.shift() || '';
    const typeRaw = parts.shift() || '';
    const [startStr, endStr] = range.split('-');
    const start = Number(startStr); const end = Number(endStr);
    if (!/^(?:[1-9]|1\d|2[0-2]|X|Y)$/.test(chr)) throw new Error(`Line ${idx+1}: invalid chromosome "${line.slice(0, colon)}"`);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) throw new Error(`Line ${idx+1}: invalid range "${range}"`);
    const annotations = parts.filter(Boolean);
    rows.push({ id: `compact-${Date.now()}-${idx}`, chromosome: chr, start, end, type: inferType(typeRaw), label: annotations[0] || `${chr}:${start}-${end}`, source: 'Manual entry', annotations: annotations.length ? annotations.length === 1 ? {Annotation: annotations[0]} : Object.fromEntries(annotations.map((a, i) => [`Note ${i+1}`, a])) : {} });
  });
  return rows;
}

export function parseTrackInput(text) {
  const lines = String(text).split(/\n|;/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Enter at least one feature, e.g. chr7:55000000-55800000,EGFR');
  const items = [];
  lines.forEach((line, idx) => {
    const colon = line.indexOf(':');
    if (colon < 0) throw new Error(`Line ${idx+1}: use chr:start-end,label`);
    const chr = cleanChr(line.slice(0, colon));
    const rest = line.slice(colon+1).split(',').map(s => s.trim());
    const range = rest.shift() || '';
    const label = rest.join(' ').trim();
    const [startStr, endStr] = range.split('-');
    const start = Number(startStr); const end = Number(endStr);
    if (!/^(?:[1-9]|1\d|2[0-2]|X|Y)$/.test(chr)) throw new Error(`Line ${idx+1}: invalid chromosome "${line.slice(0, colon)}"`);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) throw new Error(`Line ${idx+1}: invalid range "${range}"`);
    items.push({ id: `feat-${Date.now()}-${idx}`, chromosome: chr, start, end, label: label || `${chr}:${start}-${end}` });
  });
  return items;
}

export function parsePosition(spec) {
  const m = String(spec).match(/^\s*chr?([0-9]{1,2}|X|Y)\s*:\s*([\d,]+)\s*-\s*([\d,]+)\s*$/i);
  if (!m) throw new Error('Use chr:start-end, e.g. chr7:155799529-155812871');
  const chr = cleanChr(m[1]);
  const start = Number(m[2].replace(/,/g, '')); const end = Number(m[3].replace(/,/g, ''));
  if (!/^(?:[1-9]|1\d|2[0-2]|X|Y)$/.test(chr)) throw new Error('Invalid chromosome');
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) throw new Error('Invalid range');
  return { chromosome: chr, start, end };
}

export const formatPosition = (value) => new Intl.NumberFormat('en-US').format(value);

import cytoband38 from '@/data/cytoband_GRCh38.json';
import cytoband37 from '@/data/cytoband_GRCh37.json';

export function parseCytoband(spec, genome = 'GRCh38') {
  const data = genome === 'GRCh37' ? cytoband37 : cytoband38;
  const m = String(spec).trim().match(/^chr?([0-9]{1,2}|X|Y)([pq]\d+(?:\.\d+)?)(?:[-–]([pq]\d+(?:\.\d+)?))?$/i);
  if (!m) return null;
  const chr = cleanChr(m[1]);
  const bands = data[chr] || data[m[1]];
  if (!bands) return null;
  const startName = m[2].toLowerCase();
  const endName = (m[3] || m[2]).toLowerCase();
  let startCoord = null, endCoord = null;
  for (const [bStart, bEnd, bName] of bands) {
    const ln = bName.toLowerCase();
    if (startCoord === null && (ln === startName || ln.startsWith(startName))) startCoord = bStart;
    if (endCoord === null && (ln === endName || ln.startsWith(endName))) endCoord = bEnd;
  }
  if (startCoord === null || endCoord === null) return null;
  return { chromosome: chr, start: Math.min(startCoord, endCoord), end: Math.max(startCoord, endCoord) };
}
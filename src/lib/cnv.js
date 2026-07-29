export const GENOMES = {
  GRCh38: [248956422,242193529,198295559,190214555,181538259,170805979,159345973,145138636,138394717,133797422,135086622,133275309,114364328,107043718,101991189,90338345,83257441,80373285,58617616,64444167,46709983,50818468,156040895,57227415],
  GRCh37: [249250621,243199373,198022430,191154276,180915260,171115067,159138663,146364022,141213431,135534747,135006516,133851895,115169878,107349540,102531392,90354753,81195210,78077248,59128983,63025520,48129895,51304566,155270560,59373566]
};

const cleanChr = (value) => String(value || '').replace(/^chr/i, '').toUpperCase();
const inferType = (text) => /dup|gain/i.test(text) ? 'duplication' : /del|loss/i.test(text) ? 'deletion' : 'cnv';
const infoObject = (info = '') => Object.fromEntries(info.split(';').filter(Boolean).map(item => {
  const [key, ...value] = item.split('=');
  return [key, value.join('=') || 'true'];
}));

export function parseCnvFile(text, filename) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() && !line.startsWith('##'));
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

export const formatPosition = (value) => new Intl.NumberFormat('en-US').format(value);
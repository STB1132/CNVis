/**
 * Invoca el endpoint VEP de Ensembl REST API para anotar CNVs.
 * Los CNVs se formatean como variantes estructurales en formato VCF (SVTYPE + END).
 */

const SERVERS = {
  GRCh38: 'https://rest.ensembl.org',
  GRCh37: 'https://grch37.rest.ensembl.org',
};

const SVTYPE_MAP = {
  deletion: 'DEL',
  duplication: 'DUP',
  cnv: 'CNV',
};

/**
 * @typedef {Object} CNV
 * @property {string} chromosome
 * @property {number} start
 * @property {number} end
 * @property {string} type - 'deletion' | 'duplication' | 'cnv'
 * @property {string} [genome] - 'GRCh38' | 'GRCh37'
 */

/**
 * Llama al endpoint VEP de Ensembl para un CNV.
 * @param {CNV} cnv
 * @returns {Promise<Array>} array de consecuencias VEP
 */
export async function annotateCNVWithVEP(cnv) {
  const genome = cnv.genome || 'GRCh38';
  const server = SERVERS[genome] || SERVERS.GRCh38;
  const svtype = SVTYPE_MAP[cnv.type] || 'CNV';

  // VCF-like format: CHROM POS ID REF ALT QUAL FILTER INFO
  // For SVs: ALT = <SVTYPE>, INFO contains SVTYPE and END
  const variant = `${cnv.chromosome} ${cnv.start} . T <${svtype}> . . SVTYPE=${svtype};END=${cnv.end}`;

  const response = await fetch(`${server}/vep/human/region`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ variants: [variant] }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`VEP API error ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  // The API returns an array of result objects, one per variant
  return Array.isArray(data) ? data : [data];
}
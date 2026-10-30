/**
 * Annota CNVs usando el endpoint VEP GET de Ensembl REST API.
 * Formato: GET /vep/human/region/CHR:START-END:1/SVTYPE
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
 * Llama al endpoint VEP de Ensembl para un CNV.
 * @param {Object} cnv - { chromosome, start, end, type, genome }
 * @returns {Promise<Array>} array de consecuencias VEP
 */
export function buildVepUrl(cnv) {
  const genome = cnv.genome || 'GRCh38';
  const server = SERVERS[genome] || SERVERS.GRCh38;
  const svtype = SVTYPE_MAP[cnv.type] || 'CNV';
  const region = `${cnv.chromosome}:${cnv.start}-${cnv.end}:1`;
  return `${server}/vep/human/region/${region}/${svtype}?content-type=application/json`;
}

export async function annotateCNVWithVEP(cnv) {
  const url = buildVepUrl(cnv);

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`VEP API error ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [data];
}
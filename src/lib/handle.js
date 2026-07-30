const ADJ = ['curious', 'velvet', 'silent', 'cosmic', 'lucky', 'loyal', 'misty', 'fuzzy', 'clever', 'sunny', 'noble', 'secret', 'tiny', 'mighty', 'jolly', 'witty', 'brisk', 'calm', 'frosty', 'liquid', 'golden', 'hidden', 'rapid', 'stellar'];
const NOUN = ['fox', 'otter', 'lynx', 'raven', 'ibex', 'panda', 'falcon', 'koala', 'narwhal', 'quokka', 'lemur', 'gecko', 'mantis', 'bison', 'tapir', 'okapi', 'axolotl', 'caracal', 'vicuna', 'murres'];
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export function generateHandle() {
  return `${pick(ADJ)}-${pick(NOUN)}-${Math.floor(Math.random() * 9000) + 1000}`;
}
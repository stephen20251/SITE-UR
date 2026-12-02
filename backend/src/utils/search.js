// Recherche tolérante : accents, majuscules et espaces ignorés, mots dans n'importe
// quel ordre, et correspondance approchée pour les fautes de frappe.
// (La base est en utf8mb4_unicode_ci : « reference » trouve déjà « Référence ».)

const STOP_WORDS = new Set([
  'de', 'du', 'des', 'la', 'le', 'les', 'et', 'en', 'un', 'une', 'au', 'aux', 'l', 'd', 'a', 'pour', 'sur', 'avec',
  'the', 'of', 'and', 'in', 'to', 'for',
  // Mots trop généraux dans un catalogue de cours
  'cours', 'formation', 'formations', 'course', 'courses',
]);

// Mots du nom de l'université : ils ne servent pas à trouver un cours.
const NAME_WORDS = new Set(['universite', 'university', 'univ', 'ur', 'univreference']);
const NAME_TARGETS = ['reference', 'references'];

export const normalizeText = (s) => String(s ?? '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// Fautes tolérées selon la longueur du mot : aucune jusqu'à 3 lettres, 1 jusqu'à 5, 2 au-delà.
const maxTypos = (w) => (w.length <= 3 ? 0 : w.length <= 5 ? 1 : 2);

export function closeEnough(word, token) {
  if (token === word) return true;
  if (word.length >= 4 && token.startsWith(word)) return true;
  const max = maxTypos(word);
  return max > 0 && Math.abs(token.length - word.length) <= max && levenshtein(word, token) <= max;
}

const isNameWord = (w) => NAME_WORDS.has(w) || NAME_TARGETS.some((t) => closeEnough(w, t));

// Découpe une recherche en mots utiles. nameOnly : la recherche ne contenait que le nom
// de l'université (« université de referance ») — on montre alors tout le catalogue.
export function searchTerms(q) {
  const all = normalizeText(q).split(' ').filter(Boolean);
  const words = all.filter((w) => !STOP_WORDS.has(w));
  const useful = words.filter((w) => !isNameWord(w));
  return { words: useful, nameOnly: useful.length === 0 && words.length > 0, raw: String(q ?? '').trim().replace(/\s+/g, ' ') };
}

// Condition Prisma : chaque mot doit apparaître dans l'un des champs.
export function wordsWhere(words, fields) {
  return words.map((w) => ({ OR: fields.map((f) => ({ [f]: { contains: w } })) }));
}

// Classement approché : nombre de mots retrouvés (avec fautes) dans le texte.
export function fuzzyScore(words, text) {
  const tokens = [...new Set(normalizeText(text).split(' ').filter(Boolean))];
  let hits = 0;
  for (const w of words) if (tokens.some((t) => closeEnough(w, t))) hits++;
  return hits;
}

// Recherche corrigée proposée à l'utilisateur (« informatque » → « informatique »).
export function suggestQuery(words, texts) {
  const vocab = new Set();
  for (const t of texts) for (const tok of normalizeText(t).split(' ')) if (tok.length > 2) vocab.add(tok);
  let changed = false;
  const fixed = words.map((w) => {
    if (vocab.has(w)) return w;
    let best = null; let bestD = Infinity;
    for (const tok of vocab) {
      if (!closeEnough(w, tok)) continue;
      const d = levenshtein(w, tok);
      if (d < bestD) { best = tok; bestD = d; }
    }
    if (best) { changed = true; return best; }
    return w;
  });
  return changed ? fixed.join(' ') : null;
}

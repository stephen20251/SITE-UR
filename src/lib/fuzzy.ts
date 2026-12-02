// Recherche interne tolérante (même logique que l'API) : accents, majuscules et
// espaces ignorés, fautes de frappe reconnues.

export const normalizeText = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();

export function levenshtein(a: string, b: string): number {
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

const closeTo = (word: string, target: string) =>
  word === target || (word.length >= 5 && levenshtein(word, target) <= 2);

// La recherche désigne-t-elle l'université elle-même ? (« université de referance »,
// « University Référence », « univreference »…)
export function isUniversityQuery(q: string): boolean {
  const words = normalizeText(q).split(" ").filter(Boolean);
  return words.some((w) => w === "univreference" || closeTo(w, "reference") || closeTo(w, "references"));
}

// Référencement : titre, description, adresse canonique et aperçu de partage
// (Facebook, WhatsApp) propres à chaque page publique.
export const SITE_URL = "https://univreference.com";
export const SITE_NAME = "Université Références";
export const SHARE_IMAGE = `${SITE_URL}/images/partage.jpg`;

// Noms sous lesquels l'établissement est recherché (avec et sans accents, en français
// et en anglais) : déclarés dans les données structurées pour que Google les rattache
// tous au même établissement et au site officiel.
export const NAME_VARIANTS = [
  "University Référence", "University Reference", "University Références",
  "Université Référence", "Université de Référence", "Université Reference", "Universite de Reference",
  "Référence Université", "Références Université", "Univ Référence",
  "Université Références Madagascar", "University Reference Madagascar", "UR Antananarivo", "univreference",
];

type Meta = Record<string, string>;

export function pageSeo(opts: {
  path: string;
  title: string;
  description: string;
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
}): { meta: Meta[]; links: { rel: string; href: string }[] } {
  const url = `${SITE_URL}${opts.path}`;
  const image = opts.image || SHARE_IMAGE;
  const meta: Meta[] = [
    { title: opts.title },
    { name: "description", content: opts.description },
    { property: "og:title", content: opts.title },
    { property: "og:description", content: opts.description },
    { property: "og:url", content: url },
    { property: "og:type", content: opts.type ?? "website" },
    { property: "og:image", content: image },
    { name: "twitter:title", content: opts.title },
    { name: "twitter:description", content: opts.description },
    { name: "twitter:image", content: image },
  ];
  if (opts.noindex) meta.push({ name: "robots", content: "noindex, follow" });
  return { meta, links: opts.noindex ? [] : [{ rel: "canonical", href: url }] };
}

// Texte brut d'un contenu (HTML ou Markdown léger) pour une description de 160 caractères.
export function plainExcerpt(text: string | null | undefined, max = 160): string {
  const s = (text ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`[\]()!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : s;
}

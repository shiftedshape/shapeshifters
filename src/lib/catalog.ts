import { getCollection, type CollectionEntry } from 'astro:content';

export type Product = CollectionEntry<'products'>;

export * from './structure';
import { categories, sections, typesIn, isCategoryLive, type CategoryKey, type SectionKey } from './structure';

export async function getProducts(filter?: (p: Product) => boolean) {
  const all = await getCollection('products');
  return all
    .filter((p) => isCategoryLive(p.data.category))
    .filter((p) => (filter ? filter(p) : true))
    .sort(
      (a, b) =>
        Number(a.data.comingSoon) - Number(b.data.comingSoon) ||
        a.data.order - b.data.order ||
        a.data.title.localeCompare(b.data.title),
    );
}

/** "Free", "€9", "From €9" or "Soon"; a missing price shows as a dash so it is easy to spot. */
export function priceLabel(p: Product) {
  if (p.data.comingSoon) return 'Soon';
  if (p.data.free) return 'Free';
  const prices = p.data.licenses
    .map((l) => l.price)
    .filter((n): n is number => typeof n === 'number');
  if (!prices.length) return '€ –';
  const min = Math.min(...prices);
  return prices.length > 1 && new Set(prices).size > 1 ? `From ${euro(min)}` : euro(min);
}

export function euro(n: number | null | undefined) {
  if (n === null || n === undefined) return '€ –';
  if (n === 0) return 'Free';
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
}

export const sectionOf = (p: Product) => categories[p.data.category].section as SectionKey;

/** One word for what a product is, for the badge on its card. */
export function kindOf(p: Product) {
  if (p.data.free || p.id === 'texture-bundle') return 'Bundle';
  if (p.data.category === 'effects') return 'Script';
  if (p.data.category === 'textures') return 'Texture';
  if (p.data.category === 'brushes') return 'Brush';
  return { graphics: 'Template', templates: 'Template', mockups: 'Mockup', web: 'Web' }[sectionOf(p)];
}

/** How many products each type has; the menu marks empty types as "Soon". */
export async function typeCounts() {
  const counts = {} as Record<CategoryKey, number>;
  for (const k of Object.keys(categories) as CategoryKey[]) counts[k] = 0;
  for (const p of await getProducts()) counts[p.data.category]++;
  return counts;
}

/** Tabs for a section page: "All graphics", then each type ("Soon" when it has no products yet). */
export async function sectionTabs(section: SectionKey) {
  const counts = await typeCounts();
  return [
    { key: 'all', label: sections[section].all, href: `/${section}/` },
    ...typesIn(section).map((k) => ({ key: k, label: categories[k].nav, href: `/${section}/${k}/`, soon: counts[k] === 0 })),
  ];
}

/** Tabs on the shop page. */
export const shopTabs = [
  { key: 'all', label: 'Everything', href: '/shop/' },
  { key: 'mockups', label: 'Mockups', href: '/mockups/' },
  { key: 'effects', label: 'Scripts', href: '/graphics/effects/' },
  { key: 'textures', label: 'Textures', href: '/graphics/textures/' },
  { key: 'templates', label: 'Templates', href: '/templates/' },
];

/** What the search looks through. */
export const searchText = (p: Product) =>
  [p.data.title, p.data.tagline, p.data.summary, p.data.excerpt, categories[p.data.category].label, sections[sectionOf(p)].label, p.data.collection, p.data.free ? 'free' : '', p.id === 'texture-bundle' ? 'bundle' : '', p.data.comingSoon ? 'soon' : '']
    .join(' ')
    .toLowerCase();

/** A checkout link that really sells: test links from Polar's sandbox never reach the site. */
export const checkout = (url?: string) => (url && !url.includes('sandbox') ? url : undefined);

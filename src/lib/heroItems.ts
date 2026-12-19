// Items for the home hero (Stage Board, Orbit Ring, Canvas Drift or Shift Reel): your own Hero images and/or product covers with the badge label,
// file name and link used by the selection frame. Settings: Pages CMS → Site settings → Hero.
import { getCollection } from 'astro:content';
import site from '../data/site.json';
import { categories, isCategoryLive, type CategoryKey } from './structure';

export type HeroSelection = {
  enabled: boolean; labels: string[]; colors: string[]; labelSize: number; uppercase: boolean;
  showFile: boolean; showSize: boolean; handles: 'round' | 'box'; tangents: boolean; pivot: boolean; linkOnClick: boolean;
};

const SEL_DEFAULTS: HeroSelection = {
  enabled: true, labels: [], colors: ['#9B6BFF', '#5EF8B0'], labelSize: 13, uppercase: true,
  showFile: true, showSize: false, handles: 'round', tangents: false, pivot: false, linkOnClick: false,
};

/** Fill a settings object from site.json: missing, empty or wrongly typed values keep the default. */
export function settingsFrom<T extends Record<string, unknown>>(defaults: T, saved: Record<string, unknown> | undefined): T {
  const out: Record<string, unknown> = { ...defaults };
  for (const k of Object.keys(defaults)) {
    const v = saved?.[k], d = defaults[k];
    if (Array.isArray(d)) {
      if (Array.isArray(v)) {
        const list = v.map((x) => String(x ?? '').trim()).filter(Boolean);
        if (list.length || k === 'labels') out[k] = list;
      }
    } else if (typeof v === typeof d && v !== '' && !(typeof v === 'number' && Number.isNaN(v))) out[k] = v;
  }
  return out as T;
}

const s = site as Record<string, any>;
export const heroSettings = settingsFrom(
  { style: 'stage', grid: 'dots', gridSize: 48, gridOpacity: 0.045, gridMoves: false },
  s.hero,
);
// The selection settings used to live in heroReel; those still count where the new group is empty
export const heroSelection: HeroSelection = (() => {
  const legacy = s.heroReel ?? {};
  const sel = settingsFrom(SEL_DEFAULTS, { ...('labels' in legacy ? { labels: legacy.labels } : {}), ...(legacy.selection === false ? { enabled: false } : {}), ...(s.heroSelection ?? {}) });
  if (sel.handles !== 'box') sel.handles = 'round';
  sel.labelSize = Math.min(24, Math.max(9, sel.labelSize));
  return sel;
})();

// Extension shown after the file name, by product type
const EXT: Partial<Record<CategoryKey, string>> = {
  textures: 'jpg', brushes: 'afbrushes', icons: 'svg', webgl: 'js', framer: 'tsx', code: 'js', sites: 'html',
};

// Your own images for the hero carousel: Pages CMS → Site settings → Hero images.
// use: own = only these images, mix = these first, then the product covers, products = ignore the list.
type OwnImage = { image?: string; title?: string; label?: string; file?: string; link?: string };
const ownList = (): OwnImage[] => {
  const hi = s.heroImages ?? {};
  const list: OwnImage[] = Array.isArray(hi.items) ? hi.items : Array.isArray(hi) ? hi : [];
  return list.filter((it) => it && typeof it.image === 'string' && it.image.trim());
};
export const heroImageMode = (): 'own' | 'mix' | 'products' => {
  const use = s.heroImages?.use;
  if (use === 'products' || use === 'mix') return use;
  return ownList().length ? 'own' : 'products';
};

export async function heroItems() {
  const mode = heroImageMode();
  const own = mode === 'products' ? [] : ownImages();
  if (mode === 'own' && own.length) return own;
  return [...own, ...(await productItems(own.length))];
}

function ownImages() {
  const sel = heroSelection;
  return ownList().map((it, i) => {
    const src = it.image!.trim();
    const label = (it.label ?? '').trim() || (sel.labels.length ? sel.labels[i % sel.labels.length] : '');
    const li = sel.labels.length ? sel.labels.indexOf(label) : -1;
    const base = src.split('/').pop()?.split('?')[0] ?? '';
    return {
      src,
      title: (it.title ?? '').trim() || base,
      href: (it.link ?? '').trim(),
      label,
      color: sel.colors[(li >= 0 ? li : i) % sel.colors.length],
      file: (it.file ?? '').trim() || base,
    };
  });
}

async function productItems(offset = 0) {
  const sel = heroSelection;
  return (await getCollection('products'))
    .filter((p) => p.data.cover && isCategoryLive(p.data.category))
    .sort((a, b) => a.data.order - b.data.order)
    .map((p, n) => {
      const i = n + offset;
      const label = p.data.heroLabel || (sel.labels.length ? sel.labels[i % sel.labels.length] : categories[p.data.category].nav.split(/ & | /)[0]);
      // one colour per label, so every "Textures" badge has the same colour
      const li = sel.labels.length ? sel.labels.indexOf(label) : -1;
      const color = sel.colors[(li >= 0 ? li : i) % sel.colors.length];
      return {
        src: p.data.cover as string,
        title: p.data.title,
        href: `/products/${p.id}/`,
        label,
        color,
        file: p.data.heroFile || `${p.id}.${EXT[p.data.category] ?? 'af'}`,
      };
    });
}

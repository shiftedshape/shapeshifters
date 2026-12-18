// Items for the home hero (Stage Board, Orbit Ring, Canvas Drift or Shift Reel): product covers with the badge label,
// file name and link used by the selection frame. Settings: Pages CMS → Site settings → Hero.
import { getCollection } from 'astro:content';
import site from '../data/site.json';
import { categories, isCategoryLive, type CategoryKey } from './structure';

export type HeroSelection = {
  enabled: boolean; labels: string[]; colors: string[]; labelSize: number; uppercase: boolean;
  showFile: boolean; showSize: boolean; handles: 'round' | 'box'; tangents: boolean; pivot: boolean; linkOnClick: boolean;
};

const SEL_DEFAULTS: HeroSelection = {
  enabled: true, labels: [], colors: ['#9B6BFF', '#C6F432'], labelSize: 13, uppercase: true,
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

export async function heroItems() {
  const sel = heroSelection;
  return (await getCollection('products'))
    .filter((p) => p.data.cover && isCategoryLive(p.data.category))
    .sort((a, b) => a.data.order - b.data.order)
    .map((p, i) => {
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

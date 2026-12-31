// Small pictures for the menu (128 × 96), made from the effect a pack is named after, else its first effect, else the cover.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { getProducts, type Product } from '../../lib/catalog';

export const getStaticPaths = async () =>
  (await getProducts((p) => !p.data.comingSoon && !p.data.free && !!p.data.cover)).map((product) => ({ params: { id: product.id }, props: { product } }));

export const GET: APIRoute = async ({ props }) => {
  const { data } = props.product as Product;
  const effects = data.gallery.filter((g) => g.name);
  const src = (effects.find((g) => data.title.includes(g.name!)) ?? effects[0])?.image ?? data.cover!;
  const file = await sharp(`public${src}`).resize(128, 96, { fit: 'cover' }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(file), { headers: { 'Content-Type': 'image/webp' } });
};

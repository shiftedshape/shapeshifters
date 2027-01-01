// Small pictures for the menu (128 × 96). Which photo each category gets is set in structure.ts.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { menuPictures } from '../../lib/structure';

export const getStaticPaths = () => Object.entries(menuPictures).map(([type, src]) => ({ params: { type }, props: { src } }));

export const GET: APIRoute = async ({ props }) => {
  const file = await sharp(`public${props.src}`).resize(128, 96, { fit: 'cover' }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(file), { headers: { 'Content-Type': 'image/webp' } });
};

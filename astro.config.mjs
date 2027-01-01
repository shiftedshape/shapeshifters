// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://shapeshifters.supply',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !/\/(thanks|welcome|start)\//.test(page) })],
});

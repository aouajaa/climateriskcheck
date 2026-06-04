import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  output: 'server',
  adapter: cloudflare({
    mode: 'directory',
    functionPerRoute: false,
  }),
  integrations: [tailwind()],
  site: 'https://www.climateriskcheck.com',
  trailingSlash: 'never',
  vite: {
    ssr: {
      external: ['better-sqlite3', 'path', 'fs', 'crypto'],
    },
  },
});

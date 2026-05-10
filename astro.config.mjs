// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import db from '@astrojs/db';
import node from '@astrojs/node';

import tailwindcss from '@tailwindcss/vite';

// Astro DB requires a libSQL target for SSR builds unless you pass `astro build --remote`.
// Keep package.json scripts unchanged; set a sensible default here (overridable via env).
const wantsRemoteDb = process.argv.includes('--remote');
if (!wantsRemoteDb && !process.env.ASTRO_DATABASE_FILE) {
    process.env.ASTRO_DATABASE_FILE = 'file:./local.db';
}

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react(), db()],

  vite: {
    plugins: [tailwindcss()]
  }
});
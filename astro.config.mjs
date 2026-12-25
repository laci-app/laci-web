import { defineConfig } from 'astro/config';

// docs.html, bukan docs/index.html: Cloudflare menyajikannya langsung di /docs.
export default defineConfig({ site: 'https://laci.rynds.my.id', build: { format: 'file' }, devToolbar: { enabled: false } });

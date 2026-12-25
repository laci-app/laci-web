import { defineConfig } from 'astro/config';

// docs.html, bukan docs/index.html: Cloudflare menyajikannya langsung di /docs.
export default defineConfig({ build: { format: 'file' }, devToolbar: { enabled: false } });

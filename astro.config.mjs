// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://example.org',
  compressHTML: true, // säilyttää sanavälit
  trailingSlash: 'always',
  i18n: {
    // Englanninkielinen versio lisätään myöhemmin: lisää 'en' ja sivut kansioon src/pages/en/
    defaultLocale: 'fi',
    locales: ['fi'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap()],
  // Koneilla, joilla Windowsin Smart App Control estää sharp-kuvakirjaston, aseta NO_SHARP=1.
  // Tuotannossa (Cloudflare) kuvat optimoidaan normaalisti.
  ...(process.env.NO_SHARP ? { image: { service: passthroughImageService() } } : {}),
});

// Tekninen konfiguraatio ympäristömuuttujista (ks. .env.example ja README.md).
export const config = {
  gcal: {
    demo: import.meta.env.PUBLIC_GCAL_DEMO === 'true',
  },
  behold: {
    feedId: import.meta.env.PUBLIC_BEHOLD_FEED_ID ?? '',
  },
};

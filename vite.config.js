const path = require('node:path');
const { createReadStream, statSync } = require('node:fs');

const ROOT = __dirname;

// Directories served from the repository in dev and copied into dist/ at build.
const LEGACY_DIRS = ['shared', 'lessons', 'roadmaps', 'data', 'activities', 'templates', 'vendor', 'prototypes', 'teacher-guides'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8'
};

/**
 * In dev, Vite serves web/ and public/. The legacy app and its lesson decks
 * live at the repository root, so serve those directories as-is. In build the
 * copy-legacy script performs the equivalent copy.
 */
function serveLegacyAssets() {
  return {
    name: 'cosy-serve-legacy-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url || '').split('?')[0]);
        const first = url.split('/')[1];
        if (!LEGACY_DIRS.includes(first)) return next();
        const base = path.join(ROOT, first);
        const file = path.normalize(path.join(ROOT, url));
        if (file !== base && !file.startsWith(`${base}${path.sep}`)) return next();
        try {
          if (!statSync(file).isFile()) return next();
        } catch {
          return next();
        }
        res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    }
  };
}

module.exports = async () => {
  const react = (await import('@vitejs/plugin-react')).default;
  const tailwindcss = (await import('@tailwindcss/vite')).default;
  return {
    base: '/COSYplatform/',
    root: path.join(ROOT, 'web'),
    publicDir: path.join(ROOT, 'public'),
    plugins: [react(), tailwindcss(), serveLegacyAssets()],
    build: {
      outDir: path.join(ROOT, 'dist'),
      emptyOutDir: true,
      chunkSizeWarningLimit: 900
    },
    server: {
      port: 5173,
      allowedHosts: ['.prod-runtime.all-hands.dev'],
      fs: { allow: [ROOT] }
    }
  };
};

import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Vite plugin to handle No-Code Admin CMS file saving & template uploads
 * during `npm run dev` (so the website still builds as 100% static HTML on `npm run build`!)
 */
function undangantaCmsDevPlugin() {
  return {
    name: 'undanganta-cms-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/cms')) return next();

        const url = new URL(req.url, 'http://localhost');
        const action = url.searchParams.get('action') || 'status';
        const rootDir = process.cwd();
        const cmsJsonPath = path.join(rootDir, 'src', 'data', 'cms.json');
        const publicDataJsPath = path.join(rootDir, 'public', 'js', 'themes-data.js');
        const legacyDataJsPath = path.join(rootDir, 'js', 'themes-data.js');

        res.setHeader('Content-Type', 'application/json; charset=utf-8');

        if (action === 'status') {
          res.end(JSON.stringify({ ok: true, mode: 'astro-dev-server', writable: true }));
          return;
        }

        if (action === 'save' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', () => {
            try {
              const data = JSON.parse(body);
              const pretty = JSON.stringify(data, null, 2);
              fs.mkdirSync(path.dirname(cmsJsonPath), { recursive: true });
              fs.writeFileSync(cmsJsonPath, pretty, 'utf-8');

              const jsBanner =
                '/**\n * UNDANGANTA — FILE DATA UTAMA CMS (DIKELOLA OTOMATIS LEWAT /admin)\n */\n\nwindow.UNDANGANTA_CONFIG = ' +
                pretty +
                ';\n';

              fs.mkdirSync(path.dirname(publicDataJsPath), { recursive: true });
              fs.writeFileSync(publicDataJsPath, jsBanner, 'utf-8');
              if (fs.existsSync(path.dirname(legacyDataJsPath))) {
                fs.writeFileSync(legacyDataJsPath, jsBanner, 'utf-8');
              }

              res.end(JSON.stringify({ ok: true, message: 'Tersimpan ke src/data/cms.json & public/js/themes-data.js' }));
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }

        if (action === 'upload-json' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', () => {
            try {
              const payload = JSON.parse(body);
              const slug = String(payload.slug || 'tema-custom')
                .toLowerCase()
                .replace(/[^a-z0-9_-]+/g, '-');
              const targetDir = path.join(rootDir, 'public', 'templates', slug);
              const legacyDir = path.join(rootDir, 'templates', slug);
              fs.mkdirSync(targetDir, { recursive: true });
              fs.mkdirSync(legacyDir, { recursive: true });

              const out = { ok: true, slug };

              if (payload.thumbnailBase64 && payload.thumbnailName) {
                const ext = path.extname(payload.thumbnailName).toLowerCase() || '.jpg';
                const fileName = 'thumb' + ext;
                const base64Data = payload.thumbnailBase64.replace(/^data:[^;]+;base64,/, '');
                const buf = Buffer.from(base64Data, 'base64');
                fs.writeFileSync(path.join(targetDir, fileName), buf);
                fs.writeFileSync(path.join(legacyDir, fileName), buf);
                out.thumbnailUrl = `/templates/${slug}/${fileName}`;
              }

              if (payload.htmlContent) {
                fs.writeFileSync(path.join(targetDir, 'index.html'), payload.htmlContent, 'utf-8');
                fs.writeFileSync(path.join(legacyDir, 'index.html'), payload.htmlContent, 'utf-8');
                out.previewUrl = `/templates/${slug}/index.html`;
              }

              if (payload.musicBase64 && payload.musicName) {
                const ext = path.extname(payload.musicName).toLowerCase() || '.mp3';
                const fileName = 'music' + ext;
                const base64Data = payload.musicBase64.replace(/^data:[^;]+;base64,/, '');
                const buf = Buffer.from(base64Data, 'base64');
                fs.writeFileSync(path.join(targetDir, fileName), buf);
                fs.writeFileSync(path.join(legacyDir, fileName), buf);
                if (ext !== '.mp3') {
                  fs.writeFileSync(path.join(targetDir, 'music.mp3'), buf);
                  fs.writeFileSync(path.join(legacyDir, 'music.mp3'), buf);
                }
                out.musicUrl = `/templates/${slug}/${fileName}`;
              }

              res.end(JSON.stringify(out));
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }

        next();
      });
    }
  };
}

export default defineConfig({
  output: 'static',
  vite: {
    plugins: [tailwindcss(), undangantaCmsDevPlugin()]
  }
});

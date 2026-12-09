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
          res.end(JSON.stringify({ ok: true, mode: 'astro-dev-server', writable: true, authenticated: true, hasAdminPassword: false, hasGitHubToken: false }));
          return;
        }

        if (action === 'public' && req.method === 'GET') {
          try {
            const raw = fs.existsSync(cmsJsonPath) ? JSON.parse(fs.readFileSync(cmsJsonPath, 'utf-8')) : {};
            res.end(JSON.stringify({ ok: true, data: raw }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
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

const rawSiteUrl =
  process.env.SITE_URL ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
  process.env.VERCEL_URL ||
  'undangka.vercel.app';

const siteOrigin = rawSiteUrl.startsWith('http')
  ? rawSiteUrl.replace(/\/+$/, '')
  : `https://${rawSiteUrl.replace(/\/+$/, '')}`;

function whatsappOgTemplatesIntegration() {
  return {
    name: 'whatsapp-og-templates',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const distDir = dir instanceof URL ? decodeURIComponent(dir.pathname).replace(/^\/([A-Za-z]:)/, '$1') : String(dir);
        const tplRoot = path.join(distDir, 'templates');
        if (!fs.existsSync(tplRoot)) return;
        for (const entry of fs.readdirSync(tplRoot, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          const slug = entry.name;
          const htmlPath = path.join(tplRoot, slug, 'index.html');
          const ogFile = path.join(tplRoot, slug, 'assets', 'og-share.jpg');
          if (!fs.existsSync(htmlPath) || !fs.existsSync(ogFile)) continue;

          const absUrl = `${siteOrigin}/templates/${slug}/index.html`;
          const absOgImg = `${siteOrigin}/templates/${slug}/assets/og-share.jpg`;
          const ogBlock = [
            `  <meta property="og:type" content="website" />`,
            `  <meta property="og:url" content="${absUrl}" />`,
            `  <meta property="og:image" content="${absOgImg}" />`,
            `  <meta property="og:image:secure_url" content="${absOgImg}" />`,
            `  <meta property="og:image:type" content="image/jpeg" />`,
            `  <meta property="og:image:width" content="1200" />`,
            `  <meta property="og:image:height" content="630" />`,
            `  <meta name="twitter:card" content="summary_large_image" />`,
            `  <meta name="twitter:image" content="${absOgImg}" />`
          ].join('\n');

          let html = fs.readFileSync(htmlPath, 'utf-8');
          // Strip old relative og:image / duplicate twitter/og tags before injecting crisp absolute WhatsApp tags
          html = html
            .replace(/^\s*<meta\s+(?:property|name)="(?:og:image(?::secure_url|:type|:width|:height)?|og:url|og:type|twitter:card|twitter:image)"[^>]*>\r?\n?/gim, '');
          html = html.replace(/<\/head>/i, `${ogBlock}\n</head>`);
          fs.writeFileSync(htmlPath, html, 'utf-8');
        }
      }
    }
  };
}

export default defineConfig({
  site: siteOrigin,
  output: 'static',
  integrations: [whatsappOgTemplatesIntegration()],
  vite: {
    plugins: [tailwindcss(), undangantaCmsDevPlugin()]
  }
});

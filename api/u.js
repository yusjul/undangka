import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_REPO = (process.env.GITHUB_REPO || 'yusjul/undangka').trim();
const DEFAULT_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getLiveCmsData() {
  const token = String(process.env.GITHUB_TOKEN || '').trim();
  if (token) {
    try {
      const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/src/data/cms.json?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'Undangka-Client-Route'
        },
        cache: 'no-store'
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.content) {
          return {
            source: 'github',
            data: JSON.parse(Buffer.from(json.content.replace(/\n/g, ''), 'base64').toString('utf-8'))
          };
        }
      }
    } catch {}
  }
  try {
    const localPath = path.join(process.cwd(), 'src', 'data', 'cms.json');
    if (fs.existsSync(localPath)) {
      return { source: 'bundled', data: JSON.parse(fs.readFileSync(localPath, 'utf-8')) };
    }
  } catch {}
  return { source: 'empty', data: { clients: [] } };
}

function extractSlug(urlObj) {
  let raw = (urlObj.searchParams.get('slug') || '').trim();
  if (!raw) {
    const m = urlObj.pathname.match(/^\/u\/([^/?#]+)/i);
    if (m) raw = decodeURIComponent(m[1]);
  }
  return raw.replace(/^\/+|\/+$/g, '').toLowerCase();
}

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'undangka.my.id';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;

  const urlObj = new URL(req.url, origin);
  const slug = extractSlug(urlObj);
  const format = (urlObj.searchParams.get('format') || '').toLowerCase();

  const live = await getLiveCmsData();
  const cms = live.data || {};
  const clients = Array.isArray(cms.clients) ? cms.clients : [];
  const client = clients.find(
    (c) => c && String(c.slug || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase() === slug
  );

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    if (!client) {
      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, error: 'Client not found' }));
      return;
    }
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, source: live.source, client }));
    return;
  }

  if (!client) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.end(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Undangan Tidak Ditemukan — Undangka Studio</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#09090b;color:#fafafa;font-family:Inter,system-ui,sans-serif;text-align:center;padding:24px;"><div style="max-width:440px;"><h1 style="font-size:24px;margin:0 0 8px;">Undangan Tidak Ditemukan</h1><p style="color:#a1a1aa;font-size:14px;line-height:1.6;margin:0 0 20px;">Link <code style="background:#18181b;border:1px solid #27272a;padding:2px 6px;border-radius:5px;color:#fafafa;">/u/${escapeHtml(slug)}</code> belum tersimpan di server CMS (${escapeHtml(live.source)} · ${clients.length} klien terdaftar). Pastikan Anda sudah menyimpan melalui halaman Admin tanpa pesan error.</p><a href="/" style="display:inline-block;padding:10px 20px;border-radius:8px;background:#fafafa;color:#09090b;text-decoration:none;font-weight:600;font-size:14px;">Kembali ke Beranda</a></div></body></html>`);
    return;
  }

  const guestTo = (urlObj.searchParams.get('to') || '').trim();
  const pageTitle = client.ogTitle || `The Wedding of ${client.coupleName}`;
  const baseDesc =
    client.ogDescription ||
    `Dengan hormat, kami mengundang Bapak/Ibu/Saudara(i) untuk hadir dalam acara pernikahan ${client.coupleName}${client.eventDate ? ` (${client.eventDate})` : ''}.`;
  const pageDesc = guestTo ? `Kepada Yth. ${guestTo} — ${baseDesc}` : baseDesc;

  const clientCover = (client.content && (client.content.coverPhoto || client.content.couplePhoto)) || '';
  const isDefaultOg = !client.ogImage || /\/og-default\.(jpg|jpeg|png|svg)$/i.test(String(client.ogImage).trim());
  const chosenOg = isDefaultOg && clientCover && !/\.svg$/i.test(String(clientCover).trim())
    ? String(clientCover).trim()
    : String(client.ogImage || '/og-default.jpg').replace(/\.svg$/i, '.jpg');
  const absOgImg = /^https?:\/\//i.test(chosenOg)
    ? chosenOg
    : chosenOg.startsWith('/')
      ? `${origin}${chosenOg}`
      : `${origin}/${chosenOg}`;
  const ogImgType = /\.png(\?|$)/i.test(absOgImg)
    ? 'image/png'
    : /\.webp(\?|$)/i.test(absOgImg)
      ? 'image/webp'
      : 'image/jpeg';
  const canonicalUrl = `${origin}/u/${encodeURIComponent(client.slug)}${guestTo ? `?to=${encodeURIComponent(guestTo)}` : ''}`;

  const rawTpl = String(client.templateUrl || '/templates/adat-jawa/index.html').trim();
  const cleanTpl = rawTpl.replace(/^(\.\.\/|\.\/)+/, '').replace(/^\/+/, '');
  const baseTpl = /^https?:\/\//i.test(rawTpl) ? rawTpl : `/${cleanTpl}`;

  // Forward ?to=Nama+Tamu, ?client=<slug> and optional ?music=... into template iframe
  const forwardQs = new URLSearchParams();
  for (const [k, v] of urlObj.searchParams.entries()) {
    if (k !== 'slug' && k !== 'format') forwardQs.set(k, v);
  }
  forwardQs.set('client', client.slug);
  const matchedTheme = (Array.isArray(cms.themes) ? cms.themes : []).find(
    (t) => t && String(t.previewUrl || '').replace(/^\/+/, '') === cleanTpl
  );
  const rawMusic = (client.content && client.content.musicUrl) || client.musicUrl || (matchedTheme && matchedTheme.musicUrl) || '';
  if (rawMusic && !forwardQs.has('music')) {
    const absMusic = /^https?:\/\//i.test(rawMusic)
      ? rawMusic
      : `${origin}/${String(rawMusic).replace(/^\/+/, '')}`;
    forwardQs.set('music', absMusic);
  }

  const qsStr = forwardQs.toString();
  const iframeSrc = qsStr ? `${baseTpl}${baseTpl.includes('?') ? '&' : '?'}${qsStr}` : baseTpl;
  const safeClientJson = JSON.stringify(client).replace(/</g, '\\u003c');

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
  res.end(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(pageDesc)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:site_name" content="Undangka Studio" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(pageDesc)}" />
  <meta property="og:image" content="${escapeHtml(absOgImg)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(absOgImg)}" />
  <meta property="og:image:type" content="${escapeHtml(ogImgType)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(pageDesc)}" />
  <meta name="twitter:image" content="${escapeHtml(absOgImg)}" />
  <style>
    html,body{margin:0;padding:0;width:100%;height:100%;height:100dvh;overflow:hidden;background:#09090b;}
    #invFrame{position:fixed;inset:0;width:100%;height:100%;height:100dvh;border:0;display:block;opacity:0;transition:opacity 0.24s ease;}
    #invFrame.is-ready{opacity:1;}
    #invLoader{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#09090b;color:rgba(250,250,250,0.72);font-family:Inter,system-ui,sans-serif;font-size:13px;letter-spacing:0.08em;transition:opacity 0.24s ease;pointer-events:none;z-index:10;}
    #invLoader.is-done{opacity:0;}
    .inv-spin{width:22px;height:22px;border-radius:50%;border:2px solid rgba(250,250,250,0.18);border-top-color:#fafafa;animation:invSpin 0.7s linear infinite;}
    @keyframes invSpin{to{transform:rotate(360deg);}}
  </style>
  <script>window.__UNDANGKA_CLIENT_LIVE__ = true; window.__UNDANGKA_CLIENT__ = ${safeClientJson};</script>
</head>
<body>
  <div id="invLoader" aria-hidden="true"><div class="inv-spin"></div></div>
  <iframe id="invFrame" src="${escapeHtml(iframeSrc)}" title="${escapeHtml(pageTitle)}" allow="autoplay; clipboard-write; fullscreen"></iframe>
  <script>
    (function(){
      var f = document.getElementById('invFrame');
      function fitViewport(){
        var h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
        if(h && f){
          document.documentElement.style.height = h + 'px';
          document.body.style.height = h + 'px';
          f.style.height = h + 'px';
        }
      }
      fitViewport();
      window.addEventListener('resize', fitViewport, { passive: true });
      if(window.visualViewport){
        window.visualViewport.addEventListener('resize', fitViewport, { passive: true });
      }
      var shown = false;
      function reveal(){
        if(shown) return;
        shown = true;
        var l = document.getElementById('invLoader');
        if(f) f.classList.add('is-ready');
        if(l) l.classList.add('is-done');
      }
      window.addEventListener('message', function(e){
        if(e && e.data && e.data.type === 'UNDANGKA_HYDRATED') reveal();
      });
      setTimeout(reveal, 1800);
    })();
  </script>
</body>
</html>`);
}

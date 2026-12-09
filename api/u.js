import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_REPO = process.env.GITHUB_REPO || 'yusjul/undangka';
const DEFAULT_BRANCH = process.env.GITHUB_BRANCH || 'main';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getLiveCmsData() {
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    try {
      const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/src/data/cms.json?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Undangka-Client-Route'
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.content) {
          return JSON.parse(Buffer.from(json.content.replace(/\n/g, ''), 'base64').toString('utf-8'));
        }
      }
    } catch {}
  }
  try {
    const localPath = path.join(process.cwd(), 'src', 'data', 'cms.json');
    if (fs.existsSync(localPath)) {
      return JSON.parse(fs.readFileSync(localPath, 'utf-8'));
    }
  } catch {}
  return { clients: [] };
}

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'undangka.vercel.app';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;

  const urlObj = new URL(req.url, origin);
  const slug = (urlObj.searchParams.get('slug') || '').trim().toLowerCase();

  const cms = await getLiveCmsData();
  const clients = Array.isArray(cms.clients) ? cms.clients : [];
  const client = clients.find((c) => c && String(c.slug || '').toLowerCase() === slug);

  if (!client) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Undangan Tidak Ditemukan — Undangka Studio</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#070a14;color:#f8fafc;font-family:sans-serif;text-align:center;padding:24px;"><div><h1 style="font-size:28px;margin-bottom:8px;">Undangan Tidak Ditemukan</h1><p style="color:#94a3b8;margin-bottom:20px;">Link <code>/u/${escapeHtml(slug)}</code> belum terdaftar di CMS Admin.</p><a href="/" style="display:inline-block;padding:10px 22px;border-radius:999px;background:#ffffff;color:#060811;text-decoration:none;font-weight:700;">Kembali ke Beranda</a></div></body></html>`);
    return;
  }

  const pageTitle = client.ogTitle || `The Wedding of ${client.coupleName}`;
  const pageDesc =
    client.ogDescription ||
    `Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan ${client.coupleName} (${client.eventDate || ''}).`;

  const rawOg = String(client.ogImage || '/og-default.jpg').replace(/\.svg$/i, '.jpg');
  const absOgImg = /^https?:\/\//i.test(rawOg) ? rawOg : `${origin}/${rawOg.replace(/^\/+/, '')}`;
  const canonicalUrl = `${origin}/u/${encodeURIComponent(client.slug)}`;

  // Forward ?to=Nama+Tamu and optional ?music=... into template iframe
  const forwardQs = new URLSearchParams();
  for (const [k, v] of urlObj.searchParams.entries()) {
    if (k !== 'slug') forwardQs.set(k, v);
  }
  if (client.musicUrl && !forwardQs.has('music')) {
    const absMusic = /^https?:\/\//i.test(client.musicUrl)
      ? client.musicUrl
      : `${origin}/${String(client.musicUrl).replace(/^\/+/, '')}`;
    forwardQs.set('music', absMusic);
  }

  const rawTpl = String(client.templateUrl || '/templates/adat-jawa/index.html').trim();
  const baseTpl = /^https?:\/\//i.test(rawTpl) ? rawTpl : `/${rawTpl.replace(/^\/+/, '')}`;
  const qsStr = forwardQs.toString();
  const iframeSrc = qsStr ? `${baseTpl}${baseTpl.includes('?') ? '&' : '?'}${qsStr}` : baseTpl;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
  res.end(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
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
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(pageDesc)}" />
  <meta name="twitter:image" content="${escapeHtml(absOgImg)}" />
  <style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#05060c;}iframe{width:100%;height:100%;border:0;display:block;}</style>
</head>
<body>
  <iframe src="${escapeHtml(iframeSrc)}" title="${escapeHtml(pageTitle)}" allow="autoplay; clipboard-write; fullscreen"></iframe>
</body>
</html>`);
}

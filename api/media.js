import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_REPO = (process.env.GITHUB_REPO || 'yusjul/undangka').trim();
const DEFAULT_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg'
};

function sendBufferWithRange(req, res, buf, contentType, cacheControl) {
  const total = buf.length;
  const range = req.headers.range;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', cacheControl);

  if (range && /^bytes=/i.test(range)) {
    const parts = range.replace(/^bytes=/i, '').split('-');
    const start = Math.max(0, parseInt(parts[0], 10) || 0);
    const end = parts[1] ? Math.min(total - 1, parseInt(parts[1], 10)) : total - 1;
    if (start > end || start >= total) {
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${total}`);
      res.end();
      return;
    }
    const chunk = buf.subarray(start, end + 1);
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
    res.setHeader('Content-Length', String(chunk.length));
    res.end(chunk);
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(total));
  res.end(buf);
}

export default async function handler(req, res) {
  const urlObj = new URL(req.url, 'https://undangka.my.id');
  const rel = String(urlObj.searchParams.get('p') || '').trim().replace(/^\/+/, '');

  // Strictly whitelist client upload paths only (no path traversal)
  if (!/^uploads\/clients\/[a-z0-9_-]+\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|mp4|webm|mp3)$/i.test(rel) || rel.includes('..')) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Invalid media path');
    return;
  }

  const ext = path.extname(rel).toLowerCase();
  const contentType = MIME_MAP[ext] || 'application/octet-stream';

  // 1. Fast path: local static file if already bundled in deployment
  try {
    const localFile = path.join(process.cwd(), 'public', rel);
    if (fs.existsSync(localFile)) {
      const buf = fs.readFileSync(localFile);
      sendBufferWithRange(req, res, buf, contentType, 'public, max-age=31536000, immutable');
      return;
    }
  } catch {}

  // 2. Live fallback: fetch directly from private GitHub repo (works immediately after upload!)
  const token = String(process.env.GITHUB_TOKEN || '').trim();
  if (!token) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }

  try {
    const ghUrl = `https://api.github.com/repos/${DEFAULT_REPO}/contents/public/${rel}?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
    const ghRes = await fetch(ghUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.raw+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'Undangka-Media-Proxy'
      },
      cache: 'no-store'
    });

    if (!ghRes.ok) {
      res.statusCode = 404;
      res.end('Media not found');
      return;
    }

    const buf = Buffer.from(await ghRes.arrayBuffer());
    sendBufferWithRange(req, res, buf, contentType, 'public, s-maxage=86400, stale-while-revalidate=604800');
  } catch {
    res.statusCode = 500;
    res.end('Media fetch failed');
  }
}

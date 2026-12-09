import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_REPO = (process.env.GITHUB_REPO || 'yusjul/undangka').trim();
const DEFAULT_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

export default async function handler(req, res) {
  const urlObj = new URL(req.url, 'https://undangka.my.id');
  const rel = String(urlObj.searchParams.get('p') || '').trim().replace(/^\/+/, '');

  // Strictly whitelist client upload paths only (no path traversal)
  if (!/^uploads\/clients\/[a-z0-9_-]+\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(rel) || rel.includes('..')) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Invalid media path');
    return;
  }

  const ext = path.extname(rel).toLowerCase();
  const contentType = MIME_MAP[ext] || 'image/jpeg';

  // 1. Fast path: local static file if already bundled in deployment
  try {
    const localFile = path.join(process.cwd(), 'public', rel);
    if (fs.existsSync(localFile)) {
      const buf = fs.readFileSync(localFile);
      res.statusCode = 200;
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.end(buf);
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

    const arrayBuf = await ghRes.arrayBuffer();
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.end(Buffer.from(arrayBuf));
  } catch {
    res.statusCode = 500;
    res.end('Media fetch failed');
  }
}

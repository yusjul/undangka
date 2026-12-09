import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const COOKIE_NAME = 'undangka_admin_session';
const DEFAULT_REPO = (process.env.GITHUB_REPO || 'yusjul/undangka').trim();
const DEFAULT_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

function getEnvToken() {
  return String(process.env.GITHUB_TOKEN || '').trim();
}

function getEnvPassword() {
  return String(process.env.ADMIN_PASSWORD || '').trim();
}

function getSecret() {
  const base =
    String(process.env.ADMIN_SESSION_SECRET || '').trim() ||
    getEnvPassword() ||
    getEnvToken() ||
    'undangka-local-secret';
  return crypto.createHash('sha256').update(base).digest();
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader = '') {
  const out = {};
  String(cookieHeader).split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Undangka-Wishes-Vercel'
  };
}

function sanitizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function cleanText(raw, maxLen) {
  return String(raw || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('doa') || s.includes('restu')) return 'Doa Restu';
  if (s.includes('tidak') || s.includes('berhalangan') || s.includes('maaf')) return 'Tidak Hadir';
  if (s.includes('ragu')) return 'Masih Ragu';
  return 'Hadir';
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(JSON.stringify(obj));
}

async function readBodyJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function readWishesFromGithub(slug) {
  const token = getEnvToken();
  const filePath = `src/data/wishes/${slug}.json`;
  if (!token) {
    const localPath = path.join(process.cwd(), 'src', 'data', 'wishes', `${slug}.json`);
    if (fs.existsSync(localPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(localPath, 'utf-8'));
        return { wishes: Array.isArray(parsed) ? parsed : [], sha: null };
      } catch {}
    }
    return { wishes: [], sha: null };
  }

  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${filePath}?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
  const res = await fetch(url, { headers: ghHeaders(token), cache: 'no-store' });
  if (res.status === 404) {
    return { wishes: [], sha: null };
  }
  if (!res.ok) {
    throw new Error(`Gagal memuat ucapan (GitHub ${res.status})`);
  }
  const data = await res.json();
  let wishes = [];
  try {
    const decoded = Buffer.from(String(data.content || '').replace(/\n/g, ''), 'base64').toString('utf-8');
    const parsed = JSON.parse(decoded);
    if (Array.isArray(parsed)) wishes = parsed;
  } catch {}
  return { wishes, sha: data.sha || null };
}

async function writeWishesToGithub(slug, mutateFn, commitMsg, attempt = 0) {
  const token = getEnvToken();
  if (!token) {
    throw new Error('GITHUB_TOKEN belum diatur di server.');
  }

  const filePath = `src/data/wishes/${slug}.json`;
  const { wishes, sha } = await readWishesFromGithub(slug);
  const { nextWishes, result } = mutateFn(wishes);

  const body = {
    message: commitMsg,
    content: Buffer.from(JSON.stringify(nextWishes, null, 2) + '\n', 'utf-8').toString('base64'),
    branch: DEFAULT_BRANCH
  };
  if (sha) body.sha = sha;

  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${filePath}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store'
  });

  if (res.status === 409 && attempt < 3) {
    return writeWishesToGithub(slug, mutateFn, commitMsg, attempt + 1);
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Gagal menyimpan ucapan (GitHub ${res.status}): ${txt.slice(0, 140)}`);
  }

  return { wishes: nextWishes, result };
}

export default async function handler(req, res) {
  const urlObj = new URL(req.url, 'https://undangka.my.id');
  const slug = sanitizeSlug(urlObj.searchParams.get('slug'));

  if (!slug) {
    return sendJson(res, 400, { ok: false, error: 'Parameter slug klien wajib diisi.' });
  }

  if (req.method === 'GET') {
    try {
      const { wishes } = await readWishesFromGithub(slug);
      return sendJson(res, 200, { ok: true, slug, wishes });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err.message || err), wishes: [] });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = await readBodyJson(req);
      const name = cleanText(body.name, 60);
      const msg = cleanText(body.msg || body.message, 500);
      const status = normalizeStatus(body.status || body.attendance);

      if (name.length < 2) {
        return sendJson(res, 400, { ok: false, error: 'Nama minimal 2 karakter.' });
      }
      if (msg.length < 2) {
        return sendJson(res, 400, { ok: false, error: 'Ucapan minimal 2 karakter.' });
      }

      const newWish = {
        id: crypto.randomUUID ? crypto.randomUUID() : `w_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name,
        status,
        msg,
        createdAt: new Date().toISOString()
      };

      const { wishes } = await writeWishesToGithub(
        slug,
        (current) => {
          const next = [newWish, ...current].slice(0, 500);
          return { nextWishes: next, result: newWish };
        },
        `wishes(${slug}): add guest wish from ${name}`
      );

      return sendJson(res, 200, { ok: true, wish: newWish, wishes });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err.message || err) });
    }
  }

  if (req.method === 'DELETE') {
    const cookies = parseCookies(req.headers.cookie || '');
    const session = verifyToken(cookies[COOKIE_NAME]);
    if (!session || session.role !== 'admin') {
      return sendJson(res, 401, { ok: false, error: 'Hanya admin yang dapat menghapus ucapan.' });
    }

    const wishId = String(urlObj.searchParams.get('id') || '').trim();
    if (!wishId) {
      return sendJson(res, 400, { ok: false, error: 'Parameter id ucapan wajib diisi.' });
    }

    try {
      const { wishes } = await writeWishesToGithub(
        slug,
        (current) => {
          const next = current.filter((w) => w && String(w.id) !== wishId);
          return { nextWishes: next, result: true };
        },
        `wishes(${slug}): remove wish ${wishId} via /admin`
      );
      return sendJson(res, 200, { ok: true, wishes });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err.message || err) });
    }
  }

  return sendJson(res, 405, { ok: false, error: 'Method tidak didukung.' });
}

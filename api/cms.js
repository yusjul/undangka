import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const COOKIE_NAME = 'undangka_admin_session';
const DEFAULT_REPO = process.env.GITHUB_REPO || 'yusjul/undangka';
const DEFAULT_BRANCH = process.env.GITHUB_BRANCH || 'main';
const CMS_PATH = 'src/data/cms.json';
const THEMES_JS_PATH = 'public/js/themes-data.js';

function getSecret() {
  const base = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.GITHUB_TOKEN || 'undangka-local-secret';
  return crypto.createHash('sha256').update(base).digest();
}

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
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
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function setSessionCookie(res, token, maxAgeSeconds) {
  const isProd = Boolean(process.env.VERCEL);
  const flags = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isProd) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function readBundledCms() {
  try {
    const localPath = path.join(process.cwd(), 'src', 'data', 'cms.json');
    if (fs.existsSync(localPath)) {
      return JSON.parse(fs.readFileSync(localPath, 'utf-8'));
    }
  } catch {}
  return {};
}

async function fetchGithubFile(filePath) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;
  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${filePath}?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Undangka-CMS-Vercel'
    }
  });
  if (!res.ok) return null;
  return res.json();
}

async function putGithubFile(filePath, utf8Content, message) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN belum diatur di Vercel Environment Variables.');

  const existing = await fetchGithubFile(filePath);
  const body = {
    message,
    content: Buffer.from(utf8Content, 'utf-8').toString('base64'),
    branch: DEFAULT_BRANCH
  };
  if (existing && existing.sha) body.sha = existing.sha;

  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${filePath}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'Undangka-CMS-Vercel'
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`GitHub API ${res.status}: ${errTxt.slice(0, 220)}`);
  }
  return res.json();
}

async function getLiveCmsData() {
  try {
    const ghFile = await fetchGithubFile(CMS_PATH);
    if (ghFile && ghFile.content) {
      const decoded = Buffer.from(ghFile.content.replace(/\n/g, ''), 'base64').toString('utf-8');
      return JSON.parse(decoded);
    }
  } catch {}
  return readBundledCms();
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

async function readBodyJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  const urlObj = new URL(req.url, 'https://undangka.vercel.app');
  const action = urlObj.searchParams.get('action') || 'status';

  const hasAdminPassword = Boolean(process.env.ADMIN_PASSWORD);
  const hasGitHubToken = Boolean(process.env.GITHUB_TOKEN);
  const cookies = parseCookies(req.headers.cookie || '');
  const session = verifyToken(cookies[COOKIE_NAME]);
  const authenticated = Boolean(session && session.role === 'admin');

  if (action === 'public' && req.method === 'GET') {
    const data = await getLiveCmsData();
    const isFresh = urlObj.searchParams.get('fresh') === '1';
    res.setHeader(
      'Cache-Control',
      isFresh ? 'no-store' : 'public, s-maxage=8, stale-while-revalidate=45'
    );
    return sendJson(res, 200, { ok: true, data });
  }

  if (action === 'status' && req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    return sendJson(res, 200, {
      ok: true,
      mode: 'vercel-github',
      writable: hasGitHubToken,
      hasGitHubToken,
      hasAdminPassword,
      authenticated,
      repo: DEFAULT_REPO
    });
  }

  if (action === 'login' && req.method === 'POST') {
    if (!hasAdminPassword) {
      return sendJson(res, 503, {
        ok: false,
        error: 'ADMIN_PASSWORD belum ditambahkan di Vercel Environment Variables.'
      });
    }
    try {
      const body = await readBodyJson(req);
      const inputPass = String(body.password || '');
      const expectedPass = String(process.env.ADMIN_PASSWORD || '');
      const a = crypto.createHash('sha256').update(inputPass).digest();
      const b = crypto.createHash('sha256').update(expectedPass).digest();
      if (!crypto.timingSafeEqual(a, b)) {
        return sendJson(res, 401, { ok: false, error: 'Password admin salah.' });
      }
      const token = signToken({ role: 'admin', exp: Date.now() + 7 * 24 * 3600 * 1000 });
      setSessionCookie(res, token, 7 * 24 * 3600);
      return sendJson(res, 200, { ok: true, authenticated: true });
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Format request login tidak valid.' });
    }
  }

  if (action === 'logout' && req.method === 'POST') {
    setSessionCookie(res, '', 0);
    return sendJson(res, 200, { ok: true, authenticated: false });
  }

  if (action === 'save' && req.method === 'POST') {
    if (!authenticated) {
      return sendJson(res, 401, { ok: false, error: 'Sesi admin belum login atau sudah habis.' });
    }
    if (!hasGitHubToken) {
      return sendJson(res, 503, {
        ok: false,
        error: 'GITHUB_TOKEN belum ditambahkan di Vercel Environment Variables.'
      });
    }
    try {
      const data = await readBodyJson(req);
      const pretty = JSON.stringify(data, null, 2);
      const jsBanner =
        '/**\n * UNDANGANTA — FILE DATA UTAMA CMS (DIKELOLA OTOMATIS LEWAT /admin)\n */\n\nwindow.UNDANGANTA_CONFIG = ' +
        pretty +
        ';\n';

      await putGithubFile(CMS_PATH, pretty + '\n', 'cms: update website content & settings from /admin');
      await putGithubFile(THEMES_JS_PATH, jsBanner, 'cms: sync public/js/themes-data.js from /admin');

      return sendJson(res, 200, {
        ok: true,
        message: 'Tersimpan permanen ke GitHub & langsung tayang di website!'
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err.message || err) });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Action tidak dikenal.' });
}

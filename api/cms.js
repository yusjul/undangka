import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const COOKIE_NAME = 'undangka_admin_session';
const DEFAULT_REPO = (process.env.GITHUB_REPO || 'yusjul/undangka').trim();
const DEFAULT_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();
const CMS_PATH = 'src/data/cms.json';
const THEMES_JS_PATH = 'public/js/themes-data.js';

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

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Undangka-CMS-Vercel'
  };
}

async function checkGithubAccess() {
  const token = getEnvToken();
  if (!token) {
    return {
      connected: false,
      canPush: false,
      error: 'GITHUB_TOKEN belum ditambahkan di Vercel Environment Variables.'
    };
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${DEFAULT_REPO}`, {
      headers: ghHeaders(token),
      cache: 'no-store'
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (j && j.message) detail = `${res.status}: ${j.message}`;
      } catch {}
      return {
        connected: false,
        canPush: false,
        error: `GITHUB_TOKEN gagal mengakses repo ${DEFAULT_REPO} (${detail}). Pastikan token valid dan memilih repo ${DEFAULT_REPO}.`
      };
    }
    const repo = await res.json();
    const canPush = Boolean(repo && repo.permissions && repo.permissions.push);
    return {
      connected: true,
      canPush,
      error: canPush
        ? ''
        : `GITHUB_TOKEN hanya punya izin baca pada ${DEFAULT_REPO}. Ubah izin Contents menjadi Read and write lalu perbarui GITHUB_TOKEN di Vercel.`
    };
  } catch (err) {
    return {
      connected: false,
      canPush: false,
      error: `Gagal menghubungi GitHub API: ${String(err.message || err)}`
    };
  }
}

async function fetchGithubFile(filePath) {
  const token = getEnvToken();
  if (!token) return { ok: false, status: 0, error: 'GITHUB_TOKEN kosong', data: null };
  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${filePath}?ref=${encodeURIComponent(DEFAULT_BRANCH)}`;
  const res = await fetch(url, {
    headers: ghHeaders(token),
    cache: 'no-store'
  });
  if (!res.ok) {
    let msg = `GitHub GET ${res.status}`;
    try {
      const j = await res.json();
      if (j && j.message) msg = `GitHub GET ${res.status}: ${j.message}`;
    } catch {}
    return { ok: false, status: res.status, error: msg, data: null };
  }
  const data = await res.json();
  return { ok: true, status: res.status, error: '', data };
}

async function putGithubFile(filePath, utf8Content, message, attempt = 0) {
  const token = getEnvToken();
  if (!token) throw new Error('GITHUB_TOKEN belum diatur di Vercel Environment Variables.');

  const existing = await fetchGithubFile(filePath);
  if (!existing.ok && existing.status !== 404) {
    throw new Error(
      `Gagal membaca ${filePath} dari GitHub (${existing.error}). Periksa izin Contents: Read and write pada GITHUB_TOKEN.`
    );
  }

  const body = {
    message,
    content: Buffer.from(utf8Content, 'utf-8').toString('base64'),
    branch: DEFAULT_BRANCH
  };
  if (existing.ok && existing.data && existing.data.sha) {
    body.sha = existing.data.sha;
  }

  const url = `https://api.github.com/repos/${DEFAULT_REPO}/contents/${filePath}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      ...ghHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body),
    cache: 'no-store'
  });

  if (res.status === 409 && attempt < 1) {
    return putGithubFile(filePath, utf8Content, message, attempt + 1);
  }

  if (!res.ok) {
    let errDetail = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      if (j && j.message) errDetail = `${res.status}: ${j.message}`;
    } catch {
      errDetail = `${res.status}: ${(await res.text()).slice(0, 180)}`;
    }
    if (res.status === 403) {
      throw new Error(
        `GitHub menolak penyimpanan (${errDetail}). Pastikan GITHUB_TOKEN memiliki izin Repository Permissions -> Contents: Read and write untuk repo ${DEFAULT_REPO}.`
      );
    }
    throw new Error(`GitHub API gagal menyimpan ${filePath} (${errDetail})`);
  }
  return res.json();
}

async function getLiveCmsData() {
  try {
    const ghFile = await fetchGithubFile(CMS_PATH);
    if (ghFile.ok && ghFile.data && ghFile.data.content) {
      const decoded = Buffer.from(ghFile.data.content.replace(/\n/g, ''), 'base64').toString('utf-8');
      return { source: 'github', data: JSON.parse(decoded) };
    }
  } catch {}
  return { source: 'bundled', data: readBundledCms() };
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
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  const urlObj = new URL(req.url, 'https://undangka.my.id');
  const action = urlObj.searchParams.get('action') || 'status';

  const hasAdminPassword = Boolean(getEnvPassword());
  const hasGitHubToken = Boolean(getEnvToken());
  const cookies = parseCookies(req.headers.cookie || '');
  const session = verifyToken(cookies[COOKIE_NAME]);
  const authenticated = Boolean(session && session.role === 'admin');

  if (action === 'public' && req.method === 'GET') {
    const live = await getLiveCmsData();
    const isFresh = urlObj.searchParams.get('fresh') === '1';
    res.setHeader(
      'Cache-Control',
      isFresh ? 'no-store, max-age=0' : 'public, s-maxage=5, stale-while-revalidate=30'
    );
    return sendJson(res, 200, { ok: true, source: live.source, data: live.data });
  }

  if (action === 'status' && req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    const gh = hasGitHubToken
      ? await checkGithubAccess()
      : { connected: false, canPush: false, error: 'GITHUB_TOKEN belum diatur.' };
    return sendJson(res, 200, {
      ok: true,
      mode: 'vercel-github',
      writable: Boolean(hasGitHubToken && gh.connected && gh.canPush),
      hasGitHubToken,
      hasAdminPassword,
      githubConnected: gh.connected,
      githubCanPush: gh.canPush,
      githubError: gh.error,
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
      const inputPass = String(body.password || '').trim();
      const expectedPass = getEnvPassword();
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

      const commitRes = await putGithubFile(
        CMS_PATH,
        pretty + '\n',
        'cms: update website content & clients from /admin'
      );

      // Sinkronisasi mirror themes-data.js (non-blocking agar tidak membatalkan simpan utama jika terjadi 409)
      let jsSyncWarning = '';
      try {
        await putGithubFile(
          THEMES_JS_PATH,
          jsBanner,
          'cms: sync public/js/themes-data.js from /admin'
        );
      } catch (e) {
        jsSyncWarning = String(e.message || e);
      }

      return sendJson(res, 200, {
        ok: true,
        commitSha: commitRes?.commit?.sha || '',
        clientsCount: Array.isArray(data.clients) ? data.clients.length : 0,
        warning: jsSyncWarning,
        message: 'Tersimpan permanen ke GitHub dan langsung aktif di website.'
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err.message || err) });
    }
  }

  if (action === 'upload-media' && req.method === 'POST') {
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
      const body = await readBodyJson(req);
      const slug = String(body.slug || 'klien')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'klien';
      const slot = String(body.slot || 'photo')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .slice(0, 32) || 'photo';
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
      if (!match) {
        return sendJson(res, 400, { ok: false, error: 'Format gambar harus JPG, PNG, atau WEBP.' });
      }
      const rawExt = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const base64Clean = match[2].replace(/\s+/g, '');
      const byteSize = Math.floor((base64Clean.length * 3) / 4);
      if (byteSize > 2 * 1024 * 1024) {
        return sendJson(res, 413, { ok: false, error: 'Ukuran foto terlalu besar (maksimal 2 MB).' });
      }

      const fileName = `${slot}-${Date.now()}.${rawExt}`;
      const relPath = `uploads/clients/${slug}/${fileName}`;
      const ghPath = `public/${relPath}`;

      const token = getEnvToken();
      const existing = await fetchGithubFile(ghPath);
      const putBody = {
        message: `media(${slug}): upload ${fileName} from /admin`,
        content: base64Clean,
        branch: DEFAULT_BRANCH
      };
      if (existing.ok && existing.data && existing.data.sha) {
        putBody.sha = existing.data.sha;
      }

      const ghRes = await fetch(`https://api.github.com/repos/${DEFAULT_REPO}/contents/${ghPath}`, {
        method: 'PUT',
        headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
        body: JSON.stringify(putBody),
        cache: 'no-store'
      });

      if (!ghRes.ok) {
        const errTxt = await ghRes.text().catch(() => '');
        return sendJson(res, 500, {
          ok: false,
          error: `Gagal upload foto ke GitHub (${ghRes.status}): ${errTxt.slice(0, 160)}`
        });
      }

      return sendJson(res, 200, {
        ok: true,
        url: `/api/media?p=${encodeURIComponent(relPath)}`,
        staticPath: `/${relPath}`
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err.message || err) });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Action tidak dikenal.' });
}

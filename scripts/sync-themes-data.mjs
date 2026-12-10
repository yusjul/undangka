import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const cmsPath = path.join(root, 'src', 'data', 'cms.json');
const outPath = path.join(root, 'public', 'js', 'themes-data.js');

if (!fs.existsSync(cmsPath)) {
  console.warn('[sync-themes-data] src/data/cms.json not found, skipping.');
  process.exit(0);
}

const raw = fs.readFileSync(cmsPath, 'utf-8').trim();
const banner =
  '/**\n * UNDANGANTA — FILE DATA UTAMA CMS (DISINKRONKAN OTOMATIS SAAT BUILD DARI src/data/cms.json)\n */\n\nwindow.UNDANGANTA_CONFIG = ' +
  raw +
  ';\n';

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, banner, 'utf-8');
console.log('[sync-themes-data] Synced public/js/themes-data.js from src/data/cms.json');

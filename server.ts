import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_STORE_PATH = path.join(__dirname, 'curriculum-data.json');

const VALID_MODULE_IDS = new Set([
  'kalender',
  'jadwal',
  'staff',
  'dokumen',
  'walikelas',
  'drive',
  'berita',
  'settings',
]);

interface StoredModuleEntry {
  moduleId: string;
  items: unknown[];
  sourceLabel: string;
  updatedAt: number;
}

type StoredModulesMap = Record<string, StoredModuleEntry>;

function readStoredModules(): StoredModulesMap {
  try {
    if (fs.existsSync(DATA_STORE_PATH)) {
      const raw = fs.readFileSync(DATA_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as StoredModulesMap;
      }
    }
  } catch (err) {
    console.warn('Gagal membaca curriculum-data.json:', err);
  }
  return {};
}

function writeStoredModules(data: StoredModulesMap): void {
  try {
    fs.writeFileSync(DATA_STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Gagal menyimpan curriculum-data.json:', err);
  }
}

interface ParsedDriveFile {
  id: string;
  name: string;
  type: string;
  size: string;
  updated: string;
  webViewLink: string;
  webContentLink: string;
  mimeType: string;
}

function extractFolderId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,128})/);
  if (folderMatch && folderMatch[1]) {
    return folderMatch[1];
  }

  const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,128})/);
  if (queryMatch && queryMatch[1]) {
    return queryMatch[1];
  }

  if (/^[a-zA-Z0-9_-]{10,128}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\u202f/g, ' ')
    .trim();
}

function formatFileType(mimeType: string, name: string): string {
  const lowerName = (name || '').toLowerCase();
  if (mimeType === 'application/vnd.google-apps.folder') return 'Folder';
  if (
    mimeType === 'application/vnd.google-apps.spreadsheet' ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mimeType === 'application/vnd.ms-excel' ||
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.csv')
  ) {
    return 'Spreadsheet';
  }
  if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return 'PDF';
  }
  if (
    mimeType === 'application/vnd.google-apps.document' ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword' ||
    lowerName.endsWith('.docx') ||
    lowerName.endsWith('.doc')
  ) {
    return 'Dokumen Word';
  }
  if (
    mimeType === 'application/vnd.google-apps.presentation' ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
    lowerName.endsWith('.pptx') ||
    lowerName.endsWith('.ppt')
  ) {
    return 'Presentasi';
  }
  if (mimeType.startsWith('image/')) return 'Gambar';
  return 'Dokumen';
}

function buildDownloadUrl(
  id: string,
  mimeType: string,
  webViewLink: string
): string {
  if (mimeType === 'application/vnd.google-apps.folder') {
    return webViewLink;
  }
  if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    return `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
  }
  if (mimeType === 'application/vnd.google-apps.document') {
    return `https://docs.google.com/document/d/${id}/export?format=pdf`;
  }
  if (mimeType === 'application/vnd.google-apps.presentation') {
    return `https://docs.google.com/presentation/d/${id}/export?format=pdf`;
  }
  return `https://drive.google.com/uc?export=download&id=${id}`;
}

function parseEmbeddedFolderHtml(html: string): ParsedDriveFile[] {
  const files: ParsedDriveFile[] = [];
  const parts = html.split('<div class="flip-entry"');

  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const idMatch = chunk.match(/id="entry-([^"]+)"/);
    const hrefMatch = chunk.match(/<a href="([^"]+)"/);
    const titleMatch = chunk.match(
      /<div class="flip-entry-title">([\s\S]*?)<\/div>/
    );
    const modifiedMatch = chunk.match(
      /<div class="flip-entry-last-modified"><div>([\s\S]*?)<\/div>/
    );
    const mimeMatch = chunk.match(/\/16\/type\/([^"]+)/);

    if (!idMatch || !titleMatch) continue;

    const id = idMatch[1].trim();
    const rawHref = hrefMatch
      ? decodeHtmlEntities(hrefMatch[1])
      : `https://drive.google.com/file/d/${id}/view`;
    const name = decodeHtmlEntities(titleMatch[1]);
    const updated = modifiedMatch
      ? decodeHtmlEntities(modifiedMatch[1]) || '-'
      : '-';
    const mimeType = mimeMatch ? decodeHtmlEntities(mimeMatch[1]) : '';
    const type = formatFileType(mimeType, name);
    const webContentLink = buildDownloadUrl(id, mimeType, rawHref);

    files.push({
      id,
      name,
      type,
      size: '-',
      updated,
      webViewLink: rawHref,
      webContentLink,
      mimeType,
    });
  }

  return files;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/curriculum-modules/:moduleId', (req, res) => {
    const { moduleId } = req.params;
    if (!VALID_MODULE_IDS.has(moduleId)) {
      res.status(400).json({ error: 'Module ID tidak valid.' });
      return;
    }
    const allModules = readStoredModules();
    const entry = allModules[moduleId];
    if (!entry) {
      res.json({ exists: false });
      return;
    }
    res.json({
      exists: true,
      moduleId: entry.moduleId,
      items: Array.isArray(entry.items) ? entry.items : [],
      sourceLabel: entry.sourceLabel || 'Database Server Kurikulum',
      updatedAt: entry.updatedAt || Date.now(),
    });
  });

  app.post('/api/curriculum-modules/:moduleId', (req, res) => {
    const { moduleId } = req.params;
    if (!VALID_MODULE_IDS.has(moduleId)) {
      res.status(400).json({ error: 'Module ID tidak valid.' });
      return;
    }
    const { items, sourceLabel } = req.body || {};
    if (!Array.isArray(items)) {
      res.status(400).json({ error: 'Format items harus berupa array.' });
      return;
    }
    const allModules = readStoredModules();
    const entry: StoredModuleEntry = {
      moduleId,
      items: items.slice(0, 500),
      sourceLabel:
        typeof sourceLabel === 'string' && sourceLabel.trim().length > 0
          ? sourceLabel.trim().slice(0, 256)
          : 'Edit Manual Admin Kurikulum',
      updatedAt: Date.now(),
    };
    allModules[moduleId] = entry;
    writeStoredModules(allModules);
    res.json({ ok: true, updatedAt: entry.updatedAt });
  });

  app.get('/api/drive-folder', async (req, res) => {
    const rawTarget =
      (req.query.url as string) || (req.query.folderId as string) || '';
    const folderId = extractFolderId(rawTarget);

    if (!folderId || folderId.startsWith('1SMKN6Garut_')) {
      res.status(400).json({
        error: 'ID folder Google Drive tidak valid.',
        files: [],
      });
      return;
    }

    try {
      const response = await fetch(
        `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
          folderId
        )}#list`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          },
        }
      );

      if (!response.ok) {
        res.status(response.status).json({
          error: `Folder Google Drive tidak dapat diakses (HTTP ${response.status}). Pastikan akses folder diatur ke "Siapa saja yang memiliki link".`,
          files: [],
        });
        return;
      }

      const html = await response.text();
      const files = parseEmbeddedFolderHtml(html);

      res.json({
        folderId,
        files,
      });
    } catch (error) {
      console.error('Error fetching public Google Drive folder:', error);
      res.status(500).json({
        error: 'Gagal mengambil daftar file dari Google Drive.',
        files: [],
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

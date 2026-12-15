import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_STORE_PATH = path.join(__dirname, 'curriculum-data.json');
const AUTH_USERS_PATH = path.join(__dirname, 'auth-users.json');
const DOKUMEN_UPLOADS_DIR = path.join(__dirname, 'uploads', 'dokumen');
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'smkn6_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const ALLOWED_DOC_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.ppt',
  '.pptx',
  '.txt',
  '.zip',
  '.rar',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

function formatFileSizeBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(mb >= 10 ? 1 : 2).replace(/\.0+$/, '')} MB`;
}

function getFileFormatLabel(fileName: string, mimeType: string): string {
  const ext = path.extname(fileName).replace('.', '').toUpperCase();
  if (ext) return ext;
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.includes('word')) return 'DOCX';
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'XLSX';
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) {
    return 'PPTX';
  }
  if (mimeType.startsWith('image/')) return 'IMG';
  return 'FILE';
}

const VALID_MODULE_IDS = new Set([
  'kalender',
  'jadwal',
  'staff',
  'dokumen',
  'walikelas',
  'drive',
  'lainnya',
  'berita',
  'links',
  'settings',
]);

const GURU_WRITABLE_MODULES = new Set(['drive']);

type AuthRole = 'admin' | 'guru';

interface StoredAuthUser {
  username: string;
  role: AuthRole;
  displayName: string;
  salt: string;
  passwordHash: string;
}

interface SessionUser {
  username: string;
  role: AuthRole;
  displayName: string;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

function readAuthUsers(): StoredAuthUser[] {
  try {
    if (fs.existsSync(AUTH_USERS_PATH)) {
      const raw = fs.readFileSync(AUTH_USERS_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (u): u is StoredAuthUser =>
            u &&
            typeof u.username === 'string' &&
            (u.role === 'admin' || u.role === 'guru') &&
            typeof u.salt === 'string' &&
            typeof u.passwordHash === 'string'
        );
      }
    }
  } catch (err) {
    console.warn('Gagal membaca auth-users.json:', err);
  }
  return [];
}

function verifyScryptPassword(
  password: string,
  salt: string,
  expectedHashHex: string
): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function authenticateCredentials(
  usernameInput: string,
  passwordInput: string
): SessionUser | null {
  const username = usernameInput.trim();
  if (!username || !passwordInput || username.length > 64 || passwordInput.length > 128) {
    return null;
  }

  // Optional environment overrides take precedence when configured
  const envAdminUser = (process.env.ADMIN_USERNAME || 'admin').trim();
  const envAdminPass = process.env.ADMIN_PASSWORD;
  if (envAdminPass && safeEqualStrings(username, envAdminUser)) {
    if (safeEqualStrings(passwordInput, envAdminPass)) {
      return {
        username: envAdminUser,
        role: 'admin',
        displayName: 'Admin Kurikulum',
      };
    }
    return null;
  }

  const envGuruUser = (process.env.GURU_USERNAME || 'sas_guru').trim();
  const envGuruPass = process.env.GURU_PASSWORD;
  if (envGuruPass && safeEqualStrings(username, envGuruUser)) {
    if (safeEqualStrings(passwordInput, envGuruPass)) {
      return {
        username: envGuruUser,
        role: 'guru',
        displayName: 'Guru SAS',
      };
    }
    return null;
  }

  const users = readAuthUsers();
  const matched = users.find((u) => u.username === username);
  if (!matched) return null;
  if (!verifyScryptPassword(passwordInput, matched.salt, matched.passwordHash)) {
    return null;
  }

  return {
    username: matched.username,
    role: matched.role,
    displayName: matched.displayName || matched.username,
  };
}

function signSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    username: user.username,
    role: user.role,
    displayName: user.displayName,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf-8');
    const expectedBuf = Buffer.from(expectedSig, 'utf-8');
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as Partial<SessionPayload>;
    if (
      !parsed ||
      typeof parsed.username !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'guru') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      username: parsed.username,
      role: parsed.role,
      displayName:
        typeof parsed.displayName === 'string'
          ? parsed.displayName
          : parsed.username,
    };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isSameOriginMutation(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
    .toString()
    .split(',')[0]
    .trim();
  if (typeof origin === 'string' && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function resolveRequestAuth(
  req: Request
): { user: SessionUser; token: string } | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const user = verifySessionToken(token);
    if (user) {
      return { user, token };
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (isMutating && !isSameOriginMutation(req)) {
      return null;
    }
    const user = verifySessionToken(cookieToken);
    if (user) {
      return { user, token: cookieToken };
    }
  }

  return null;
}

function setSessionCookie(res: Response, req: Request, token: string): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res: Response, req: Request): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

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
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '5mb' }));

  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }
    const user = authenticateCredentials(username, password);
    if (!user) {
      res.status(401).json({
        error: 'Username atau password tidak sesuai. Silakan periksa kembali.',
      });
      return;
    }
    const token = signSessionToken(user);
    setSessionCookie(res, req, token);
    res.json({ ok: true, token, user });
  });

  app.get('/api/auth/session', (req, res) => {
    const authResult = resolveRequestAuth(req);
    if (!authResult) {
      res.json({ authenticated: false, user: null, token: null });
      return;
    }
    res.json({
      authenticated: true,
      user: authResult.user,
      token: authResult.token,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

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
    const rawItems = Array.isArray(entry.items) ? entry.items : [];
    const authResult = resolveRequestAuth(req);
    const isStaffAuth =
      !!authResult &&
      (authResult.user.role === 'admin' || authResult.user.role === 'guru');

    const responseItems =
      moduleId === 'drive' && !isStaffAuth
        ? rawItems.map((item) => {
            if (
              item &&
              typeof item === 'object' &&
              (item as { isProtected?: boolean }).isProtected === true
            ) {
              return {
                ...(item as Record<string, unknown>),
                url: '',
                files: [],
              };
            }
            return item;
          })
        : rawItems;

    res.json({
      exists: true,
      moduleId: entry.moduleId,
      items: responseItems,
      sourceLabel: entry.sourceLabel || 'Database Server Kurikulum',
      updatedAt: entry.updatedAt || Date.now(),
    });
  });

  app.post('/api/curriculum-modules/:moduleId', (req, res) => {
    const authResult = resolveRequestAuth(req);
    if (!authResult) {
      res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
      return;
    }
    const { moduleId } = req.params;
    if (!VALID_MODULE_IDS.has(moduleId)) {
      res.status(400).json({ error: 'Module ID tidak valid.' });
      return;
    }
    if (
      authResult.user.role === 'guru' &&
      !GURU_WRITABLE_MODULES.has(moduleId)
    ) {
      res.status(403).json({
        error: 'Akun Guru hanya diizinkan mengelola Hasil Ujian.',
      });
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
          : authResult.user.role === 'guru'
          ? `Edit Guru (${authResult.user.username})`
          : 'Edit Manual Admin Kurikulum',
      updatedAt: Date.now(),
    };
    allModules[moduleId] = entry;
    writeStoredModules(allModules);
    res.json({ ok: true, updatedAt: entry.updatedAt });
  });

  app.post(
    '/api/upload-dokumen',
    express.raw({ type: '*/*', limit: '25mb' }),
    (req, res) => {
      const authResult = resolveRequestAuth(req);
      if (!authResult) {
        res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
        return;
      }
      if (authResult.user.role !== 'admin') {
        res.status(403).json({
          error: 'Hanya Admin yang diizinkan mengunggah dokumen kurikulum.',
        });
        return;
      }
      try {
        const rawHeaderName = req.headers['x-file-name'];
        const decodedName =
          typeof rawHeaderName === 'string' && rawHeaderName.trim()
            ? decodeURIComponent(rawHeaderName.trim())
            : 'dokumen.pdf';
        const baseName = path.basename(decodedName);
        const ext = path.extname(baseName).toLowerCase();

        if (!ALLOWED_DOC_EXTENSIONS.has(ext)) {
          res.status(400).json({
            error:
              'Format file tidak didukung. Gunakan PDF, Word, Excel, PowerPoint, gambar, atau ZIP/RAR.',
          });
          return;
        }

        const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : null;
        if (!bodyBuffer || bodyBuffer.length === 0) {
          res.status(400).json({ error: 'File kosong atau gagal dibaca.' });
          return;
        }

        fs.mkdirSync(DOKUMEN_UPLOADS_DIR, { recursive: true });
        const safeName = baseName.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uniquePrefix = `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        const storedFileName = `${uniquePrefix}-${safeName}`;
        const targetPath = path.join(DOKUMEN_UPLOADS_DIR, storedFileName);

        fs.writeFileSync(targetPath, bodyBuffer);

        const mimeType =
          typeof req.headers['content-type'] === 'string'
            ? req.headers['content-type']
            : 'application/octet-stream';
        const formattedSize = formatFileSizeBytes(bodyBuffer.length);
        const format = getFileFormatLabel(baseName, mimeType);

        res.json({
          ok: true,
          url: `/uploads/dokumen/${encodeURIComponent(storedFileName)}`,
          fileName: baseName,
          sizeBytes: bodyBuffer.length,
          formattedSize,
          format,
          ukuranLabel: `${formattedSize} • ${format}`,
        });
      } catch (err) {
        console.error('Error uploading dokumen:', err);
        res.status(500).json({ error: 'Gagal menyimpan file dokumen.' });
      }
    }
  );

  app.get('/uploads/dokumen/:filename', (req, res) => {
    try {
      const safeFile = path.basename(req.params.filename || '');
      if (!safeFile) {
        res.status(400).send('Nama file tidak valid.');
        return;
      }
      const resolvedDir = path.resolve(DOKUMEN_UPLOADS_DIR);
      const resolvedFile = path.resolve(resolvedDir, safeFile);
      if (
        !resolvedFile.startsWith(resolvedDir + path.sep) ||
        !fs.existsSync(resolvedFile)
      ) {
        res.status(404).send('File dokumen tidak ditemukan.');
        return;
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(resolvedFile);
    } catch {
      res.status(500).send('Gagal memuat file dokumen.');
    }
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

    const authResult = resolveRequestAuth(req);
    const isStaffAuth =
      !!authResult &&
      (authResult.user.role === 'admin' || authResult.user.role === 'guru');
    if (!isStaffAuth) {
      const allModules = readStoredModules();
      const driveItems = Array.isArray(allModules.drive?.items)
        ? (allModules.drive.items as Array<{
            url?: string;
            isProtected?: boolean;
          }>)
        : [];
      const isProtectedDriveFolder = driveItems.some(
        (item) =>
          item?.isProtected === true &&
          typeof item?.url === 'string' &&
          extractFolderId(item.url) === folderId
      );
      if (isProtectedDriveFolder) {
        res.status(401).json({
          error:
            'Folder Hasil Ujian ini diproteksi. Silakan login sebagai Guru atau Admin.',
          files: [],
        });
        return;
      }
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
    const { createServer: createViteServer } = await import('vite');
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

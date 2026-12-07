import { DriveFileItem } from '../data/defaultData';
import { clearDriveAccessToken } from '../firebase';

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Sesi izin Google Drive berakhir. Silakan hubungkan kembali.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

/**
 * Extract Google Drive folder ID from standard Drive folder URLs or IDs.
 */
export function extractDriveFolderId(urlOrId: string): string | null {
  const input = (urlOrId || '').trim();
  if (!input) return null;

  // Match /folders/<FOLDER_ID>
  const folderMatch = input.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch && folderMatch[1]) {
    return folderMatch[1];
  }

  // Match ?id=<FOLDER_ID> or &id=<FOLDER_ID>
  const queryMatch = input.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryMatch && queryMatch[1]) {
    return queryMatch[1];
  }

  // If raw ID without URL characters
  if (/^[a-zA-Z0-9_-]{10,}$/.test(input)) {
    return input;
  }

  return null;
}

function formatFileSize(bytesStr?: string): string {
  if (!bytesStr) return '-';
  const bytes = Number(bytesStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function formatDriveFileType(mimeType?: string, name?: string): string {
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
  if (mimeType?.startsWith('image/')) return 'Gambar';
  return 'Dokumen';
}

function formatModifiedDate(isoDate?: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '-';
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

interface GoogleDriveFileRaw {
  id: string;
  name: string;
  mimeType?: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  webContentLink?: string;
}

/**
 * Fetch live file list from a Google Drive folder using Google Drive API v3.
 */
export async function fetchDriveFolderFiles(
  folderUrl: string,
  accessToken: string
): Promise<DriveFileItem[]> {
  const folderId = extractDriveFolderId(folderUrl);
  if (!folderId) {
    throw new Error('ID folder Google Drive tidak ditemukan pada URL ini.');
  }

  const query = `'${folderId}' in parents and trashed = false`;
  const params = new URLSearchParams({
    q: query,
    fields:
      'files(id,name,mimeType,size,modifiedTime,webViewLink,webContentLink)',
    orderBy: 'folder,name',
    pageSize: '100',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (response.status === 401) {
    clearDriveAccessToken();
    throw new DriveAuthExpiredError();
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    const apiMessage = errBody?.error?.message;
    if (response.status === 404) {
      throw new Error(
        'Folder Google Drive tidak ditemukan atau akun Anda belum memiliki izin akses ke folder tersebut.'
      );
    }
    throw new Error(
      apiMessage || `Gagal membaca folder Google Drive (HTTP ${response.status}).`
    );
  }

  const data = (await response.json()) as { files?: GoogleDriveFileRaw[] };
  const rawFiles = data.files || [];

  return rawFiles.map((file) => ({
    id: file.id,
    name: file.name,
    type: formatDriveFileType(file.mimeType, file.name),
    size: formatFileSize(file.size),
    updated: formatModifiedDate(file.modifiedTime),
    webViewLink: file.webViewLink,
    webContentLink: file.webContentLink,
    mimeType: file.mimeType,
  }));
}

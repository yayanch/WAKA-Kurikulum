import { DriveFileItem } from '../data/defaultData';
import { clearDriveAccessToken, getAuthSessionToken } from '../firebase';

export class DriveAuthExpiredError extends Error {
  constructor(
    message = 'Sesi izin Google Drive berakhir. Silakan hubungkan kembali.'
  ) {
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

function mapRawDriveFiles(rawFiles: GoogleDriveFileRaw[]): DriveFileItem[] {
  return rawFiles.map((file) => {
    const viewLink =
      file.webViewLink ||
      (file.mimeType === 'application/vnd.google-apps.folder'
        ? `https://drive.google.com/drive/folders/${file.id}`
        : `https://drive.google.com/file/d/${file.id}/view`);

    let downloadLink = file.webContentLink;
    if (!downloadLink && file.id) {
      if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
        downloadLink = `https://docs.google.com/spreadsheets/d/${file.id}/export?format=xlsx`;
      } else if (file.mimeType === 'application/vnd.google-apps.document') {
        downloadLink = `https://docs.google.com/document/d/${file.id}/export?format=pdf`;
      } else if (file.mimeType === 'application/vnd.google-apps.presentation') {
        downloadLink = `https://docs.google.com/presentation/d/${file.id}/export?format=pdf`;
      } else if (file.mimeType !== 'application/vnd.google-apps.folder') {
        downloadLink = `https://drive.google.com/uc?export=download&id=${file.id}`;
      }
    }

    return {
      id: file.id,
      name: file.name,
      type: formatDriveFileType(file.mimeType, file.name),
      size: formatFileSize(file.size),
      updated: formatModifiedDate(file.modifiedTime),
      webViewLink: viewLink,
      webContentLink: downloadLink || viewLink,
      mimeType: file.mimeType,
    };
  });
}

export function getDirectDownloadUrl(
  file: DriveFileItem,
  fallbackFolderUrl: string
): string {
  if (file.webContentLink) return file.webContentLink;
  if (file.id) {
    if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
      return `https://docs.google.com/spreadsheets/d/${file.id}/export?format=xlsx`;
    }
    if (file.mimeType === 'application/vnd.google-apps.document') {
      return `https://docs.google.com/document/d/${file.id}/export?format=pdf`;
    }
    if (file.mimeType === 'application/vnd.google-apps.presentation') {
      return `https://docs.google.com/presentation/d/${file.id}/export?format=pdf`;
    }
    if (file.mimeType !== 'application/vnd.google-apps.folder') {
      return `https://drive.google.com/uc?export=download&id=${file.id}`;
    }
  }
  return file.webViewLink || fallbackFolderUrl;
}

/**
 * Fetch live file list from a publicly shared Google Drive folder ("Siapa saja yang memiliki link")
 * via our server proxy `/api/drive-folder`, requiring NO user login.
 */
export async function fetchPublicDriveFolderFiles(
  folderUrl: string
): Promise<DriveFileItem[] | null> {
  const folderId = extractDriveFolderId(folderUrl);
  if (!folderId || folderId.startsWith('1SMKN6Garut_')) {
    return null;
  }

  try {
    const headers: Record<string, string> = {};
    const sessionToken = getAuthSessionToken();
    if (sessionToken) {
      headers['Authorization'] = `Bearer ${sessionToken}`;
    }
    const response = await fetch(
      `/api/drive-folder?folderId=${encodeURIComponent(folderId)}`,
      {
        credentials: 'include',
        headers,
      }
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as { files?: DriveFileItem[] };
    if (Array.isArray(data.files)) {
      return data.files;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Fetch live file list from a Google Drive folder using an OAuth access token.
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
      apiMessage ||
        `Gagal membaca folder Google Drive (HTTP ${response.status}).`
    );
  }

  const data = (await response.json()) as { files?: GoogleDriveFileRaw[] };
  return mapRawDriveFiles(data.files || []);
}

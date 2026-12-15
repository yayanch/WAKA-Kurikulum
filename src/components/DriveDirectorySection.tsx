import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Folder,
  FolderPlus,
  Link2,
  Lock,
  LogIn,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { DriveFileItem, DriveFolderItem } from '../data/defaultData';
import {
  DriveAuthExpiredError,
  extractDriveFolderId,
  fetchDriveFolderFiles,
  fetchPublicDriveFolderFiles,
} from '../utils/googleDrive';

interface CategoryOption {
  value: string;
  label: string;
}

interface DriveDirectorySectionProps {
  sectionId: 'nilai' | 'lainnya';
  title: string;
  isActiveTab: boolean;
  folders: DriveFolderItem[];
  isRestricted: boolean;
  canAccessProtected?: boolean;
  canEdit: boolean;
  canReset: boolean;
  canPersistSync: boolean;
  driveAccessToken: string | null;
  onDriveAuthExpired: () => void;
  activeInlineFolderId: number | null;
  onOpenInlineFolder: (folderId: number | null) => void;
  filterTahun: string;
  onFilterTahunChange: (tahun: string) => void;
  filterSemester: string;
  onFilterSemesterChange: (semester: string) => void;
  categoryLabel: string;
  allCategoriesLabel: string;
  categoryOptions: CategoryOption[];
  searchPlaceholder: string;
  emptyTitle: string;
  emptySubtitle: string;
  onOpenAddModal: () => void;
  onOpenEditModal: (folderId: number) => void;
  onRequestDelete: (folderId: number) => void;
  onResetDefault: () => void;
  onOpenAddFileLinkModal?: (folderId: number | null) => void;
  onOpenEditFileLinkModal?: (
    folderId: number,
    fileIndex: number,
    file: DriveFileItem
  ) => void;
  onDeleteFileLink?: (
    folderId: number,
    fileIndex: number,
    file: DriveFileItem
  ) => void;
  onFoldersSynced: (
    updatedFolders: DriveFolderItem[],
    persistToBackend: boolean
  ) => void;
  onOpenLogin?: () => void;
  onBackHome?: () => void;
  onToggleFolderProtection?: (folderId: number) => void;
  onToggleFileHidden?: (folderId: number, fileIndex: number) => void;
  showToast: (message: string) => void;
}

export const DriveDirectorySection: React.FC<DriveDirectorySectionProps> = ({
  sectionId,
  title,
  isActiveTab,
  folders,
  isRestricted,
  canAccessProtected,
  canEdit,
  canReset,
  canPersistSync,
  driveAccessToken,
  onDriveAuthExpired,
  activeInlineFolderId,
  onOpenInlineFolder,
  filterTahun,
  onFilterTahunChange,
  filterSemester,
  onFilterSemesterChange,
  categoryLabel,
  allCategoriesLabel,
  categoryOptions,
  searchPlaceholder,
  emptyTitle,
  emptySubtitle,
  onOpenAddModal,
  onOpenEditModal,
  onRequestDelete,
  onResetDefault,
  onOpenAddFileLinkModal,
  onOpenEditFileLinkModal,
  onDeleteFileLink,
  onFoldersSynced,
  onOpenLogin,
  onBackHome,
  onToggleFolderProtection,
  onToggleFileHidden,
  showToast,
}) => {
  const isNilai = sectionId === 'nilai';
  const idPrefix = isNilai ? 'drive' : 'lainnya';
  const hasProtectedAccess = canAccessProtected ?? !isRestricted;
  const isFolderLocked = (folder: DriveFolderItem | null | undefined) =>
    Boolean(folder?.isProtected && !hasProtectedAccess);

  const [filterSearch, setFilterSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState('ALL');
  const [inlineFileSearch, setInlineFileSearch] = useState('');
  const [inlineFilePage, setInlineFilePage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const [liveDriveFilesMap, setLiveDriveFilesMap] = useState<
    Record<number, DriveFileItem[]>
  >({});
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [driveFetchError, setDriveFetchError] = useState<string | null>(null);
  const syncedDriveUrlsRef = useRef<Set<string>>(new Set());
  const foldersRef = useRef(folders);
  foldersRef.current = folders;

  // Reset transient live-file caches when restricted/logged out or protected access changes
  useEffect(() => {
    if (isRestricted || !hasProtectedAccess) {
      setLiveDriveFilesMap((prev) => {
        if (isRestricted) return {};
        const next: Record<number, DriveFileItem[]> = {};
        for (const f of foldersRef.current) {
          if (!f.isProtected && prev[f.id]) {
            next[f.id] = prev[f.id];
          }
        }
        return next;
      });
      setDriveFetchError(null);
      syncedDriveUrlsRef.current.clear();
    }
  }, [isRestricted, hasProtectedAccess]);

  // Clear inline search & reset page whenever folder changes
  useEffect(() => {
    setInlineFileSearch('');
    setInlineFilePage(1);
  }, [activeInlineFolderId]);

  // Reset page on search change or items per page change
  useEffect(() => {
    setInlineFilePage(1);
  }, [inlineFileSearch, itemsPerPage]);

  const driveSearchTerms = filterSearch
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const matchesFolderFilters = (folder: DriveFolderItem) => {
    const matchTahun =
      filterTahun === 'ALL' ||
      (folder.tahun || '').toLowerCase().includes(filterTahun.toLowerCase());
    const matchSem =
      filterSemester === 'ALL' ||
      (folder.semester || 'Ganjil').trim().toLowerCase() ===
        filterSemester.trim().toLowerCase();
    const matchJenis =
      filterJenis === 'ALL' ||
      (folder.jenis || '').trim().toLowerCase() ===
        filterJenis.trim().toLowerCase();
    return matchTahun && matchSem && matchJenis;
  };

  const filteredFolders = folders.filter((folder) => {
    if (!matchesFolderFilters(folder)) return false;
    if (driveSearchTerms.length === 0) return true;

    const folderFiles = liveDriveFilesMap[folder.id] ?? folder.files ?? [];
    const folderMetaText = [
      folder.judul,
      folder.keterangan,
      folder.jenis,
      folder.tahun,
      folder.semester,
      folder.kelas,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const folderMatches = driveSearchTerms.every((term) =>
      folderMetaText.includes(term)
    );
    if (folderMatches) return true;

    if (isFolderLocked(folder)) return false;

    return folderFiles.some((file) => {
      const fileText = [file.name, file.type || ''].join(' ').toLowerCase();
      return driveSearchTerms.every((term) => fileText.includes(term));
    });
  });

  const matchedFiles: { folder: DriveFolderItem; file: DriveFileItem }[] =
    driveSearchTerms.length === 0
      ? []
      : folders.flatMap((folder) => {
          if (isFolderLocked(folder) || !matchesFolderFilters(folder)) {
            return [];
          }
          const folderFiles =
            liveDriveFilesMap[folder.id] ?? folder.files ?? [];
          return folderFiles
            .filter((file) => {
              const fileText = [file.name, file.type || '']
                .join(' ')
                .toLowerCase();
              return driveSearchTerms.every((term) => fileText.includes(term));
            })
            .map((file) => ({ folder, file }));
        });

  const activeInlineFolder =
    activeInlineFolderId !== null
      ? folders.find((f) => f.id === activeInlineFolderId) || null
      : null;

  const activeInlineFolderFiles: DriveFileItem[] = activeInlineFolder
    ? (() => {
        const rawFiles =
          liveDriveFilesMap[activeInlineFolder.id] !== undefined
            ? liveDriveFilesMap[activeInlineFolder.id]
            : activeInlineFolder.files || [];
        if (canEdit) return rawFiles;
        return rawFiles.filter((f) => !f.isHidden);
      })()
    : [];

  const inlineSearchTerms = inlineFileSearch
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const activeInlineFolderFilesWithIndex = activeInlineFolderFiles.map(
    (file, originalIndex) => ({ file, originalIndex })
  );

  const filteredInlineFolderFiles: {
    file: DriveFileItem;
    originalIndex: number;
  }[] =
    inlineSearchTerms.length === 0
      ? activeInlineFolderFilesWithIndex
      : activeInlineFolderFilesWithIndex.filter(({ file }) => {
          const fileText = [file.name, file.type || '', file.updated || '']
            .join(' ')
            .toLowerCase();
          return inlineSearchTerms.every((term) => fileText.includes(term));
        });

  const totalPages = Math.ceil(filteredInlineFolderFiles.length / itemsPerPage) || 1;
  const paginatedInlineFolderFiles = filteredInlineFolderFiles.slice(
    (inlineFilePage - 1) * itemsPerPage,
    inlineFilePage * itemsPerPage
  );

  const activeInlineFolderIdExtracted = activeInlineFolder
    ? extractDriveFolderId(activeInlineFolder.url)
    : null;

  const isActiveFolderLiveSynced = activeInlineFolder
    ? liveDriveFilesMap[activeInlineFolder.id] !== undefined
    : false;

  const loadFolderFilesFromDrive = async (
    folder: DriveFolderItem,
    token: string | null
  ) => {
    if (isRestricted || isFolderLocked(folder)) return;
    const folderId = extractDriveFolderId(folder.url);
    if (!folderId || folderId.startsWith('1SMKN6Garut_')) {
      setDriveFetchError(null);
      return;
    }

    setIsLoadingDriveFiles(true);
    setDriveFetchError(null);
    try {
      let files: DriveFileItem[] | null = null;

      if (token) {
        try {
          files = await fetchDriveFolderFiles(folder.url, token);
        } catch (err) {
          if (err instanceof DriveAuthExpiredError) {
            onDriveAuthExpired();
          }
          files = await fetchPublicDriveFolderFiles(folder.url);
        }
      } else {
        files = await fetchPublicDriveFolderFiles(folder.url);
      }

      if (files !== null) {
        const manualFiles = (folder.files || []).filter((f) => f.isManualLink);
        const mergedFiles = [...manualFiles, ...files];
        setLiveDriveFilesMap((prev) => ({
          ...prev,
          [folder.id]: mergedFiles,
        }));
        const prevJson = JSON.stringify(folder.files || []);
        const nextJson = JSON.stringify(mergedFiles);
        if (prevJson !== nextJson) {
          const updatedFolders = foldersRef.current.map((f) =>
            f.id === folder.id ? { ...f, files: mergedFiles } : f
          );
          onFoldersSynced(updatedFolders, canPersistSync);
        }
      }
    } catch (err) {
      if (!isRestricted) {
        setDriveFetchError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar file dari Google Drive.'
        );
      }
    } finally {
      setIsLoadingDriveFiles(false);
    }
  };

  useEffect(() => {
    if (!activeInlineFolder || isFolderLocked(activeInlineFolder)) {
      setDriveFetchError(null);
      return;
    }
    loadFolderFilesFromDrive(activeInlineFolder, driveAccessToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeInlineFolder?.id,
    activeInlineFolder?.url,
    driveAccessToken,
    isRestricted,
    hasProtectedAccess,
  ]);

  // Background public sync for Google Drive folders so file-name search works across all folders
  useEffect(() => {
    if (isRestricted) return;
    let cancelled = false;
    const foldersToSync = folders.filter((folder) => {
      if (isFolderLocked(folder)) return false;
      const fid = extractDriveFolderId(folder.url);
      const syncKey = `${folder.id}:${folder.url}`;
      return (
        fid &&
        !fid.startsWith('1SMKN6Garut_') &&
        !syncedDriveUrlsRef.current.has(syncKey)
      );
    });

    if (foldersToSync.length === 0) return;

    foldersToSync.forEach((folder) => {
      syncedDriveUrlsRef.current.add(`${folder.id}:${folder.url}`);
    });

    (async () => {
      const updates: Record<number, DriveFileItem[]> = {};
      await Promise.all(
        foldersToSync.map(async (folder) => {
          const publicFiles = await fetchPublicDriveFolderFiles(folder.url);
          if (publicFiles !== null) {
            const manualFiles = (folder.files || []).filter(
              (f) => f.isManualLink
            );
            updates[folder.id] = [...manualFiles, ...publicFiles];
          }
        })
      );

      if (cancelled) {
        foldersToSync.forEach((folder) => {
          syncedDriveUrlsRef.current.delete(`${folder.id}:${folder.url}`);
        });
        return;
      }

      if (Object.keys(updates).length === 0) return;

      setLiveDriveFilesMap((prev) => ({ ...prev, ...updates }));

      let hasChanges = false;
      const next = foldersRef.current.map((f) => {
        const syncedFiles = updates[f.id];
        if (!syncedFiles) return f;
        if (JSON.stringify(f.files || []) !== JSON.stringify(syncedFiles)) {
          hasChanges = true;
          return { ...f, files: syncedFiles };
        }
        return f;
      });
      if (hasChanges) {
        onFoldersSynced(next, canPersistSync);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folders, isRestricted, hasProtectedAccess]);

  const buildFileLinks = (file: DriveFileItem, fallbackFolderUrl: string) => {
    const rawCandidate = file.webViewLink || fallbackFolderUrl;
    const viewHref = /^https?:\/\//i.test(rawCandidate)
      ? rawCandidate
      : /^https?:\/\//i.test(fallbackFolderUrl)
      ? fallbackFolderUrl
      : '#';
    const pathMatch = viewHref.match(/\/d\/([a-zA-Z0-9_-]{10,128})/);
    const queryMatch = viewHref.match(/[?&]id=([a-zA-Z0-9_-]{10,128})/);
    const resolvedFileId =
      file.id || (pathMatch ? pathMatch[1] : queryMatch ? queryMatch[1] : '');
    const rawDownload =
      file.webContentLink ||
      (resolvedFileId && file.type !== 'Folder'
        ? viewHref.includes('docs.google.com/spreadsheets')
          ? `https://docs.google.com/spreadsheets/d/${resolvedFileId}/export?format=xlsx`
          : viewHref.includes('docs.google.com/document')
          ? `https://docs.google.com/document/d/${resolvedFileId}/export?format=pdf`
          : viewHref.includes('docs.google.com/presentation')
          ? `https://docs.google.com/presentation/d/${resolvedFileId}/export?format=pdf`
          : `https://drive.google.com/uc?export=download&id=${resolvedFileId}`
        : viewHref);
    const downloadHref = /^https?:\/\//i.test(rawDownload)
      ? rawDownload
      : viewHref;
    return { viewHref, downloadHref };
  };



  return (
    <section
      id={`tab-${sectionId}`}
      className={`tab-content space-y-6 ${isActiveTab ? '' : 'hidden'}`}
    >
      <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
        {/* Header & Kontrol Admin */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white">
              {title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canEdit && (
              <div
                id={isNilai ? 'admin-drive-actions' : 'admin-lainnya-actions'}
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                >
                  <FolderPlus className="w-4 h-4" />+ Tambah Folder Drive
                </button>
                {onOpenAddFileLinkModal && (
                  <button
                    type="button"
                    id={`btn-add-${idPrefix}-file-link`}
                    onClick={() =>
                      onOpenAddFileLinkModal(activeInlineFolderId)
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                  >
                    <Link2 className="w-4 h-4" />+ Tambah Link File Drive
                  </button>
                )}
                {canReset && (
                  <button
                    type="button"
                    onClick={onResetDefault}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {isRestricted ? (
          <div
            id="nilai-restricted-gate"
            className="py-12 px-5 text-center rounded-2xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/60 dark:bg-slate-900/50 space-y-4 mt-5"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-600/20">
              <Lock className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h3 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white">
                Akses Hasil Ujian Terbatas
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Halaman dan folder Hasil Ujian hanya dapat dilihat oleh akun{' '}
                <span className="font-bold text-navy-900 dark:text-white">
                  Guru
                </span>{' '}
                atau{' '}
                <span className="font-bold text-navy-900 dark:text-white">
                  Admin
                </span>
                . Silakan login terlebih dahulu untuk melanjutkan.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {onOpenLogin && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </button>
              )}
              {onBackHome && (
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Beranda
                </button>
              )}
            </div>
          </div>
        ) : activeInlineFolder === null ? (
          <>
            {/* Baris Filter Pencarian & Kategori */}
            <div
              id={`${idPrefix}-filter-bar`}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-5"
            >
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  id={`filter-${idPrefix}-search`}
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {filterSearch && (
                  <button
                    type="button"
                    onClick={() => setFilterSearch('')}
                    aria-label="Hapus kata kunci pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <select
                id={`filter-${idPrefix}-tahun`}
                value={filterTahun}
                onChange={(e) => onFilterTahunChange(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="ALL">Semua Tahun Ajaran</option>
                <option value="2026/2027">TA 2026/2027</option>
                <option value="2025/2026">TA 2025/2026</option>
                <option value="2024/2025">TA 2024/2025</option>
              </select>
              <select
                id={`filter-${idPrefix}-semester`}
                value={filterSemester}
                onChange={(e) => onFilterSemesterChange(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="ALL">Semua Semester</option>
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
              <select
                id={`filter-${idPrefix}-jenis`}
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="ALL">{allCategoriesLabel}</option>
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Hasil Pencarian Langsung File */}
            {driveSearchTerms.length > 0 && matchedFiles.length > 0 && (
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                    File {title} Ditemukan ({matchedFiles.length})
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Klik folder untuk membuka semua file di dalamnya
                  </span>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto rounded-xl border border-sky-200 dark:border-sky-800/70">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-sky-50 dark:bg-slate-800/90 text-navy-900 dark:text-slate-200 text-xs uppercase tracking-wider border-b border-sky-200 dark:border-slate-700">
                        <th className="py-3 px-4">Nama File</th>
                        <th className="py-3 px-3">Folder Asal</th>
                        <th className="py-3 px-3">Format</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/85 dark:bg-slate-900/60">
                      {matchedFiles.map(({ folder, file }, idx) => {
                        const { viewHref, downloadHref } = buildFileLinks(
                          file,
                          folder.url
                        );
                        return (
                          <tr
                            key={`${folder.id}-${file.id || file.name}-${idx}`}
                            className="hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition-colors"
                          >
                            <td className="py-3 px-4 font-semibold text-navy-900 dark:text-white">
                              <div className="flex items-center gap-2.5">
                                {file.type === 'Folder' ? (
                                  <Folder className="w-4 h-4 text-sky-600 shrink-0" />
                                ) : (
                                  <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
                                )}
                                <a
                                  href={viewHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                                >
                                  {file.name}
                                </a>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-xs">
                              <button
                                type="button"
                                onClick={() => onOpenInlineFolder(folder.id)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-100/80 hover:bg-sky-200/80 dark:bg-sky-900/40 dark:hover:bg-sky-900/70 text-sky-800 dark:text-sky-300 font-semibold transition-colors text-left"
                              >
                                <Folder className="w-3.5 h-3.5 shrink-0" />
                                <span className="line-clamp-1">
                                  {folder.judul}
                                </span>
                              </button>
                            </td>
                            <td className="py-3 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {file.type || 'Dokumen'}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                                              <a
                                  href={viewHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Lihat di Google Drive"
                                  className="p-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white shadow-sm inline-flex items-center justify-center transition-colors"
                                >
                                  <Eye className="w-4 h-4" />
                                </a>
                                <a
                                  href={downloadHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() =>
                                    showToast(`Mengunduh ${file.name}...`)
                                  }
                                  title="Download File"
                                  className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm inline-flex items-center justify-center transition-colors"
                                >
                                  <Download className="w-4 h-4" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-2.5">
                  {matchedFiles.map(({ folder, file }, idx) => {
                    const { viewHref, downloadHref } = buildFileLinks(
                      file,
                      folder.url
                    );
                    return (
                      <div
                        key={`${folder.id}-${file.id || file.name}-${idx}`}
                        className="p-3.5 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-sky-200 dark:border-sky-800/70 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <a
                            href={viewHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-xs font-bold text-navy-900 dark:text-white truncate hover:text-sky-600 dark:hover:text-sky-400"
                          >
                            {file.name}
                          </a>
                          <button
                            type="button"
                            onClick={() => onOpenInlineFolder(folder.id)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline text-left max-w-full"
                          >
                            <Folder className="w-3 h-3 shrink-0" />
                            <span className="truncate">{folder.judul}</span>
                          </button>
                        </div>
                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          <a
                            href={viewHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Lihat di Google Drive"
                            className="p-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white"
                          >
                            <Eye className="w-4 h-4" />
                          </a>
                          <a
                            href={downloadHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              showToast(`Mengunduh ${file.name}...`)
                            }
                            title="Download File"
                            className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Direktori Folder Google Drive: List pada Mode Desktop & Kartu pada Mode Mobile */}
            <div id={`${idPrefix}-folders-grid`} className="mt-6">
              {filteredFolders.length === 0 ? (
                <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30 space-y-3">
                  <div>
                    <p className="text-sm font-bold text-navy-900 dark:text-white">
                      {emptyTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {emptySubtitle}
                    </p>
                  </div>
                  {(filterSearch ||
                    filterTahun !== 'ALL' ||
                    filterSemester !== 'ALL' ||
                    filterJenis !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterSearch('');
                        onFilterTahunChange('ALL');
                        onFilterSemesterChange('ALL');
                        setFilterJenis('ALL');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Pencarian & Filter
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                          <th className="py-3.5 px-4">Folder {title}</th>
                          <th className="py-3.5 px-3 text-center">
                            {categoryLabel}
                          </th>
                          <th className="py-3.5 px-3">Tahun Ajaran</th>
                          <th className="py-3.5 px-3">Semester</th>
                          <th className="py-3.5 px-3 text-center">Isi File</th>
                          {canEdit && (
                            <th className="py-3.5 px-4 text-right">Aksi</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/70 dark:bg-slate-900/50">
                        {filteredFolders.map((folder) => {
                          const locked = isFolderLocked(folder);
                          const fileCount = (
                            liveDriveFilesMap[folder.id] ??
                            folder.files ??
                            []
                          ).length;
                          return (
                            <tr
                              key={folder.id}
                              onClick={() => onOpenInlineFolder(folder.id)}
                              className="cursor-pointer hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition-colors"
                            >
                              <td className="py-3.5 px-4">
                                <div className="flex items-start gap-3">
                                  <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                      folder.isProtected
                                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                                        : 'bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400'
                                    }`}
                                  >
                                    {folder.isProtected ? (
                                      <Lock className="w-4 h-4" />
                                    ) : (
                                      <Folder className="w-5 h-5" />
                                    )}
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="font-bold text-navy-900 dark:text-white leading-snug">
                                        {folder.judul}
                                      </p>
                                      {folder.isProtected && (
                                        <span
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                            locked
                                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                                              : 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                                          }`}
                                        >
                                          <Lock className="w-2.5 h-2.5" />
                                          {locked ? 'Diproteksi' : 'Terproteksi'}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                      {folder.keterangan}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300">
                                  {folder.jenis}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-xs font-semibold whitespace-nowrap">
                                {folder.tahun}
                              </td>
                              <td className="py-3.5 px-3 text-xs font-semibold whitespace-nowrap">
                                Semester {folder.semester || 'Ganjil'}
                              </td>
                              <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                {locked ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-100/90 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                                    <Lock className="w-3 h-3" />
                                    Terkunci
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {fileCount} File
                                  </span>
                                )}
                              </td>
                              {canEdit && (
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {isNilai && onToggleFolderProtection && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onToggleFolderProtection(folder.id);
                                        }}
                                        title={
                                          folder.isProtected
                                            ? 'Buka Proteksi Folder (Jadikan Publik)'
                                            : 'Proteksi Folder (Wajib Login Guru / Admin)'
                                        }
                                        className={`p-2 rounded-xl transition-colors ${
                                          folder.isProtected
                                            ? 'bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                        }`}
                                      >
                                        {folder.isProtected ? (
                                          <Lock className="w-4 h-4" />
                                        ) : (
                                          <Unlock className="w-4 h-4" />
                                        )}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenEditModal(folder.id);
                                      }}
                                      title="Edit Folder"
                                      className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onRequestDelete(folder.id);
                                      }}
                                      title="Hapus Folder"
                                      className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredFolders.map((folder) => {
                      const locked = isFolderLocked(folder);
                      const fileCount = (
                        liveDriveFilesMap[folder.id] ??
                        folder.files ??
                        []
                      ).length;
                      return (
                        <div
                          key={folder.id}
                          onClick={() => onOpenInlineFolder(folder.id)}
                          className="cursor-pointer glass-subcard p-4 rounded-2xl space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                  folder.isProtected
                                    ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                                    : 'bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400'
                                }`}
                              >
                                {folder.isProtected ? (
                                  <Lock className="w-5 h-5" />
                                ) : (
                                  <Folder className="w-5 h-5" />
                                )}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                  <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300">
                                    {folder.jenis}
                                  </span>
                                  {folder.isProtected && (
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                        locked
                                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                                          : 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                                      }`}
                                    >
                                      <Lock className="w-2.5 h-2.5" />
                                      {locked ? 'Diproteksi' : 'Terproteksi'}
                                    </span>
                                  )}
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {folder.tahun} • Smt{' '}
                                    {folder.semester || 'Ganjil'}
                                  </span>
                                </div>
                                <h3 className="text-sm font-bold text-navy-900 dark:text-white leading-snug">
                                  {folder.judul}
                                </h3>
                              </div>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {folder.keterangan}
                          </p>
                          <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                            {locked ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                <Lock className="w-3.5 h-3.5" />
                                Perlu Login Guru / Admin
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {fileCount} File Tersedia
                              </span>
                            )}
                            {canEdit && (
                              <div className="inline-flex items-center gap-1.5">
                                {isNilai && onToggleFolderProtection && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleFolderProtection(folder.id);
                                    }}
                                    title={
                                      folder.isProtected
                                        ? 'Buka Proteksi Folder (Jadikan Publik)'
                                        : 'Proteksi Folder (Wajib Login Guru / Admin)'
                                    }
                                    className={`p-2 rounded-xl ${
                                      folder.isProtected
                                        ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                  >
                                    {folder.isProtected ? (
                                      <Lock className="w-4 h-4" />
                                    ) : (
                                      <Unlock className="w-4 h-4" />
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenEditModal(folder.id);
                                  }}
                                  title="Edit Folder"
                                  className="p-2 rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRequestDelete(folder.id);
                                  }}
                                  title="Hapus Folder"
                                  className="p-2 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          /* Tampilan Isi Folder & Pratinjau Dokumen Menyatu di Dalam Halaman */
          <div id={`${idPrefix}-inline-view`} className="mt-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-sky-50/80 dark:bg-slate-900/80 border border-sky-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onOpenInlineFolder(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-navy-900 dark:text-white border border-slate-300 dark:border-slate-600 text-xs font-bold shadow-sm transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Daftar Folder
                </button>
                <div className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2 flex-wrap">
                  <span>
                    {title} <span className="mx-1 text-slate-400">/</span>{' '}
                    <span className="text-sky-700 dark:text-sky-400">
                      {activeInlineFolder.judul}
                    </span>
                  </span>
                  {activeInlineFolder.isProtected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                      <Lock className="w-2.5 h-2.5" />
                      Terproteksi
                    </span>
                  )}
                </div>
              </div>
              {!isFolderLocked(activeInlineFolder) && (
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {canEdit && onOpenAddFileLinkModal && (
                    <button
                      type="button"
                      id={`btn-inline-add-${idPrefix}-file-link`}
                      onClick={() =>
                        onOpenAddFileLinkModal(activeInlineFolder.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <Link2 className="w-3.5 h-3.5" />+ Tambah Link File Drive
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isLoadingDriveFiles}
                    onClick={async () => {
                      await loadFolderFilesFromDrive(
                        activeInlineFolder,
                        driveAccessToken
                      );
                      showToast('Daftar file diperbarui dari Google Drive.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-slate-600 text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        isLoadingDriveFiles ? 'animate-spin' : ''
                      }`}
                    />
                    Muat Ulang Drive
                  </button>
                </div>
              )}
            </div>

            {isFolderLocked(activeInlineFolder) ? (
              <div
                id="folder-restricted-gate"
                className="py-12 px-5 text-center rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/60 dark:bg-slate-900/50 space-y-4"
              >
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="max-w-md mx-auto space-y-1.5">
                  <h3 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white">
                    Folder Hasil Ujian Diproteksi
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Isi folder{' '}
                    <span className="font-bold text-navy-900 dark:text-white">
                      {activeInlineFolder.judul}
                    </span>{' '}
                    hanya dapat diakses oleh akun{' '}
                    <span className="font-bold text-navy-900 dark:text-white">
                      Guru
                    </span>{' '}
                    atau{' '}
                    <span className="font-bold text-navy-900 dark:text-white">
                      Admin
                    </span>
                    . Silakan login terlebih dahulu untuk membuka folder ini.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {onOpenLogin && (
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                    >
                      <LogIn className="w-4 h-4" />
                      Login
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenInlineFolder(null)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Kembali ke Daftar Folder
                  </button>
                </div>
              </div>
            ) : (
              <>
                {driveFetchError && !isRestricted && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="font-bold">
                      Tidak dapat memuat daftar file langsung dari Google Drive
                    </p>
                    <p className="mt-0.5">{driveFetchError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    loadFolderFilesFromDrive(
                      activeInlineFolder,
                      driveAccessToken
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 self-start sm:self-auto"
                >
                  Coba Lagi
                </button>
              </div>
            )}

            {isLoadingDriveFiles ? (
              <div className="py-12 px-4 text-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 space-y-2.5">
                <RefreshCw className="w-6 h-6 text-sky-600 animate-spin mx-auto" />
                <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Mengambil daftar file langsung dari Google Drive...
                </p>
              </div>
            ) : activeInlineFolderFiles.length === 0 ? (
              !isActiveFolderLiveSynced && activeInlineFolderIdExtracted ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shadow-sm">
                  <iframe
                    src={`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
                      activeInlineFolderIdExtracted
                    )}#list`}
                    title={activeInlineFolder.judul}
                    className="w-full h-[460px] border-0 bg-white"
                  />
                </div>
              ) : (
                <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-500">
                  {isActiveFolderLiveSynced
                    ? 'Folder Google Drive ini masih kosong atau belum ada file di dalamnya.'
                    : 'Belum ada daftar file yang dicantumkan di dalam folder ini.'}
                </div>
              )
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      id={`inline-${idPrefix}-search`}
                      value={inlineFileSearch}
                      onChange={(e) => setInlineFileSearch(e.target.value)}
                      placeholder="Cari nama file di dalam folder ini..."
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    {inlineFileSearch && (
                      <button
                        type="button"
                        onClick={() => setInlineFileSearch('')}
                        aria-label="Hapus pencarian file"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Tampil:</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => setItemsPerPage(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value={5}>5 per halaman</option>
                      <option value={10}>10 per halaman (Default)</option>
                      <option value={20}>20 per halaman</option>
                      <option value={50}>50 per halaman</option>
                    </select>
                  </div>
                </div>

                {filteredInlineFolderFiles.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30 space-y-2.5">
                    <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                      File dengan kata kunci &quot;{inlineFileSearch}&quot; tidak
                      ditemukan di folder ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => setInlineFileSearch('')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Tampilkan Semua File
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                            <th className="py-3 px-4">Nama Dokumen / File</th>
                            <th className="py-3 px-3">Format</th>
                            <th className="py-3 px-3">Ukuran</th>
                            <th className="py-3 px-3">Diperbarui</th>
                            <th className="py-3 px-4 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/70 dark:bg-slate-900/50">
                          {paginatedInlineFolderFiles.map(
                            ({ file, originalIndex }) => {
                              const { viewHref, downloadHref } = buildFileLinks(
                                file,
                                activeInlineFolder.url
                              );
                              return (
                                <tr
                                  key={file.id || originalIndex}
                                  className="hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition-colors"
                                >
                                  <td className="py-3 px-4 font-semibold text-navy-900 dark:text-white flex items-center gap-2.5">
                                    {file.type === 'Folder' ? (
                                      <Folder className="w-4 h-4 text-sky-600 shrink-0" />
                                    ) : (
                                      <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
                                    )}
                                    <a
                                      href={viewHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                                    >
                                      {file.name}
                                    </a>
                                  </td>
                                  <td className="py-3 px-3 text-xs font-semibold">
                                    {file.type || 'Dokumen'}
                                  </td>
                                  <td className="py-3 px-3 text-xs text-slate-500">
                                    {file.size || '-'}
                                  </td>
                                  <td className="py-3 px-3 text-xs text-slate-500">
                                    {file.updated || '-'}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <div className="inline-flex items-center justify-end gap-1.5">
                                      <a
                                        href={viewHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="Lihat di Google Drive"
                                        className="p-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white shadow-sm inline-flex items-center justify-center transition-colors"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </a>
                                      <a
                                        href={downloadHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() =>
                                          showToast(`Mengunduh ${file.name}...`)
                                        }
                                        title="Download File"
                                        className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm inline-flex items-center justify-center transition-colors"
                                      >
                                        <Download className="w-4 h-4" />
                                      </a>
                                      {canEdit &&
                                        onOpenEditFileLinkModal &&
                                        onDeleteFileLink && (
                                          <>
                                            {isNilai && onToggleFileHidden && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onToggleFileHidden(
                                                    activeInlineFolder.id,
                                                    originalIndex
                                                  )
                                                }
                                                title={
                                                  file.isHidden
                                                    ? 'Tampilkan File (Batalkan Sembunyi)'
                                                    : 'Sembunyikan File dari Pengunjung'
                                                }
                                                className={`p-2 rounded-xl transition-colors ${
                                                  file.isHidden
                                                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                                }`}
                                              >
                                                {file.isHidden ? (
                                                  <EyeOff className="w-4 h-4" />
                                                ) : (
                                                  <Eye className="w-4 h-4" />
                                                )}
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                onOpenEditFileLinkModal(
                                                  activeInlineFolder.id,
                                                  originalIndex,
                                                  file
                                                )
                                              }
                                              title="Edit Link File"
                                              className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                                            >
                                              <Edit3 className="w-4 h-4" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                onDeleteFileLink(
                                                  activeInlineFolder.id,
                                                  originalIndex,
                                                  file
                                                )
                                              }
                                              title="Hapus Link File"
                                              className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                                            >
                                              <Trash2 className="w-4 h-4" />
                                            </button>
                                          </>
                                        )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            }
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="md:hidden space-y-2.5">
                      {paginatedInlineFolderFiles.map(
                        ({ file, originalIndex }) => {
                          const { viewHref, downloadHref } = buildFileLinks(
                            file,
                            activeInlineFolder.url
                          );
                          return (
                            <div
                              key={file.id || originalIndex}
                              className="p-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={viewHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block text-xs font-bold text-navy-900 dark:text-white truncate hover:text-sky-600 dark:hover:text-sky-400"
                                  >
                                    {file.name}
                                  </a>
                                  {file.isHidden && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 shrink-0">
                                      Disembunyikan
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {file.type || 'Dokumen'} • {file.size || '-'}{' '}
                                  • {file.updated || '-'}
                                </p>
                              </div>
                              <div className="inline-flex items-center gap-1.5 shrink-0">
                                <a
                                  href={viewHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Lihat di Google Drive"
                                  className="p-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white"
                                >
                                  <Eye className="w-4 h-4" />
                                </a>
                                <a
                                  href={downloadHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() =>
                                    showToast(`Mengunduh ${file.name}...`)
                                  }
                                  title="Download File"
                                  className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  <Download className="w-4 h-4" />
                                </a>
                                 {canEdit &&
                                  onOpenEditFileLinkModal &&
                                  onDeleteFileLink && (
                                    <>
                                      {isNilai && onToggleFileHidden && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onToggleFileHidden(
                                              activeInlineFolder.id,
                                              originalIndex
                                            )
                                          }
                                          title={
                                            file.isHidden
                                              ? 'Tampilkan File (Batalkan Sembunyi)'
                                              : 'Sembunyikan File dari Pengunjung'
                                          }
                                          className={`p-2 rounded-xl ${
                                            file.isHidden
                                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                          }`}
                                        >
                                          {file.isHidden ? (
                                            <EyeOff className="w-4 h-4" />
                                          ) : (
                                            <Eye className="w-4 h-4" />
                                          )}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onOpenEditFileLinkModal(
                                            activeInlineFolder.id,
                                            originalIndex,
                                            file
                                          )
                                        }
                                        title="Edit Link File"
                                        className="p-2 rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                                      >
                                        <Edit3 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onDeleteFileLink(
                                            activeInlineFolder.id,
                                            originalIndex,
                                            file
                                          )
                                        }
                                        title="Hapus Link File"
                                        className="p-2 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </>
                )}

                {/* Paging Bar */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
                    <p className="text-slate-500 dark:text-slate-400">
                      Menampilkan halaman <span className="font-bold text-navy-900 dark:text-white">{inlineFilePage}</span> dari <span className="font-bold text-navy-900 dark:text-white">{totalPages}</span> ({filteredInlineFolderFiles.length} total file)
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={inlineFilePage <= 1}
                        onClick={() => setInlineFilePage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 transition-colors"
                      >
                        Sebelumnya
                      </button>
                      <div className="flex items-center gap-1 px-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                          const active = page === inlineFilePage;
                          if (
                            totalPages > 7 &&
                            Math.abs(page - inlineFilePage) > 2 &&
                            page !== 1 &&
                            page !== totalPages
                          ) {
                            if (Math.abs(page - inlineFilePage) === 3) {
                              return <span key={page} className="px-1 text-slate-400">...</span>;
                            }
                            return null;
                          }
                          return (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setInlineFilePage(page)}
                              className={`w-8 h-8 rounded-xl font-bold transition-all ${
                                active
                                  ? 'bg-sky-600 text-white shadow-sm'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={inlineFilePage >= totalPages}
                        onClick={() => setInlineFilePage((p) => Math.min(totalPages, p + 1))}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 transition-colors"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

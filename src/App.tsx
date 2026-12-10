/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  LogIn,
  LogOut,
  Moon,
  Sun,
  Menu,
  LayoutGrid,
  CalendarDays,
  Clock,
  Users,
  FolderOpen,
  FileText,
  UserCheck,
  Calendar,
  ArrowRight,
  UserCog,
  FileSpreadsheet,
  Upload,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Edit3,
  Search,
  FilePlus2,
  FolderPlus,
  Folder,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Palette,
  X,
  Newspaper,
  User,
  Image as ImageIcon,
  Eye,
  Table,
  Link2,
  ChevronLeft,
  ChevronRight,
  Type,
  Lock,
} from 'lucide-react';
import {
  TabId,
  KalenderItem,
  JadwalItem,
  StaffItem,
  DokumenItem,
  WaliKelasItem,
  DriveFolderItem,
  DriveFileItem,
  BeritaItem,
  LinkTerkaitItem,
  STORAGE_KEYS,
  DEFAULT_SOURCE_LABEL,
  defaultKalenderAkademikData,
  defaultJadwalPelajaranData,
  defaultStaffPengajarData,
  defaultDokumenKurikulumData,
  defaultWaliKelasData,
  defaultDriveFolders,
  defaultBeritaData,
  defaultLinkTerkaitData,
} from './data/defaultData';
import {
  exportKalenderTemplate,
  parseKalenderExcel,
  exportJadwalTemplate,
  parseJadwalExcel,
  exportStaffTemplate,
  parseStaffExcel,
  exportWaliKelasTemplate,
  parseWaliKelasExcel,
} from './utils/excelUtils';
import {
  AdminLoginModal,
  DeleteConfirmModal,
  KalenderModal,
  JadwalModal,
  StaffModal,
  DokumenModal,
  WaliKelasModal,
  DriveFolderModal,
  LogoSettingsModal,
  HeaderGradientColors,
  LinkTerkaitModal,
  FontSettingsModal,
  resolveLinkIconComponent,
} from './components/Modals';
import {
  DEFAULT_FONT_SETTINGS,
  FontId,
  PortalFontSettings,
  SITE_FONT_STORAGE_KEY,
  USER_FONT_STORAGE_KEY,
  applyFontSettingsToDocument,
  normalizeFontSettings,
} from './utils/fontSettings';
import { BeritaEditorPage } from './components/BeritaEditorPage';
import {
  auth,
  AuthSessionUser,
  fetchCurrentAuthSession,
  logoutAuthSession,
  onAuthStateChanged,
  fetchCurriculumModule,
  saveCurriculumModule,
  signInWithGoogleAndGetToken,
  signOutWithTokenClear,
  getDriveAccessToken,
} from './firebase';
import {
  fetchDriveFolderFiles,
  fetchPublicDriveFolderFiles,
  extractDriveFolderId,
  DriveAuthExpiredError,
} from './utils/googleDrive';
import {
  HeroTextColorMode,
  hexToRgba,
  isHeroBackgroundLight,
  measureImageColor,
  RgbColor,
} from './utils/colorContrast';

function loadFromStorage<T>(
  key: string,
  fallback: T,
  allowEmptyArray = true
): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (allowEmptyArray || parsed.length > 0) {
          return parsed as unknown as T;
        }
      }
    }
  } catch (err) {
    console.warn(`Gagal memuat ${key} dari localStorage:`, err);
  }
  return JSON.parse(JSON.stringify(fallback));
}

const DEFAULT_LOGO_URL =
  '/assets/aistudio/SMK_Negeri_6_Garut_Emblem_9a571a06.png';
const LOGO_STORAGE_KEY = 'smkn6_kurikulum_logo_v1';
const HEADER_GRADIENT_STORAGE_KEY = 'smkn6_kurikulum_header_grad_v1';
const DEFAULT_HEADER_GRADIENT: HeaderGradientColors = {
  from: '#1E3A8A',
  via: '#2563EB',
  to: '#1D4ED8',
};
const DEFAULT_HERO_BG_URL =
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=1600&auto=format&fit=crop';
const HERO_BG_STORAGE_KEY = 'smkn6_kurikulum_hero_bg_v1';
const HERO_GRADIENT_STORAGE_KEY = 'smkn6_kurikulum_hero_grad_v1';
const DEFAULT_HERO_GRADIENT: HeaderGradientColors = {
  from: '#091221',
  via: '#1E3A8A',
  to: '#1D4ED8',
  opacity: 78,
  textMode: 'auto',
};

const TAB_PATHS: Record<TabId, string> = {
  beranda: '/',
  kalender: '/kalender-akademik',
  jadwal: '/jadwal-pelajaran',
  staff: '/staff-pengajar',
  nilai: '/hasil-ujian',
  dokumen: '/dokumen-kurikulum',
  walikelas: '/wali-kelas',
  berita: '/berita',
};

function resolveTabFromUrl(): TabId {
  if (typeof window === 'undefined') return 'beranda';
  const rawPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const rawHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  const candidate = rawPath && rawPath !== '/' ? rawPath.slice(1) : rawHash;

  switch (candidate) {
    case 'kalender-akademik':
    case 'kalender':
      return 'kalender';
    case 'jadwal-pelajaran':
    case 'jadwal':
      return 'jadwal';
    case 'staff-pengajar':
    case 'staff':
      return 'staff';
    case 'hasil-ujian':
    case 'nilai':
      return 'nilai';
    case 'dokumen-kurikulum':
    case 'dokumen':
      return 'dokumen';
    case 'wali-kelas':
    case 'walikelas':
      return 'walikelas';
    case 'berita':
      return 'berita';
    case 'beranda':
    default:
      return 'beranda';
  }
}

function resolveFolderIdFromUrl(): number | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const rawFolder = params.get('folder');
  if (rawFolder) {
    const parsed = Number(rawFolder);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

function resolveArticleIdFromUrl(): number | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const rawArticle = params.get('artikel');
  if (rawArticle) {
    const parsed = Number(rawArticle);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

function resolveEditArticleIdFromUrl(): number | 'new' | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const rawEdit = params.get('edit');
  if (rawEdit === 'new') return 'new';
  if (rawEdit) {
    const parsed = Number(rawEdit);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

export default function App() {
  const [currentActiveTab, setCurrentActiveTab] = useState<TabId>(() =>
    resolveTabFromUrl()
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<AuthSessionUser | null>(null);
  const isAdminLoggedIn = authUser?.role === 'admin';
  const isGuruLoggedIn = authUser?.role === 'guru';
  const canManageHasilUjian = isAdminLoggedIn || isGuruLoggedIn;
  const canManageDokumen = isAdminLoggedIn || isGuruLoggedIn;
  const canManageBerita = isAdminLoggedIn || isGuruLoggedIn;
  const editSourceLabel = isGuruLoggedIn
    ? `Edit Manual Guru (${authUser?.username || 'sas_guru'})`
    : 'Edit Manual Admin Kurikulum';
  const [showDesktopNav, setShowDesktopNav] = useState<boolean>(
    () => resolveTabFromUrl() !== 'beranda'
  );

  // Global Tahun Ajaran & Semester Context
  const [globalTahunAjaran, setGlobalTahunAjaran] = useState('2026/2027');
  const [globalSemester, setGlobalSemester] = useState('Ganjil');

  // Datasets & Source Labels
  const [kalenderAkademikData, setKalenderAkademikData] = useState<
    KalenderItem[]
  >(() => loadFromStorage(STORAGE_KEYS.KALENDER, defaultKalenderAkademikData));
  const [kalenderSourceLabel, setKalenderSourceLabel] = useState<string>(
    () =>
      localStorage.getItem(STORAGE_KEYS.KALENDER_SOURCE) || DEFAULT_SOURCE_LABEL
  );

  const [jadwalPelajaranData, setJadwalPelajaranData] = useState<JadwalItem[]>(
    () =>
      loadFromStorage(STORAGE_KEYS.JADWAL, defaultJadwalPelajaranData, true)
  );
  const [jadwalSourceLabel, setJadwalSourceLabel] = useState<string>(
    () =>
      localStorage.getItem(STORAGE_KEYS.JADWAL_SOURCE) || DEFAULT_SOURCE_LABEL
  );

  const [staffPengajarData, setStaffPengajarData] = useState<StaffItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.STAFF, defaultStaffPengajarData)
  );
  const [staffSourceLabel, setStaffSourceLabel] = useState<string>(
    () =>
      localStorage.getItem(STORAGE_KEYS.STAFF_SOURCE) || DEFAULT_SOURCE_LABEL
  );

  const [dokumenKurikulumData, setDokumenKurikulumData] = useState<
    DokumenItem[]
  >(() =>
    loadFromStorage(STORAGE_KEYS.DOKUMEN, defaultDokumenKurikulumData, true)
  );

  const [waliKelasData, setWaliKelasData] = useState<WaliKelasItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.WALIKELAS, defaultWaliKelasData)
  );
  const [waliKelasSourceLabel, setWaliKelasSourceLabel] = useState<string>(
    () =>
      localStorage.getItem(STORAGE_KEYS.WALIKELAS_SOURCE) ||
      DEFAULT_SOURCE_LABEL
  );

  const [driveFolders, setDriveFolders] = useState<DriveFolderItem[]>([]);

  const [beritaData, setBeritaData] = useState<BeritaItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.BERITA, defaultBeritaData, true)
  );

  const [linkTerkaitData, setLinkTerkaitData] = useState<LinkTerkaitItem[]>(
    () => loadFromStorage(STORAGE_KEYS.LINKS, defaultLinkTerkaitData, true)
  );

  // Filter States
  const [filterKalenderSemester, setFilterKalenderSemester] = useState('ALL');
  const [filterKalenderJenis, setFilterKalenderJenis] = useState('ALL');

  const [filterJadwalHari, setFilterJadwalHari] = useState('ALL');
  const [filterJadwalSearch, setFilterJadwalSearch] = useState('');

  const [searchStaff, setSearchStaff] = useState('');
  const [filterDokumenKategori, setFilterDokumenKategori] = useState('ALL');
  const [filterWaliKelasTingkat, setFilterWaliKelasTingkat] = useState('ALL');
  const [filterBeritaKategori, setFilterBeritaKategori] = useState('ALL');
  const [searchBerita, setSearchBerita] = useState('');
  const [filterLinkKategori, setFilterLinkKategori] = useState('ALL');

  const [filterDriveSearch, setFilterDriveSearch] = useState('');
  const [filterDriveTahun, setFilterDriveTahun] = useState('ALL');
  const [filterDriveSemester, setFilterDriveSemester] = useState('ALL');
  const [filterDriveJenis, setFilterDriveJenis] = useState('ALL');
  const [inlineFileSearch, setInlineFileSearch] = useState('');
  const [activeInlineFolderId, setActiveInlineFolderId] = useState<
    number | null
  >(() => resolveFolderIdFromUrl());

  // Modals State
  const [adminLoginModalOpen, setAdminLoginModalOpen] = useState(false);
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(LOGO_STORAGE_KEY) || DEFAULT_LOGO_URL;
    } catch {
      return DEFAULT_LOGO_URL;
    }
  });
  const [headerGradient, setHeaderGradient] = useState<HeaderGradientColors>(
    () => {
      try {
        const raw = localStorage.getItem(HEADER_GRADIENT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<HeaderGradientColors>;
          if (parsed.from && parsed.via && parsed.to) {
            return {
              from: parsed.from,
              via: parsed.via,
              to: parsed.to,
            };
          }
        }
      } catch {
        // Ignore parse error
      }
      return DEFAULT_HEADER_GRADIENT;
    }
  );

  const [heroBgUrl, setHeroBgUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(HERO_BG_STORAGE_KEY) || DEFAULT_HERO_BG_URL;
    } catch {
      return DEFAULT_HERO_BG_URL;
    }
  });

  const [heroGradient, setHeroGradient] = useState<HeaderGradientColors>(() => {
    try {
      const raw = localStorage.getItem(HERO_GRADIENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HeaderGradientColors>;
        if (parsed.from && parsed.via && parsed.to) {
          return {
            from: parsed.from,
            via: parsed.via,
            to: parsed.to,
            opacity: typeof parsed.opacity === 'number' ? parsed.opacity : 78,
            textMode:
              parsed.textMode === 'light' || parsed.textMode === 'dark'
                ? parsed.textMode
                : 'auto',
          };
        }
      }
    } catch {
      // Ignore parse error
    }
    return DEFAULT_HERO_GRADIENT;
  });

  const [siteFontSettings, setSiteFontSettings] = useState<PortalFontSettings>(
    () => {
      try {
        const raw = localStorage.getItem(SITE_FONT_STORAGE_KEY);
        if (raw) {
          return normalizeFontSettings(JSON.parse(raw));
        }
      } catch {
        // Ignore parse error
      }
      return DEFAULT_FONT_SETTINGS;
    }
  );

  const [userFontOverride, setUserFontOverride] =
    useState<PortalFontSettings | null>(() => {
      try {
        const raw = localStorage.getItem(USER_FONT_STORAGE_KEY);
        if (raw) {
          return normalizeFontSettings(JSON.parse(raw));
        }
      } catch {
        // Ignore parse error
      }
      return null;
    });

  const [fontModalOpen, setFontModalOpen] = useState(false);

  const effectiveFontSettings = userFontOverride ?? siteFontSettings;

  const [kalenderModalOpen, setKalenderModalOpen] = useState(false);
  const [kalenderEditIndex, setKalenderEditIndex] = useState<number | null>(
    null
  );

  const [jadwalModalOpen, setJadwalModalOpen] = useState(false);
  const [jadwalEditIndex, setJadwalEditIndex] = useState<number | null>(null);

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffEditIndex, setStaffEditIndex] = useState<number | null>(null);

  const [dokumenModalOpen, setDokumenModalOpen] = useState(false);
  const [dokumenEditIndex, setDokumenEditIndex] = useState<number | null>(null);

  const [waliKelasModalOpen, setWaliKelasModalOpen] = useState(false);
  const [waliKelasEditIndex, setWaliKelasEditIndex] = useState<number | null>(
    null
  );

  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [driveEditId, setDriveEditId] = useState<number | null>(null);

  const [isEditingBerita, setIsEditingBerita] = useState<boolean>(
    () => resolveEditArticleIdFromUrl() !== null
  );
  const [beritaEditId, setBeritaEditId] = useState<number | null>(() => {
    const editParam = resolveEditArticleIdFromUrl();
    return typeof editParam === 'number' ? editParam : null;
  });
  const [activeBeritaId, setActiveBeritaId] = useState<number | null>(() =>
    resolveArticleIdFromUrl()
  );
  const [adminBeritaViewMode, setAdminBeritaViewMode] = useState<
    'cards' | 'table'
  >('table');

  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkEditId, setLinkEditId] = useState<number | null>(null);
  const [pendingDeleteLinkId, setPendingDeleteLinkId] = useState<number | null>(
    null
  );
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [isHeroSliderPaused, setIsHeroSliderPaused] = useState(false);
  const [heroBgAvgColor, setHeroBgAvgColor] = useState<RgbColor | null>(null);

  // Google Drive Live File Fetch State (access token stored in memory only)
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(() =>
    getDriveAccessToken()
  );
  const [liveDriveFilesMap, setLiveDriveFilesMap] = useState<
    Record<number, DriveFileItem[]>
  >({});
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [driveFetchError, setDriveFetchError] = useState<string | null>(null);
  const syncedDriveUrlsRef = useRef<Set<string>>(new Set());

  // Toast State
  const [toastText, setToastText] = useState('Berhasil disimpan.');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimeoutRef = useRef<number | null>(null);

  // File Input Refs
  const kalenderExcelInputRef = useRef<HTMLInputElement>(null);
  const jadwalExcelInputRef = useRef<HTMLInputElement>(null);
  const staffExcelInputRef = useRef<HTMLInputElement>(null);
  const waliKelasExcelInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string) => {
    setToastText(message);
    setToastVisible(true);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2800);
  };

  // Exact Scroll & Resize Listener for Sticky Nav Visibility
  useEffect(() => {
    const updateDesktopNavVisibility = () => {
      const isDesktopScreen = window.innerWidth >= 1024;
      const isScrolledDown = window.scrollY > 60;
      setShowDesktopNav(
        currentActiveTab !== 'beranda' || (isDesktopScreen && isScrolledDown)
      );
    };

    updateDesktopNavVisibility();
    window.addEventListener('scroll', updateDesktopNavVisibility, {
      passive: true,
    });
    window.addEventListener('resize', updateDesktopNavVisibility, {
      passive: true,
    });
    return () => {
      window.removeEventListener('scroll', updateDesktopNavVisibility);
      window.removeEventListener('resize', updateDesktopNavVisibility);
    };
  }, [currentActiveTab]);

  // Sync Dark Mode with HTML root
  useEffect(() => {
    const htmlEl = document.documentElement;
    if (isDark) {
      htmlEl.classList.add('dark');
    } else {
      htmlEl.classList.remove('dark');
    }
  }, [isDark]);

  // Hydrate server-signed auth session (Admin / Guru) on mount
  useEffect(() => {
    let isMounted = true;
    try {
      localStorage.removeItem(STORAGE_KEYS.ADMIN);
      localStorage.removeItem(STORAGE_KEYS.DRIVE);
    } catch {
      // Ignore storage errors
    }
    fetchCurrentAuthSession().then((sessionUser) => {
      if (isMounted && sessionUser) {
        setAuthUser(sessionUser);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        if (user.email === 'ya2n.cahyana@gmail.com') {
          setAuthUser({
            username: user.email,
            role: 'admin',
            displayName: 'Admin Kurikulum',
          });
        }
      } else {
        setDriveAccessToken(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Load 6 Curriculum Modules from Firestore on initial mount (single-doc getDoc reads)
  useEffect(() => {
    let isMounted = true;
    async function loadAllModulesFromFirestore() {
      try {
        const [
          kalenderDoc,
          jadwalDoc,
          staffDoc,
          dokumenDoc,
          walikelasDoc,
          beritaDoc,
          linksDoc,
          settingsDoc,
        ] = await Promise.all([
          fetchCurriculumModule<KalenderItem>('kalender'),
          fetchCurriculumModule<JadwalItem>('jadwal'),
          fetchCurriculumModule<StaffItem>('staff'),
          fetchCurriculumModule<DokumenItem>('dokumen'),
          fetchCurriculumModule<WaliKelasItem>('walikelas'),
          fetchCurriculumModule<BeritaItem>('berita'),
          fetchCurriculumModule<LinkTerkaitItem>('links'),
          fetchCurriculumModule<{
            logoUrl?: string;
            headerFrom?: string;
            headerVia?: string;
            headerTo?: string;
            heroBgUrl?: string;
            heroGradFrom?: string;
            heroGradVia?: string;
            heroGradTo?: string;
            heroGradOpacity?: number;
            heroTextMode?: HeroTextColorMode;
            fontHeading?: FontId;
            fontBody?: FontId;
            fontScale?: number;
          }>('settings'),
        ]);

        if (!isMounted) return;

        if (kalenderDoc) {
          setKalenderAkademikData(kalenderDoc.items);
          setKalenderSourceLabel(kalenderDoc.sourceLabel);
        }
        if (jadwalDoc) {
          setJadwalPelajaranData(jadwalDoc.items);
          setJadwalSourceLabel(jadwalDoc.sourceLabel);
        }
        if (staffDoc) {
          setStaffPengajarData(staffDoc.items);
          setStaffSourceLabel(staffDoc.sourceLabel);
        }
        if (dokumenDoc) {
          setDokumenKurikulumData(dokumenDoc.items);
        }
        if (walikelasDoc) {
          setWaliKelasData(walikelasDoc.items);
          setWaliKelasSourceLabel(walikelasDoc.sourceLabel);
        }
        if (beritaDoc) {
          setBeritaData(beritaDoc.items);
        }
        if (linksDoc) {
          setLinkTerkaitData(linksDoc.items);
        }
        if (settingsDoc && settingsDoc.items[0]) {
          const s = settingsDoc.items[0];
          if (s.logoUrl) {
            setLogoUrl(s.logoUrl);
          }
          if (s.headerFrom && s.headerVia && s.headerTo) {
            setHeaderGradient({
              from: s.headerFrom,
              via: s.headerVia,
              to: s.headerTo,
            });
          }
          if (s.heroBgUrl) {
            setHeroBgUrl(s.heroBgUrl);
          }
          if (s.heroGradFrom && s.heroGradVia && s.heroGradTo) {
            setHeroGradient({
              from: s.heroGradFrom,
              via: s.heroGradVia,
              to: s.heroGradTo,
              opacity:
                typeof s.heroGradOpacity === 'number' ? s.heroGradOpacity : 78,
              textMode:
                s.heroTextMode === 'light' || s.heroTextMode === 'dark'
                  ? s.heroTextMode
                  : 'auto',
            });
          }
          if (s.fontHeading || s.fontBody || typeof s.fontScale === 'number') {
            setSiteFontSettings(
              normalizeFontSettings({
                headingFont: s.fontHeading,
                bodyFont: s.fontBody,
                fontScale: s.fontScale,
              })
            );
          }
        }
      } catch (err) {
        console.warn('Gagal memuat data modul dari Firestore:', err);
      }
    }
    loadAllModulesFromFirestore();
    return () => {
      isMounted = false;
    };
  }, []);

  // Helper wrappers that update state and persist to server & Firestore
  const updateKalenderData = (
    newItems: KalenderItem[],
    newSourceLabel: string
  ) => {
    setKalenderAkademikData(newItems);
    setKalenderSourceLabel(newSourceLabel);
    saveCurriculumModule('kalender', newItems, newSourceLabel).catch((err) =>
      console.warn('Gagal menyimpan kalender:', err)
    );
  };

  const updateJadwalData = (newItems: JadwalItem[], newSourceLabel: string) => {
    setJadwalPelajaranData(newItems);
    setJadwalSourceLabel(newSourceLabel);
    saveCurriculumModule('jadwal', newItems, newSourceLabel).catch((err) =>
      console.warn('Gagal menyimpan jadwal:', err)
    );
  };

  const updateStaffData = (newItems: StaffItem[], newSourceLabel: string) => {
    setStaffPengajarData(newItems);
    setStaffSourceLabel(newSourceLabel);
    saveCurriculumModule('staff', newItems, newSourceLabel).catch((err) =>
      console.warn('Gagal menyimpan staff:', err)
    );
  };

  const updateDokumenData = (
    newItems: DokumenItem[],
    sourceLabel = 'Database Kurikulum'
  ) => {
    setDokumenKurikulumData(newItems);
    saveCurriculumModule('dokumen', newItems, sourceLabel).catch((err) =>
      console.warn('Gagal menyimpan dokumen:', err)
    );
  };

  const updateWaliKelasData = (
    newItems: WaliKelasItem[],
    newSourceLabel: string
  ) => {
    setWaliKelasData(newItems);
    setWaliKelasSourceLabel(newSourceLabel);
    saveCurriculumModule('walikelas', newItems, newSourceLabel).catch((err) =>
      console.warn('Gagal menyimpan wali kelas:', err)
    );
  };

  const updateDriveData = (
    newItems: DriveFolderItem[],
    sourceLabel = 'Database Kurikulum'
  ) => {
    setDriveFolders(newItems);
    saveCurriculumModule('drive', newItems, sourceLabel).catch((err) =>
      console.warn('Gagal menyimpan drive folders:', err)
    );
  };

  const updateBeritaData = (
    newItems: BeritaItem[],
    sourceLabel = 'Edit Manual Admin Kurikulum'
  ) => {
    setBeritaData(newItems);
    saveCurriculumModule('berita', newItems, sourceLabel).catch((err) =>
      console.warn('Gagal menyimpan berita:', err)
    );
  };

  const updateLinkTerkaitData = (
    newItems: LinkTerkaitItem[],
    sourceLabel = 'Edit Manual Admin Kurikulum'
  ) => {
    setLinkTerkaitData(newItems);
    saveCurriculumModule('links', newItems, sourceLabel).catch((err) =>
      console.warn('Gagal menyimpan link terkait:', err)
    );
  };

  // Persist datasets
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.KALENDER,
        JSON.stringify(kalenderAkademikData)
      );
      localStorage.setItem(
        STORAGE_KEYS.KALENDER_SOURCE,
        kalenderSourceLabel
      );
    } catch (err) {
      console.warn('Gagal menyimpan kalender akademik:', err);
    }
  }, [kalenderAkademikData, kalenderSourceLabel]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.JADWAL,
        JSON.stringify(jadwalPelajaranData)
      );
      localStorage.setItem(STORAGE_KEYS.JADWAL_SOURCE, jadwalSourceLabel);
    } catch (err) {
      console.warn('Gagal menyimpan jadwal pelajaran:', err);
    }
  }, [jadwalPelajaranData, jadwalSourceLabel]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.STAFF,
        JSON.stringify(staffPengajarData)
      );
      localStorage.setItem(STORAGE_KEYS.STAFF_SOURCE, staffSourceLabel);
    } catch (err) {
      console.warn('Gagal menyimpan staff pengajar:', err);
    }
  }, [staffPengajarData, staffSourceLabel]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.DOKUMEN,
        JSON.stringify(dokumenKurikulumData)
      );
    } catch (err) {
      console.warn('Gagal menyimpan dokumen kurikulum:', err);
    }
  }, [dokumenKurikulumData]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.WALIKELAS,
        JSON.stringify(waliKelasData)
      );
      localStorage.setItem(
        STORAGE_KEYS.WALIKELAS_SOURCE,
        waliKelasSourceLabel
      );
    } catch (err) {
      console.warn('Gagal menyimpan wali kelas:', err);
    }
  }, [waliKelasData, waliKelasSourceLabel]);

  // Load Hasil Ujian (Drive folders) strictly for authenticated Guru / Admin sessions
  useEffect(() => {
    let isMounted = true;
    try {
      localStorage.removeItem(STORAGE_KEYS.DRIVE);
    } catch {
      // Ignore storage errors
    }

    if (!canManageHasilUjian) {
      setDriveFolders([]);
      setLiveDriveFilesMap({});
      setActiveInlineFolderId(null);
      setDriveFetchError(null);
      syncedDriveUrlsRef.current.clear();
      return () => {
        isMounted = false;
      };
    }

    fetchCurriculumModule<DriveFolderItem>('drive')
      .then((driveDoc) => {
        if (!isMounted) return;
        if (driveDoc) {
          setDriveFolders(driveDoc.items);
        } else {
          setDriveFolders(JSON.parse(JSON.stringify(defaultDriveFolders)));
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setDriveFolders(JSON.parse(JSON.stringify(defaultDriveFolders)));
      });

    return () => {
      isMounted = false;
    };
  }, [canManageHasilUjian, authUser?.username]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BERITA, JSON.stringify(beritaData));
    } catch (err) {
      console.warn('Gagal menyimpan berita ke localStorage:', err);
    }
  }, [beritaData]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.LINKS,
        JSON.stringify(linkTerkaitData)
      );
    } catch (err) {
      console.warn('Gagal menyimpan link terkait ke localStorage:', err);
    }
  }, [linkTerkaitData]);

  // Persist Logo & Sync Favicon in document.head
  useEffect(() => {
    try {
      localStorage.setItem(LOGO_STORAGE_KEY, logoUrl);
    } catch {
      // Ignore storage error
    }
    const iconLinks = document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    );
    if (iconLinks.length > 0) {
      iconLinks.forEach((link) => {
        link.href = logoUrl;
      });
    } else {
      const newLink = document.createElement('link');
      newLink.rel = 'icon';
      newLink.href = logoUrl;
      document.head.appendChild(newLink);
    }
  }, [logoUrl]);

  // Persist Header Gradient & Sync CSS variables on document.documentElement
  useEffect(() => {
    try {
      localStorage.setItem(
        HEADER_GRADIENT_STORAGE_KEY,
        JSON.stringify(headerGradient)
      );
    } catch {
      // Ignore storage error
    }
    const root = document.documentElement;
    root.style.setProperty('--header-grad-from', headerGradient.from);
    root.style.setProperty('--header-grad-via', headerGradient.via);
    root.style.setProperty('--header-grad-to', headerGradient.to);
  }, [headerGradient]);

  // Persist Hero Background & Gradient to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(HERO_BG_STORAGE_KEY, heroBgUrl);
    } catch {
      // Ignore storage error
    }
  }, [heroBgUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(
        HERO_GRADIENT_STORAGE_KEY,
        JSON.stringify(heroGradient)
      );
    } catch {
      // Ignore storage error
    }
  }, [heroGradient]);

  useEffect(() => {
    let cancelled = false;
    measureImageColor(heroBgUrl).then((rgb) => {
      if (!cancelled) {
        setHeroBgAvgColor(rgb);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [heroBgUrl]);

  // Apply & Persist Font Settings
  useEffect(() => {
    applyFontSettingsToDocument(effectiveFontSettings);
  }, [effectiveFontSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SITE_FONT_STORAGE_KEY,
        JSON.stringify(siteFontSettings)
      );
    } catch {
      // Ignore storage error
    }
  }, [siteFontSettings]);

  useEffect(() => {
    try {
      if (userFontOverride) {
        localStorage.setItem(
          USER_FONT_STORAGE_KEY,
          JSON.stringify(userFontOverride)
        );
      } else {
        localStorage.removeItem(USER_FONT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }, [userFontOverride]);

  const saveSiteAppearanceToServer = (
    nextLogoUrl: string,
    nextGradient: HeaderGradientColors,
    nextHeroBgUrl: string,
    nextHeroGradient: HeaderGradientColors,
    nextFontSettings: PortalFontSettings
  ) => {
    const normalizedFonts = normalizeFontSettings(nextFontSettings);
    saveCurriculumModule(
      'settings',
      [
        {
          logoUrl: nextLogoUrl,
          headerFrom: nextGradient.from,
          headerVia: nextGradient.via,
          headerTo: nextGradient.to,
          heroBgUrl: nextHeroBgUrl,
          heroGradFrom: nextHeroGradient.from,
          heroGradVia: nextHeroGradient.via,
          heroGradTo: nextHeroGradient.to,
          heroGradOpacity: nextHeroGradient.opacity ?? 78,
          heroTextMode: nextHeroGradient.textMode ?? 'auto',
          fontHeading: normalizedFonts.headingFont,
          fontBody: normalizedFonts.bodyFont,
          fontScale: normalizedFonts.fontScale,
        },
      ],
      'Pengaturan Tampilan, Font & Latar Belakang Admin'
    ).catch((err) => console.warn('Gagal menyimpan pengaturan tampilan:', err));
  };

  const updateAppearanceSettings = (
    newLogoUrl: string,
    newGradient: HeaderGradientColors,
    newHeroBgUrl: string,
    newHeroGradient: HeaderGradientColors,
    newFontSettings: PortalFontSettings
  ) => {
    const normalizedFonts = normalizeFontSettings(newFontSettings);
    setLogoUrl(newLogoUrl);
    setHeaderGradient(newGradient);
    setHeroBgUrl(newHeroBgUrl);
    setHeroGradient(newHeroGradient);
    setSiteFontSettings(normalizedFonts);
    setUserFontOverride(null);
    try {
      localStorage.setItem(HERO_BG_STORAGE_KEY, newHeroBgUrl);
      localStorage.setItem(
        HERO_GRADIENT_STORAGE_KEY,
        JSON.stringify(newHeroGradient)
      );
      localStorage.setItem(
        SITE_FONT_STORAGE_KEY,
        JSON.stringify(normalizedFonts)
      );
      localStorage.removeItem(USER_FONT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    saveSiteAppearanceToServer(
      newLogoUrl,
      newGradient,
      newHeroBgUrl,
      newHeroGradient,
      normalizedFonts
    );
  };

  const updateSiteFontDefault = (newFontSettings: PortalFontSettings) => {
    const normalizedFonts = normalizeFontSettings(newFontSettings);
    setSiteFontSettings(normalizedFonts);
    setUserFontOverride(null);
    saveSiteAppearanceToServer(
      logoUrl,
      headerGradient,
      heroBgUrl,
      heroGradient,
      normalizedFonts
    );
  };

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentActiveTab(resolveTabFromUrl());
      setActiveInlineFolderId(resolveFolderIdFromUrl());
      const editParam = resolveEditArticleIdFromUrl();
      if (editParam !== null) {
        setIsEditingBerita(true);
        setBeritaEditId(editParam === 'new' ? null : editParam);
      } else {
        setIsEditingBerita(false);
        setActiveBeritaId(resolveArticleIdFromUrl());
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const switchTab = (tabId: TabId) => {
    setCurrentActiveTab(tabId);
    setMobileMenuOpen(false);
    if (tabId === 'nilai') {
      setActiveInlineFolderId(null);
      setInlineFileSearch('');
      if (!canManageHasilUjian) {
        setAdminLoginModalOpen(true);
      }
    }
    if (tabId === 'berita') {
      setActiveBeritaId(null);
      setIsEditingBerita(false);
    }
    const targetPath = TAB_PATHS[tabId] || '/';
    if (window.location.pathname + window.location.search !== targetPath) {
      window.history.pushState({ tabId }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInlineFolder = (folderId: number | null) => {
    setActiveInlineFolderId(folderId);
    setInlineFileSearch('');
    const targetUrl =
      folderId !== null
        ? `${TAB_PATHS.nilai}?folder=${folderId}`
        : TAB_PATHS.nilai;
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({ tabId: 'nilai', folderId }, '', targetUrl);
    }
  };

  const openBeritaArticle = (articleId: number | null) => {
    setCurrentActiveTab('berita');
    setMobileMenuOpen(false);
    setIsEditingBerita(false);
    setActiveBeritaId(articleId);
    const targetUrl =
      articleId !== null
        ? `${TAB_PATHS.berita}?artikel=${articleId}`
        : TAB_PATHS.berita;
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({ tabId: 'berita', articleId }, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBeritaEditor = (articleId: number | null) => {
    setCurrentActiveTab('berita');
    setMobileMenuOpen(false);
    setIsEditingBerita(true);
    setBeritaEditId(articleId);
    const targetUrl =
      articleId !== null
        ? `${TAB_PATHS.berita}?edit=${articleId}`
        : `${TAB_PATHS.berita}?edit=new`;
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({ tabId: 'berita', editId: articleId }, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  const handleTahunAjaranChange = (newTa: string, newSem: string) => {
    setGlobalTahunAjaran(newTa);
    setGlobalSemester(newSem);
    setFilterDriveTahun(newTa);
    setFilterDriveSemester(newSem);
    showToast(`Menampilkan konteks Tahun Ajaran ${newTa}`);
  };

  // Excel Upload Handlers
  const handleKalenderExcelUpload = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isAdminLoggedIn) return;
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        if (e.target?.result instanceof ArrayBuffer) {
          const importedRows = parseKalenderExcel(e.target.result);
          if (importedRows.length > 0) {
            const label = `File Excel: ${file.name} (${importedRows.length} agenda)`;
            updateKalenderData(importedRows, label);
            showToast(
              `Berhasil mengimpor ${importedRows.length} agenda dari ${file.name}.`
            );
          } else {
            showToast(
              'Format kolom Excel kosong atau tidak terbaca. Gunakan Template Excel.'
            );
          }
        }
      } catch (err) {
        console.error('Gagal membaca file Excel:', err);
        showToast(
          'Gagal memproses file Excel. Pastikan format .xlsx / .xls / .csv valid.'
        );
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleJadwalExcelUpload = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isAdminLoggedIn) return;
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        if (e.target?.result instanceof ArrayBuffer) {
          const importedRows = parseJadwalExcel(e.target.result);
          if (importedRows.length > 0) {
            const label = `File Excel: ${file.name} (${importedRows.length} jadwal)`;
            updateJadwalData(importedRows, label);
            showToast(
              `Berhasil mengimpor ${importedRows.length} jadwal dari ${file.name}.`
            );
          } else {
            showToast(
              'Format kolom Excel kosong atau tidak terbaca. Gunakan Template Excel.'
            );
          }
        }
      } catch (err) {
        console.error('Gagal membaca file Excel Jadwal:', err);
        showToast(
          'Gagal memproses file Excel. Pastikan format .xlsx / .xls / .csv valid.'
        );
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleStaffExcelUpload = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isAdminLoggedIn) return;
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        if (e.target?.result instanceof ArrayBuffer) {
          const importedRows = parseStaffExcel(e.target.result);
          if (importedRows.length > 0) {
            const label = `File Excel: ${file.name} (${importedRows.length} guru)`;
            updateStaffData(importedRows, label);
            showToast(
              `Berhasil mengimpor ${importedRows.length} data guru dari ${file.name}.`
            );
          } else {
            showToast(
              'Format kolom Excel kosong atau kolom Nama tidak terbaca. Gunakan Template Excel.'
            );
          }
        }
      } catch (err) {
        console.error('Gagal membaca file Excel Staff Pengajar:', err);
        showToast(
          'Gagal memproses file Excel. Pastikan format .xlsx / .xls / .csv valid.'
        );
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleWaliKelasExcelUpload = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!isAdminLoggedIn) return;
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        if (e.target?.result instanceof ArrayBuffer) {
          const importedRows = parseWaliKelasExcel(e.target.result);
          if (importedRows.length > 0) {
            const label = `File Excel: ${file.name} (${importedRows.length} rombel)`;
            updateWaliKelasData(importedRows, label);
            showToast(
              `Berhasil mengimpor ${importedRows.length} data wali kelas dari ${file.name}.`
            );
          } else {
            showToast(
              'Format kolom Excel kosong atau kolom Rombel/Nama tidak terbaca. Gunakan Template Excel.'
            );
          }
        }
      } catch (err) {
        console.error('Gagal membaca file Excel Wali Kelas:', err);
        showToast(
          'Gagal memproses file Excel. Pastikan format .xlsx / .xls / .csv valid.'
        );
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Filtered Datasets
  const filteredKalender = kalenderAkademikData
    .map((item, originalIndex) => ({ ...item, originalIndex }))
    .filter((item) => {
      const matchSem =
        filterKalenderSemester === 'ALL' ||
        item.semester.toLowerCase() === filterKalenderSemester.toLowerCase();
      const matchJenis =
        filterKalenderJenis === 'ALL' ||
        item.kategori.toLowerCase() === filterKalenderJenis.toLowerCase();
      return matchSem && matchJenis;
    });

  const filteredJadwal = jadwalPelajaranData
    .map((item, originalIndex) => ({ ...item, originalIndex }))
    .filter((item) => {
      const matchHari =
        filterJadwalHari === 'ALL' ||
        item.hari.toLowerCase() === filterJadwalHari.toLowerCase();
      const query = filterJadwalSearch.toLowerCase().trim();
      const matchQuery =
        !query ||
        item.kelas.toLowerCase().includes(query) ||
        item.mapel.toLowerCase().includes(query) ||
        item.guru.toLowerCase().includes(query) ||
        item.ruang.toLowerCase().includes(query);
      return matchHari && matchQuery;
    });

  const filteredStaff = staffPengajarData
    .map((item, originalIndex) => ({ ...item, originalIndex }))
    .filter((g) => {
      const query = searchStaff.toLowerCase().trim();
      return (
        g.nama.toLowerCase().includes(query) ||
        g.nip.toLowerCase().includes(query) ||
        g.mapel.toLowerCase().includes(query) ||
        g.jabatan.toLowerCase().includes(query) ||
        g.kode.toLowerCase().includes(query)
      );
    });

  const filteredDokumen = dokumenKurikulumData
    .map((d, originalIndex) => ({ ...d, originalIndex }))
    .filter(
      (d) =>
        filterDokumenKategori === 'ALL' || d.kategori === filterDokumenKategori
    );

  const filteredWaliKelas = waliKelasData
    .map((w, originalIndex) => ({ ...w, originalIndex }))
    .filter(
      (w) =>
        filterWaliKelasTingkat === 'ALL' || w.tingkat === filterWaliKelasTingkat
    );

  const driveSearchTerms = filterDriveSearch
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const matchesDriveFolderFilters = (folder: DriveFolderItem) => {
    const matchTahun =
      filterDriveTahun === 'ALL' ||
      (folder.tahun || '')
        .toLowerCase()
        .includes(filterDriveTahun.toLowerCase());
    const matchSem =
      filterDriveSemester === 'ALL' ||
      (folder.semester || 'Ganjil').trim().toLowerCase() ===
        filterDriveSemester.trim().toLowerCase();
    const matchJenis =
      filterDriveJenis === 'ALL' ||
      (folder.jenis || '').trim().toLowerCase() ===
        filterDriveJenis.trim().toLowerCase();
    return matchTahun && matchSem && matchJenis;
  };

  const filteredDriveFolders = driveFolders.filter((folder) => {
    if (!matchesDriveFolderFilters(folder)) return false;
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

    return folderFiles.some((file) => {
      const fileText = [file.name, file.type || ''].join(' ').toLowerCase();
      return driveSearchTerms.every((term) => fileText.includes(term));
    });
  });

  const matchedDriveFiles: { folder: DriveFolderItem; file: DriveFileItem }[] =
    driveSearchTerms.length === 0
      ? []
      : driveFolders.flatMap((folder) => {
          if (!matchesDriveFolderFilters(folder)) return [];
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
      ? driveFolders.find((f) => f.id === activeInlineFolderId) || null
      : null;

  const activeInlineFolderFiles: DriveFileItem[] = activeInlineFolder
    ? liveDriveFilesMap[activeInlineFolder.id] !== undefined
      ? liveDriveFilesMap[activeInlineFolder.id]
      : activeInlineFolder.files || []
    : [];

  const inlineSearchTerms = inlineFileSearch
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const filteredInlineFolderFiles: DriveFileItem[] =
    inlineSearchTerms.length === 0
      ? activeInlineFolderFiles
      : activeInlineFolderFiles.filter((file) => {
          const fileText = [file.name, file.type || '', file.updated || '']
            .join(' ')
            .toLowerCase();
          return inlineSearchTerms.every((term) => fileText.includes(term));
        });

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
    if (!canManageHasilUjian) return;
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
            setDriveAccessToken(null);
          }
          files = await fetchPublicDriveFolderFiles(folder.url);
        }
      } else {
        files = await fetchPublicDriveFolderFiles(folder.url);
      }

      if (files !== null) {
        setLiveDriveFilesMap((prev) => ({
          ...prev,
          [folder.id]: files,
        }));
        const prevJson = JSON.stringify(folder.files || []);
        const nextJson = JSON.stringify(files);
        if (prevJson !== nextJson) {
          const updatedFolders = driveFolders.map((f) =>
            f.id === folder.id ? { ...f, files } : f
          );
          if (canManageHasilUjian && (auth.currentUser || authUser)) {
            updateDriveData(updatedFolders, 'Sinkronisasi Google Drive');
          } else {
            setDriveFolders(updatedFolders);
          }
        }
      }
    } catch (err) {
      if (canManageHasilUjian) {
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
    if (!activeInlineFolder) {
      setDriveFetchError(null);
      return;
    }
    loadFolderFilesFromDrive(activeInlineFolder, driveAccessToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeInlineFolder?.id, driveAccessToken]);

  // Background public sync for Google Drive folders so file-name search works across all folders (Guru & Admin only)
  useEffect(() => {
    if (!canManageHasilUjian) return;
    let cancelled = false;
    const foldersToSync = driveFolders.filter((folder) => {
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
            updates[folder.id] = publicFiles;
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
      setDriveFolders((prev) => {
        let hasChanges = false;
        const next = prev.map((f) => {
          const syncedFiles = updates[f.id];
          if (!syncedFiles) return f;
          if (JSON.stringify(f.files || []) !== JSON.stringify(syncedFiles)) {
            hasChanges = true;
            return { ...f, files: syncedFiles };
          }
          return f;
        });
        if (!hasChanges) return prev;
        if (auth.currentUser) {
          saveCurriculumModule(
            'drive',
            next,
            'Sinkronisasi Google Drive'
          ).catch(() => {});
        }
        return next;
      });
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driveFolders, canManageHasilUjian]);

  const pendingDeleteFolder =
    pendingDeleteId !== null
      ? driveFolders.find((f) => f.id === pendingDeleteId) || null
      : null;

  const pendingDeleteLink =
    pendingDeleteLinkId !== null
      ? linkTerkaitData.find((l) => l.id === pendingDeleteLinkId) || null
      : null;

  const filteredLinks = linkTerkaitData.filter(
    (l) => filterLinkKategori === 'ALL' || l.kategori === filterLinkKategori
  );

  const extractLinkHost = (rawUrl: string): string => {
    try {
      if (rawUrl.startsWith('/')) return 'Portal Lokal';
      const parsed = new URL(rawUrl);
      return parsed.hostname.replace(/^www\./i, '');
    } catch {
      return (
        rawUrl.replace(/^https?:\/\//i, '').split('/')[0] || 'Tautan Eksternal'
      );
    }
  };

  const getSafeHref = (rawUrl: string): string => {
    const trimmed = (rawUrl || '').trim();
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
      return trimmed;
    }
    return '#';
  };

  const filteredBerita = beritaData.filter((b) => {
    const matchKategori =
      filterBeritaKategori === 'ALL' || b.kategori === filterBeritaKategori;
    const q = searchBerita.toLowerCase().trim();
    const matchQuery =
      !q ||
      b.judul.toLowerCase().includes(q) ||
      b.ringkasan.toLowerCase().includes(q) ||
      b.isi.toLowerCase().includes(q) ||
      b.penulis.toLowerCase().includes(q) ||
      b.kategori.toLowerCase().includes(q);
    return matchKategori && matchQuery;
  });

  const activeBeritaArticle =
    activeBeritaId !== null
      ? beritaData.find((b) => b.id === activeBeritaId) || null
      : null;

  const renderArticleBody = (article: BeritaItem) => {
    const cleanText = (article.isi || '').replace(/\[gambar:[^\]]+\]/g, '');
    const paragraphs = cleanText.split(/\n+/).filter(Boolean);

    return (
      <div className="space-y-6">
        <div className="space-y-4 text-slate-700 dark:text-slate-200 leading-relaxed">
          {paragraphs.map((p, idx) => (
            <p key={idx} className="leading-relaxed">
              {p}
            </p>
          ))}
        </div>

        {article.gambarBadan && article.gambarBadan.length > 0 && (
          <div className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-700">
            <h4 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-sky-600" />
              Dokumentasi Kegiatan &amp; Foto Badan Artikel
            </h4>
            <div className={`grid gap-4 ${article.gambarBadan.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {article.gambarBadan.map((imgSrc, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shadow-sm"
                >
                  <img
                    src={imgSrc}
                    alt={`Dokumentasi ${idx + 1}`}
                    className="w-full h-64 sm:h-80 object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="px-4 py-2.5 bg-white/90 dark:bg-slate-900/90 border-t border-slate-200/60 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-between">
                    <span>Dokumentasi Kegiatan {idx + 1}</span>
                    <span className="text-[11px] text-slate-400">SMKN 6 Garut</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const beritaKatColors: Record<BeritaItem['kategori'], string> = {
    Pengumuman:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
    Akademik:
      'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
    Kegiatan:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300',
    Prestasi:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
  };

  const navItems: {
    id: TabId;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'beranda', label: 'Beranda', icon: LayoutGrid },
    { id: 'kalender', label: 'Kalender Akademik', icon: CalendarDays },
    { id: 'jadwal', label: 'Jadwal Pelajaran', icon: Clock },
    { id: 'staff', label: 'Staff Pengajar', icon: Users },
    { id: 'nilai', label: 'Hasil Ujian', icon: FolderOpen },
    { id: 'dokumen', label: 'Dokumen Kurikulum', icon: FileText },
    { id: 'walikelas', label: 'Wali Kelas', icon: UserCheck },
    { id: 'berita', label: 'Berita', icon: Newspaper },
  ];

  const katColors: Record<string, string> = {
    KBM: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
    Penilaian:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
    Rapor:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    Libur: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300',
  };

  const heroBeritaSlides = beritaData.slice(0, 6);
  const activeHeroSlideIdx =
    heroBeritaSlides.length > 0 ? heroSlideIndex % heroBeritaSlides.length : 0;
  const activeHeroSlide = heroBeritaSlides[activeHeroSlideIdx] || null;

  useEffect(() => {
    if (
      currentActiveTab !== 'beranda' ||
      isHeroSliderPaused ||
      heroBeritaSlides.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroBeritaSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [currentActiveTab, isHeroSliderPaused, heroBeritaSlides.length]);

  return (
    <div className="relative bg-gradient-to-br from-slate-100 via-sky-50/60 to-indigo-50/70 text-slate-800 dark:from-[#070E1A] dark:via-navy-950 dark:to-[#0C1A32] dark:text-slate-100 transition-colors duration-300 min-h-screen flex flex-col">
      {/* Ambient Gradient Orbs untuk Efek Kedalaman Glassmorphism */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 no-print"
      >
        <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-sky-300/30 dark:bg-sky-600/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-indigo-300/25 dark:bg-blue-600/15 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-emerald-200/25 dark:bg-indigo-700/15 blur-3xl" />
      </div>

      {/* Top Header & Navigation */}
      <header className="sticky top-0 z-40 header-custom-gradient backdrop-blur-md text-white border-b border-white/20 shadow-lg no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-3">
            {/* Brand Identity (Klik untuk kembali ke Beranda) */}
            <a
              href={TAB_PATHS.beranda}
              onClick={(event) => {
                event.preventDefault();
                switchTab('beranda');
              }}
              title="Kembali ke Beranda"
              className="flex items-center gap-3 min-w-0 cursor-pointer group focus:outline-none"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white border border-white/80 flex items-center justify-center shadow-md shrink-0 transition-transform group-hover:scale-105 p-1">
                <img
                  src={logoUrl}
                  alt="Logo SMKN 6 Garut"
                  className="w-full h-full object-contain drop-shadow-sm"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold tracking-tight text-white group-hover:text-blue-100 truncate transition-colors">
                  Kurikulum SMKN 6 Garut
                </h1>
                <p className="text-[11px] sm:text-xs text-blue-100 truncate">
                  Informasi dan Dokumentasi Akademik
                </p>
              </div>
            </a>

            {/* Right Controls: Admin Login & Theme Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              {!authUser ? (
                <button
                  type="button"
                  id="btn-admin-login"
                  onClick={() => setAdminLoginModalOpen(true)}
                  title="Login"
                  aria-label="Login"
                  className="inline-flex items-center justify-center gap-1.5 p-2.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/95 hover:bg-white text-blue-800 text-xs sm:text-sm font-bold shadow-sm transition-all"
                >
                  <LogIn className="w-4 h-4 text-blue-700" />
                  <span className="hidden sm:inline">Login</span>
                </button>
              ) : (
                <div
                  id="admin-active-controls"
                  className="flex items-center gap-2"
                >
                  <span
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      isGuruLoggedIn
                        ? 'bg-sky-400/25 border-sky-200/40 text-sky-50'
                        : 'bg-emerald-500/20 border-emerald-300/40 text-emerald-100'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full animate-pulse ${
                        isGuruLoggedIn ? 'bg-sky-200' : 'bg-emerald-300'
                      }`}
                    ></span>
                    {isGuruLoggedIn
                      ? `Guru · ${authUser.username}`
                      : 'Admin Aktif'}
                  </span>
                  {isAdminLoggedIn && (
                    <button
                      type="button"
                      onClick={() => setLogoModalOpen(true)}
                      title="Pengaturan Logo, Gradien Header & Background Hero"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-white text-blue-800 text-xs font-bold shadow-sm transition-all"
                    >
                      <Palette className="w-3.5 h-3.5 text-blue-700" />
                      <span className="hidden sm:inline">Logo &amp; Hero</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const wasGuru = isGuruLoggedIn;
                      const currentUsername = authUser?.username;
                      await logoutAuthSession();
                      if (auth.currentUser) {
                        await signOutWithTokenClear();
                      }
                      setDriveAccessToken(null);
                      setAuthUser(null);
                      setIsEditingBerita(false);
                      setDriveFolders([]);
                      setLiveDriveFilesMap({});
                      setActiveInlineFolderId(null);
                      if (currentActiveTab === 'nilai') {
                        switchTab('beranda');
                      }
                      showToast(
                        wasGuru
                          ? `Anda telah keluar dari akun Guru (${currentUsername || 'guru'}).`
                          : 'Anda telah keluar dari mode Admin.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                id="btn-font-settings"
                onClick={() => setFontModalOpen(true)}
                title="Pengaturan Font & Ukuran Teks"
                aria-label="Pengaturan Font & Ukuran Teks"
                className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white transition-all"
              >
                <Type className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Ubah Tema"
                className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white transition-all"
              >
                {!isDark ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-300" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Menu Navigasi"
                className="lg:hidden p-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white transition-all"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bar Navigasi Sticky (Selalu tampil di selain Beranda, dan muncul saat scroll di Beranda) */}
          <nav
            id="desktop-nav"
            className={`items-center gap-1.5 transition-all duration-300 ${
              showDesktopNav
                ? 'flex overflow-x-auto max-h-20 opacity-100 pb-3 pt-1'
                : 'hidden overflow-hidden max-h-0 opacity-0 pointer-events-none py-0'
            }`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isTarget = currentActiveTab === item.id;
              return (
                <a
                  key={item.id}
                  href={TAB_PATHS[item.id]}
                  data-tab={item.id}
                  onClick={(e) => {
                    e.preventDefault();
                    switchTab(item.id);
                  }}
                  className={`nav-btn inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs whitespace-nowrap shrink-0 transition-all ${
                    isTarget
                      ? 'nav-active text-white font-semibold'
                      : 'text-blue-100 font-medium hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Bar Navigasi Mobile (Aksi Cepat Kotak Kecil) */}
          <nav
            id="mobile-nav"
            className={`${
              mobileMenuOpen ? 'grid' : 'hidden'
            } lg:hidden pb-4 pt-3 border-t border-white/15 grid-cols-3 sm:grid-cols-4 gap-2`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isTarget = currentActiveTab === item.id;
              return (
                <a
                  key={item.id}
                  href={TAB_PATHS[item.id]}
                  data-tab={item.id}
                  onClick={(e) => {
                    e.preventDefault();
                    switchTab(item.id);
                  }}
                  className={`nav-btn p-2.5 rounded-xl flex flex-col items-center justify-center text-center gap-1.5 text-[11px] leading-tight transition-all ${
                    isTarget
                      ? 'nav-active text-white font-bold shadow-sm'
                      : 'bg-white/10 text-blue-100 font-medium hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="line-clamp-2">{item.label}</span>
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* ========================================================= */}
        {/* TAB 1: BERANDA                                            */}
        {/* ========================================================= */}
        <section
          id="tab-beranda"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'beranda' ? '' : 'hidden'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 flex">
              {(() => {
                const hasArticleImage = Boolean(activeHeroSlide?.gambar);
                const isHeroLight = hasArticleImage
                  ? false
                  : isHeroBackgroundLight(heroGradient, heroBgAvgColor);
                const opacityVal =
                  typeof heroGradient.opacity === 'number'
                    ? heroGradient.opacity
                    : 78;
                const alphaEdge = Math.max(0, Math.min(0.95, opacityVal / 100));
                const alphaMid = Math.max(0, alphaEdge - 0.06);
                const slideBgUrl = activeHeroSlide?.gambar || heroBgUrl;

                const goToPrevSlide = () => {
                  if (heroBeritaSlides.length <= 1) return;
                  setHeroSlideIndex(
                    (prev) =>
                      (prev - 1 + heroBeritaSlides.length) %
                      heroBeritaSlides.length
                  );
                };

                const goToNextSlide = () => {
                  if (heroBeritaSlides.length <= 1) return;
                  setHeroSlideIndex(
                    (prev) => (prev + 1) % heroBeritaSlides.length
                  );
                };

                return (
                  <div
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Slider Berita Utama"
                    tabIndex={0}
                    onMouseEnter={() => setIsHeroSliderPaused(true)}
                    onMouseLeave={() => setIsHeroSliderPaused(false)}
                    onFocus={() => setIsHeroSliderPaused(true)}
                    onBlur={() => setIsHeroSliderPaused(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') goToPrevSlide();
                      if (e.key === 'ArrowRight') goToNextSlide();
                    }}
                    className={`w-full min-h-[290px] sm:min-h-[330px] relative overflow-hidden rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xl border-0 transition-colors duration-300 flex flex-col justify-between gap-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isHeroLight ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {/* Layer 1: Gambar Sampul Berita atau Latar Belakang Hero */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-cover bg-center transition-all duration-500"
                      style={{
                        backgroundImage: slideBgUrl
                          ? `url("${slideBgUrl}")`
                          : undefined,
                      }}
                    />

                    {/* Layer 2: Scrim / Gradien Overlay */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 transition-all duration-500"
                      style={{
                        backgroundImage: hasArticleImage
                          ? 'linear-gradient(to right, rgba(9, 18, 33, 0.92), rgba(9, 18, 33, 0.72), rgba(9, 18, 33, 0.35))'
                          : `linear-gradient(to bottom right, ${hexToRgba(heroGradient.from, alphaEdge, DEFAULT_HERO_GRADIENT.from)}, ${hexToRgba(heroGradient.via, alphaMid, DEFAULT_HERO_GRADIENT.via)}, ${hexToRgba(heroGradient.to, alphaEdge, DEFAULT_HERO_GRADIENT.to)})`,
                      }}
                    />

                    {/* Watermark Berita (Ditampilkan saat slide belum memiliki gambar sampul) */}
                    {!hasArticleImage && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -right-4 sm:right-8 top-1/2 -translate-y-1/2 flex items-center justify-center z-0"
                      >
                        <div className="relative flex items-center justify-center">
                          <div
                            className={`absolute w-44 h-44 sm:w-64 sm:h-64 rounded-full border ${
                              isHeroLight
                                ? 'border-slate-900/[0.08]'
                                : 'border-white/[0.06]'
                            }`}
                          />
                          <div
                            className={`absolute w-32 h-32 sm:w-48 sm:h-48 rounded-full border border-dashed ${
                              isHeroLight
                                ? 'border-slate-900/[0.10]'
                                : 'border-white/[0.08]'
                            }`}
                          />
                          <Newspaper
                            strokeWidth={1.35}
                            className={`w-36 h-36 sm:w-48 sm:h-48 lg:w-56 lg:h-56 -rotate-12 ${
                              isHeroLight
                                ? 'text-slate-900/[0.08] sm:text-slate-900/[0.11]'
                                : 'text-white/[0.09] sm:text-white/[0.12]'
                            }`}
                          />
                        </div>
                      </div>
                    )}

                    {/* Baris Atas: Metadata Berita & Aksi Cepat Admin */}
                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                      {activeHeroSlide ? (
                        <div
                          className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs font-bold ${
                            isHeroLight ? 'text-slate-800' : 'text-sky-200'
                          }`}
                        >
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                              isHeroLight
                                ? 'bg-slate-900/10 text-slate-950'
                                : 'bg-sky-500/25 text-sky-100 border border-sky-300/30'
                            }`}
                          >
                            {activeHeroSlide.kategori}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{activeHeroSlide.tanggal}</span>
                          <span aria-hidden="true" className="hidden sm:inline">
                            ·
                          </span>
                          <span className="hidden sm:inline truncate max-w-[200px]">
                            {activeHeroSlide.penulis}
                          </span>
                        </div>
                      ) : (
                        <span
                          className={`text-xs font-bold ${
                            isHeroLight ? 'text-slate-800' : 'text-sky-200'
                          }`}
                        >
                          Berita &amp; Pengumuman
                        </span>
                      )}

                      {(canManageBerita || isAdminLoggedIn) && (
                        <div className="no-print flex items-center gap-1.5 shrink-0">
                          {canManageBerita && (
                            <button
                              type="button"
                              onClick={() => openBeritaEditor(null)}
                              title="Tambah Berita Baru"
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[11px] font-bold shadow-sm transition-all ${
                                isHeroLight
                                  ? 'bg-slate-900/10 hover:bg-slate-900/20 text-slate-900'
                                  : 'bg-white/15 hover:bg-white/25 text-white'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Berita</span>
                            </button>
                          )}
                          {isAdminLoggedIn && (
                            <button
                              type="button"
                              onClick={() => setLogoModalOpen(true)}
                              title="Edit Background & Gradien Hero"
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl backdrop-blur-md text-[11px] font-bold shadow-sm transition-all ${
                                isHeroLight
                                  ? 'bg-slate-900/10 hover:bg-slate-900/20 text-slate-900'
                                  : 'bg-white/15 hover:bg-white/25 text-white'
                              }`}
                            >
                              <Palette className="w-3.5 h-3.5" />
                              <span>Atur Hero</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Konten Slide Berita Aktif */}
                    <div className="relative z-10 max-w-2xl space-y-2.5">
                      {activeHeroSlide ? (
                        <>
                          <h2
                            onClick={() => openBeritaArticle(activeHeroSlide.id)}
                            className={`cursor-pointer text-xl sm:text-3xl font-extrabold tracking-tight leading-snug line-clamp-2 hover:underline decoration-2 underline-offset-4 ${
                              isHeroLight ? 'text-slate-950' : 'text-white'
                            }`}
                          >
                            {activeHeroSlide.judul}
                          </h2>
                          <p
                            className={`text-xs sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-3 ${
                              isHeroLight
                                ? 'text-slate-800'
                                : 'text-blue-100/95'
                            }`}
                          >
                            {activeHeroSlide.ringkasan}
                          </p>
                        </>
                      ) : (
                        <>
                          <h2
                            className={`text-xl sm:text-3xl font-extrabold tracking-tight ${
                              isHeroLight ? 'text-slate-950' : 'text-white'
                            }`}
                          >
                            Berita &amp; Pengumuman SMKN 6 Garut
                          </h2>
                          <p
                            className={`text-xs sm:text-sm ${
                              isHeroLight ? 'text-slate-800' : 'text-blue-100'
                            }`}
                          >
                            Belum ada berita yang dipublikasikan. Tambahkan
                            artikel melalui menu Berita atau tombol + Berita.
                          </p>
                        </>
                      )}
                    </div>

                    {/* Baris Bawah: Tombol Baca & Navigasi Slider */}
                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {activeHeroSlide && (
                          <button
                            type="button"
                            onClick={() => openBeritaArticle(activeHeroSlide.id)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all ${
                              isHeroLight
                                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                                : 'bg-white hover:bg-blue-50 text-blue-900'
                            }`}
                          >
                            <span>Baca Selengkapnya</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                        <a
                          href={TAB_PATHS.berita}
                          onClick={(e) => {
                            e.preventDefault();
                            switchTab('berita');
                          }}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                            isHeroLight
                              ? 'bg-slate-900/5 hover:bg-slate-900/10 border-slate-900/15 text-slate-900'
                              : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                          }`}
                        >
                          <span>Semua Berita</span>
                        </a>
                      </div>

                      {heroBeritaSlides.length > 1 && (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5 mr-1">
                            {heroBeritaSlides.map((slide, idx) => {
                              const isCurrent = idx === activeHeroSlideIdx;
                              return (
                                <button
                                  key={slide.id}
                                  type="button"
                                  aria-label={`Pilih slide berita ${idx + 1}: ${slide.judul}`}
                                  onClick={() => setHeroSlideIndex(idx)}
                                  className={`h-2 rounded-full transition-all duration-200 ${
                                    isCurrent
                                      ? isHeroLight
                                        ? 'w-6 bg-slate-900'
                                        : 'w-6 bg-white'
                                      : isHeroLight
                                      ? 'w-2 bg-slate-900/30 hover:bg-slate-900/50'
                                      : 'w-2 bg-white/40 hover:bg-white/70'
                                  }`}
                                />
                              );
                            })}
                          </div>
                          <span
                            className={`text-[11px] font-bold tabular-nums mr-1 hidden sm:inline ${
                              isHeroLight ? 'text-slate-700' : 'text-blue-100'
                            }`}
                          >
                            {activeHeroSlideIdx + 1}/{heroBeritaSlides.length}
                          </span>
                          <button
                            type="button"
                            aria-label="Berita sebelumnya"
                            onClick={goToPrevSlide}
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                              isHeroLight
                                ? 'bg-slate-900/10 hover:bg-slate-900/20 border-slate-900/15 text-slate-900'
                                : 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                            }`}
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Berita berikutnya"
                            onClick={goToNextSlide}
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                              isHeroLight
                                ? 'bg-slate-900/10 hover:bg-slate-900/20 border-slate-900/15 text-slate-900'
                                : 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                            }`}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Panel Link Terkait di Sebelah Hero */}
            <aside
              id="beranda-link-terkait"
              aria-label="Link Terkait"
              className="lg:col-span-4 glass-card rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <Link2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                        Link Terkait
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Akses cepat layanan &amp; tautan resmi
                      </p>
                    </div>
                  </div>
                  {isAdminLoggedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setLinkEditId(null);
                        setLinkModalOpen(true);
                      }}
                      className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold shadow-sm transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  )}
                </div>

                {/* Filter Kategori Interaktif */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 overflow-x-auto">
                  {[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'Pemerintah', label: 'Pemerintah' },
                    { value: 'Internal Sekolah', label: 'Internal' },
                    { value: 'Media Sosial & Kontak', label: 'Resmi' },
                  ].map((tab) => {
                    const isActive = filterLinkKategori === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => setFilterLinkKategori(tab.value)}
                        className={`flex-1 min-w-fit px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                          isActive
                            ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Daftar Tautan */}
              <div className="flex-1 max-h-[250px] lg:max-h-[265px] overflow-y-auto pr-0.5 divide-y divide-slate-200/70 dark:divide-slate-700/60">
                {filteredLinks.length === 0 ? (
                  <div className="py-8 px-3 text-center space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Belum ada tautan pada kategori ini.
                    </p>
                    {isAdminLoggedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          setLinkEditId(null);
                          setLinkModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Link Terkait
                      </button>
                    )}
                  </div>
                ) : (
                  filteredLinks.map((item) => {
                    const safeHref = getSafeHref(item.url);
                    const hostLabel = extractLinkHost(item.url);
                    const CategoryIcon = resolveLinkIconComponent(item);
                    const iconColorClass =
                      item.kategori === 'Pemerintah'
                        ? 'bg-sky-100/90 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
                        : item.kategori === 'Internal Sekolah'
                        ? 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                        : 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300';

                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-1.5 py-1.5 first:pt-0.5 last:pb-0.5"
                      >
                        <a
                          href={safeHref}
                          target={safeHref.startsWith('/') ? undefined : '_blank'}
                          rel={
                            safeHref.startsWith('/')
                              ? undefined
                              : 'noopener noreferrer'
                          }
                          title={item.keterangan || item.url}
                          className="flex-1 min-w-0 min-h-[42px] flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors duration-150 group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden shrink-0 ${iconColorClass}`}
                            >
                              {item.ikonUrl ? (
                                <img
                                  src={item.ikonUrl}
                                  alt={item.judul}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <CategoryIcon className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors duration-150">
                                {item.judul}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {item.kategori} <span aria-hidden="true">·</span>{' '}
                                {hostLabel}
                              </p>
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all duration-150 shrink-0" />
                        </a>

                        {isAdminLoggedIn && (
                          <div className="no-print flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setLinkEditId(item.id);
                                setLinkModalOpen(true);
                              }}
                              title="Edit Link Terkait"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:text-slate-400 dark:hover:text-sky-300 dark:hover:bg-sky-900/40 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteLinkId(item.id)}
                              title="Hapus Link Terkait"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-300 dark:hover:bg-rose-900/40 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>

          {/* Kartu Cepat Menu Utama (Beranda) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                Akses Cepat Kurikulum
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                TA {globalTahunAjaran} <span aria-hidden="true">·</span> Semester{' '}
                {globalSemester}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-3.5">
              {[
                {
                  tab: 'kalender' as TabId,
                  title: 'Kalender Akademik',
                  metaId: 'badge-beranda-ta',
                  meta: `${kalenderAkademikData.length} Agenda`,
                  icon: CalendarDays,
                  cardBg:
                    'bg-gradient-to-br from-sky-100/85 via-white/70 to-cyan-100/80 dark:from-sky-900/55 dark:via-navy-900/65 dark:to-cyan-950/55 border-sky-200/90 dark:border-sky-400/25 hover:border-sky-300 dark:hover:border-sky-400/45',
                  orbBg: 'bg-sky-400/35 dark:bg-sky-400/20',
                  motifColor: 'text-sky-600/12 dark:text-sky-300/12',
                  iconBox:
                    'bg-sky-600 text-white shadow-sm shadow-sky-600/25',
                  metaColor: 'text-sky-800/80 dark:text-sky-200/85',
                  arrowHover:
                    'group-hover:text-sky-600 dark:group-hover:text-sky-300',
                },
                {
                  tab: 'jadwal' as TabId,
                  title: 'Jadwal Pelajaran',
                  meta: `${jadwalPelajaranData.length} Jadwal`,
                  icon: Clock,
                  cardBg:
                    'bg-gradient-to-br from-indigo-100/85 via-white/70 to-blue-100/80 dark:from-indigo-900/55 dark:via-navy-900/65 dark:to-blue-950/55 border-indigo-200/90 dark:border-indigo-400/25 hover:border-indigo-300 dark:hover:border-indigo-400/45',
                  orbBg: 'bg-indigo-400/35 dark:bg-indigo-400/20',
                  motifColor: 'text-indigo-600/12 dark:text-indigo-300/12',
                  iconBox:
                    'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25',
                  metaColor: 'text-indigo-800/80 dark:text-indigo-200/85',
                  arrowHover:
                    'group-hover:text-indigo-600 dark:group-hover:text-indigo-300',
                },
                {
                  tab: 'staff' as TabId,
                  title: 'Staff Pengajar',
                  metaId: 'badge-beranda-staff',
                  meta: `${staffPengajarData.length} Guru Aktif`,
                  icon: UserCog,
                  cardBg:
                    'bg-gradient-to-br from-amber-100/85 via-white/70 to-orange-100/80 dark:from-amber-900/45 dark:via-navy-900/65 dark:to-orange-950/45 border-amber-200/90 dark:border-amber-400/25 hover:border-amber-300 dark:hover:border-amber-400/45',
                  orbBg: 'bg-amber-400/35 dark:bg-amber-400/20',
                  motifColor: 'text-amber-600/12 dark:text-amber-300/12',
                  iconBox:
                    'bg-amber-500 text-white shadow-sm shadow-amber-500/25',
                  metaColor: 'text-amber-900/80 dark:text-amber-200/85',
                  arrowHover:
                    'group-hover:text-amber-600 dark:group-hover:text-amber-300',
                },
                {
                  tab: 'nilai' as TabId,
                  title: 'Hasil Ujian',
                  metaId: 'badge-beranda-drive',
                  meta: canManageHasilUjian
                    ? `${driveFolders.length} Folder`
                    : 'Arsip Ujian',
                  icon: FolderOpen,
                  cardBg:
                    'bg-gradient-to-br from-blue-100/85 via-white/70 to-sky-100/80 dark:from-blue-900/55 dark:via-navy-900/65 dark:to-sky-950/55 border-blue-200/90 dark:border-blue-400/25 hover:border-blue-300 dark:hover:border-blue-400/45',
                  orbBg: 'bg-blue-500/30 dark:bg-blue-400/20',
                  motifColor: 'text-blue-600/12 dark:text-blue-300/12',
                  iconBox:
                    'bg-blue-600 text-white shadow-sm shadow-blue-600/25',
                  metaColor: 'text-blue-900/80 dark:text-blue-200/85',
                  arrowHover:
                    'group-hover:text-blue-600 dark:group-hover:text-blue-300',
                },
                {
                  tab: 'dokumen' as TabId,
                  title: 'Dokumen Kurikulum',
                  metaId: 'badge-beranda-dokumen',
                  meta: `${dokumenKurikulumData.length} Dokumen`,
                  icon: FileText,
                  cardBg:
                    'bg-gradient-to-br from-emerald-100/85 via-white/70 to-teal-100/80 dark:from-emerald-900/50 dark:via-navy-900/65 dark:to-teal-950/50 border-emerald-200/90 dark:border-emerald-400/25 hover:border-emerald-300 dark:hover:border-emerald-400/45',
                  orbBg: 'bg-emerald-400/35 dark:bg-emerald-400/20',
                  motifColor: 'text-emerald-600/12 dark:text-emerald-300/12',
                  iconBox:
                    'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25',
                  metaColor: 'text-emerald-900/80 dark:text-emerald-200/85',
                  arrowHover:
                    'group-hover:text-emerald-600 dark:group-hover:text-emerald-300',
                },
                {
                  tab: 'walikelas' as TabId,
                  title: 'Wali Kelas',
                  metaId: 'badge-beranda-walikelas',
                  meta: `${waliKelasData.length} Rombel`,
                  icon: Users,
                  cardBg:
                    'bg-gradient-to-br from-purple-100/85 via-white/70 to-fuchsia-100/80 dark:from-purple-900/50 dark:via-navy-900/65 dark:to-fuchsia-950/50 border-purple-200/90 dark:border-purple-400/25 hover:border-purple-300 dark:hover:border-purple-400/45',
                  orbBg: 'bg-purple-400/35 dark:bg-purple-400/20',
                  motifColor: 'text-purple-600/12 dark:text-purple-300/12',
                  iconBox:
                    'bg-purple-600 text-white shadow-sm shadow-purple-600/25',
                  metaColor: 'text-purple-900/80 dark:text-purple-200/85',
                  arrowHover:
                    'group-hover:text-purple-600 dark:group-hover:text-purple-300',
                },
              ].map((card) => {
                const CardIcon = card.icon;
                return (
                  <a
                    key={card.tab}
                    href={TAB_PATHS[card.tab]}
                    onClick={(e) => {
                      e.preventDefault();
                      switchTab(card.tab);
                    }}
                    className={`relative overflow-hidden cursor-pointer backdrop-blur-xl border rounded-2xl p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_26px_rgba(2,6,23,0.38),inset_0_1px_0_rgba(255,255,255,0.1)] hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-3.5 group ${card.cardBg}`}
                  >
                    {/* Ambient Glow & Thematic Background Motif */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-7 -right-7 w-20 h-20 rounded-full blur-xl ${card.orbBg}`}
                    />
                    <CardIcon
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-3 -right-3 w-16 h-16 -rotate-12 transition-transform duration-200 group-hover:scale-110 ${card.motifColor}`}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBox}`}
                      >
                        <CardIcon className="w-5 h-5" />
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 text-slate-500/75 dark:text-slate-400 group-hover:translate-x-0.5 transition-all duration-150 shrink-0 ${card.arrowHover}`}
                      />
                    </div>
                    <div className="relative z-10 min-w-0">
                      <h3 className="text-sm font-bold text-navy-900 dark:text-white leading-snug truncate">
                        {card.title}
                      </h3>
                      <p
                        id={card.metaId}
                        className={`text-xs font-semibold mt-0.5 tabular-nums truncate ${card.metaColor}`}
                      >
                        {card.meta}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Bagian Berita & Pengumuman Terbaru (Beranda) */}
          <div id="beranda-berita-section" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Newspaper className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white leading-tight">
                    Berita &amp; Pengumuman Terbaru
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                    Informasi resmi kegiatan akademik dan kurikulum SMKN 6 Garut
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {canManageBerita && (
                  <button
                    type="button"
                    onClick={() => openBeritaEditor(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Berita
                  </button>
                )}
                <a
                  href={TAB_PATHS.berita}
                  onClick={(e) => {
                    e.preventDefault();
                    switchTab('berita');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs font-bold text-sky-700 dark:text-sky-300 shadow-sm transition-all"
                >
                  <span>Semua Berita</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {beritaData.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Belum ada berita atau pengumuman yang dipublikasikan.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {beritaData.slice(0, 3).map((item) => (
                  <article
                    key={item.id}
                    onClick={() => openBeritaArticle(item.id)}
                    className="cursor-pointer glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
                  >
                    <div>
                      {item.gambar && (
                        <div className="h-40 w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-200/70 dark:border-slate-700/70">
                          <img
                            src={item.gambar}
                            alt={item.judul}
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        </div>
                      )}
                      <div className="p-5 pb-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${beritaKatColors[item.kategori]}`}
                          >
                            {item.kategori}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {item.tanggal}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white leading-snug line-clamp-2">
                          {item.judul}
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                          {item.ringkasan}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-xs font-bold text-sky-600 dark:text-sky-400">
                      <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400 max-w-[60%]">
                        {item.penulis}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        Baca <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 2: KALENDER AKADEMIK                                  */}
        {/* ========================================================= */}
        <section
          id="tab-kalender"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'kalender' ? '' : 'hidden'
          }`}
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-sky-600 text-white">
                  AGENDA AKADEMIK
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1.5">
                  Kalender Akademik TA 2026/2027
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Jadwal hari efektif KBM, asesmen sumatif, uji kompetensi,
                  pengolahan rapor, dan libur semester.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  id="filter-kalender-semester"
                  value={filterKalenderSemester}
                  onChange={(e) => setFilterKalenderSemester(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
                >
                  <option value="ALL">Semua Semester</option>
                  <option value="Ganjil">Semester Ganjil</option>
                  <option value="Genap">Semester Genap</option>
                </select>
                <select
                  id="filter-kalender-jenis"
                  value={filterKalenderJenis}
                  onChange={(e) => setFilterKalenderJenis(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
                >
                  <option value="ALL">Semua Kategori</option>
                  <option value="KBM">KBM</option>
                  <option value="Penilaian">Penilaian</option>
                  <option value="Rapor">Rapor</option>
                  <option value="Libur">Libur</option>
                </select>
              </div>
            </div>

            {/* Baris Kontrol Admin Kalender Akademik (Unggah Excel & Edit Manual) */}
            {isAdminLoggedIn && (
              <div
                id="admin-kalender-controls"
                className="flex mt-4 p-4 rounded-2xl bg-sky-50/90 dark:bg-slate-900/80 border border-sky-200 dark:border-sky-800/60 flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                      Pengelolaan Kalender Akademik (Mode Admin)
                    </p>
                    <p
                      id="kalender-source-info"
                      className="text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      Sumber Aktif: {kalenderSourceLabel}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={kalenderExcelInputRef}
                    type="file"
                    id="kalender-excel-input"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleKalenderExcelUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => kalenderExcelInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportKalenderTemplate(kalenderAkademikData);
                      showToast(
                        'Template Excel Kalender Akademik berhasil diunduh.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Template Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setKalenderEditIndex(null);
                      setKalenderModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />+ Tambah Agenda
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateKalenderData(
                        JSON.parse(JSON.stringify(defaultKalenderAkademikData)),
                        DEFAULT_SOURCE_LABEL
                      );
                      showToast(
                        'Kalender akademik dikembalikan ke data standar.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>
            )}

            {/* Daftar Kalender Akademik: Tabel pada Mode Desktop & Kartu pada Mode Mobile */}
            <div className="mt-5">
              {filteredKalender.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30">
                  <p className="text-sm font-bold text-navy-900 dark:text-white">
                    Agenda Kalender Akademik Tidak Ditemukan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Tidak ada agenda kalender akademik yang sesuai dengan filter
                    semester atau kategori yang dipilih.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                          <th className="py-3.5 px-4">Tanggal / Waktu</th>
                          <th className="py-3.5 px-4">Semester</th>
                          <th className="py-3.5 px-4">
                            Agenda Kegiatan Akademik
                          </th>
                          <th className="py-3.5 px-4">Kategori</th>
                          <th className="py-3.5 px-4">Keterangan / Sasaran</th>
                          {isAdminLoggedIn && (
                            <th
                              id="kalender-admin-col-header"
                              className="py-3.5 px-4 text-right"
                            >
                              Aksi
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody
                        id="kalender-table-body"
                        className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/60 dark:bg-slate-900/40"
                      >
                        {filteredKalender.map((item) => (
                          <tr
                            key={item.originalIndex}
                            className="hover:bg-sky-50/60 dark:hover:bg-slate-800/60 transition-colors"
                          >
                            <td className="py-3.5 px-4 font-bold text-navy-900 dark:text-white whitespace-nowrap">
                              {item.tanggal}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold">
                              {item.semester}
                            </td>
                            <td className="py-3.5 px-4 font-semibold">
                              {item.agenda}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  katColors[item.kategori] ||
                                  'bg-slate-200 text-slate-800'
                                }`}
                              >
                                {item.kategori}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                              {item.keterangan}
                            </td>
                            {isAdminLoggedIn && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setKalenderEditIndex(item.originalIndex);
                                      setKalenderModalOpen(true);
                                    }}
                                    title="Edit Agenda"
                                    className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = kalenderAkademikData.filter(
                                        (_, idx) => idx !== item.originalIndex
                                      );
                                      updateKalenderData(
                                        next,
                                        'Edit Manual Admin Kurikulum'
                                      );
                                      showToast(
                                        'Agenda kalender akademik dihapus.'
                                      );
                                    }}
                                    title="Hapus Agenda"
                                    className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredKalender.map((item) => (
                      <div
                        key={item.originalIndex}
                        className="glass-subcard p-4 rounded-2xl space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                katColors[item.kategori] ||
                                'bg-slate-200 text-slate-800'
                              }`}
                            >
                              {item.kategori}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              Semester {item.semester}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 dark:text-sky-400">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                            {item.tanggal}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-navy-900 dark:text-white leading-snug">
                            {item.agenda}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {item.keterangan}
                          </p>
                        </div>

                        {isAdminLoggedIn && (
                          <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setKalenderEditIndex(item.originalIndex);
                                setKalenderModalOpen(true);
                              }}
                              title="Edit Agenda"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 dark:bg-amber-900/50 dark:text-amber-300 text-[11px] font-bold transition-colors"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = kalenderAkademikData.filter(
                                  (_, idx) => idx !== item.originalIndex
                                );
                                updateKalenderData(
                                  next,
                                  'Edit Manual Admin Kurikulum'
                                );
                                showToast('Agenda kalender akademik dihapus.');
                              }}
                              title="Hapus Agenda"
                              className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 3: JADWAL PELAJARAN                                   */}
        {/* ========================================================= */}
        <section
          id="tab-jadwal"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'jadwal' ? '' : 'hidden'
          }`}
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-indigo-600 text-white">
                  JADWAL KBM REGULER
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1.5">
                  Jadwal Pelajaran Per Kelas / Rombel
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Distribusi jam tatap muka, mata pelajaran kejuruan/umum, guru
                  pengampu, dan ruang praktik.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  id="filter-jadwal-hari"
                  value={filterJadwalHari}
                  onChange={(e) => setFilterJadwalHari(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="ALL">Semua Hari</option>
                  <option value="Senin">Senin</option>
                  <option value="Selasa">Selasa</option>
                  <option value="Rabu">Rabu</option>
                  <option value="Kamis">Kamis</option>
                  <option value="Jumat">Jumat</option>
                  <option value="Sabtu">Sabtu</option>
                </select>
                <input
                  type="text"
                  id="filter-jadwal-search"
                  value={filterJadwalSearch}
                  onChange={(e) => setFilterJadwalSearch(e.target.value)}
                  placeholder="Cari kelas, mapel, guru..."
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Baris Kontrol Admin Jadwal Pelajaran (Unggah Excel & Edit Manual) */}
            {isAdminLoggedIn && (
              <div
                id="admin-jadwal-controls"
                className="flex mt-4 p-4 rounded-2xl bg-indigo-50/90 dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-800/60 flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                      Pengelolaan Jadwal Pelajaran (Mode Admin)
                    </p>
                    <p
                      id="jadwal-source-info"
                      className="text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      Sumber Aktif: {jadwalSourceLabel}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={jadwalExcelInputRef}
                    type="file"
                    id="jadwal-excel-input"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleJadwalExcelUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => jadwalExcelInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportJadwalTemplate(
                        jadwalPelajaranData.length > 0
                          ? jadwalPelajaranData
                          : defaultJadwalPelajaranData
                      );
                      showToast(
                        'Template Excel Jadwal Pelajaran berhasil diunduh.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Template Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJadwalEditIndex(null);
                      setJadwalModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />+ Tambah Jadwal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateJadwalData([], 'Jadwal Dikosongkan Admin');
                      showToast(
                        'Seluruh daftar jadwal pelajaran telah dikosongkan.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/50 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Kosongkan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateJadwalData(
                        JSON.parse(JSON.stringify(defaultJadwalPelajaranData)),
                        DEFAULT_SOURCE_LABEL
                      );
                      showToast(
                        'Jadwal pelajaran dikembalikan ke data standar.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4">Hari</th>
                    <th className="py-3.5 px-4">Jam Ke- / Waktu</th>
                    <th className="py-3.5 px-4">Kelas</th>
                    <th className="py-3.5 px-4">Mata Pelajaran</th>
                    <th className="py-3.5 px-4">Guru Pengampu</th>
                    <th className="py-3.5 px-4">Ruang / Lab</th>
                    {isAdminLoggedIn && (
                      <th
                        id="jadwal-admin-col-header"
                        className="py-3.5 px-4 text-right"
                      >
                        Aksi
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody
                  id="jadwal-table-body"
                  className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/60 dark:bg-slate-900/40"
                >
                  {jadwalPelajaranData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdminLoggedIn ? 7 : 6}
                        className="py-10 px-4 text-center text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400"
                      >
                        Belum ada jadwal pelajaran yang ditambahkan.
                      </td>
                    </tr>
                  ) : filteredJadwal.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdminLoggedIn ? 7 : 6}
                        className="py-8 px-4 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400"
                      >
                        Tidak ada jadwal pelajaran yang sesuai dengan filter
                        hari atau kata kunci pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredJadwal.map((item) => (
                      <tr
                        key={item.originalIndex}
                        className="hover:bg-indigo-50/60 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-bold text-indigo-700 dark:text-indigo-400 whitespace-nowrap">
                          {item.hari}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                          {item.jam}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-navy-900 dark:text-white whitespace-nowrap">
                          {item.kelas}
                        </td>
                        <td className="py-3.5 px-4 font-semibold">
                          {item.mapel}
                        </td>
                        <td className="py-3.5 px-4 text-xs">{item.guru}</td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.ruang}
                        </td>
                        {isAdminLoggedIn && (
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setJadwalEditIndex(item.originalIndex);
                                  setJadwalModalOpen(true);
                                }}
                                title="Edit Jadwal"
                                className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = jadwalPelajaranData.filter(
                                    (_, idx) => idx !== item.originalIndex
                                  );
                                  updateJadwalData(
                                    next,
                                    'Edit Manual Admin Kurikulum'
                                  );
                                  showToast('Baris jadwal pelajaran dihapus.');
                                }}
                                title="Hapus Jadwal"
                                className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 4: STAFF PENGAJAR                                     */}
        {/* ========================================================= */}
        <section
          id="tab-staff"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'staff' ? '' : 'hidden'
          }`}
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-500 text-navy-950">
                  DIREKTORI PENDIDIK
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1.5">
                  Data Staff Pengajar & Wali Kelas
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Daftar guru mata pelajaran produktif TJKT/TKJ, guru
                  normatif-adaptif, serta tugas tambahan.
                </p>
              </div>
              <div className="relative w-full lg:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  id="search-staff"
                  value={searchStaff}
                  onChange={(e) => setSearchStaff(e.target.value)}
                  placeholder="Cari nama guru, NIP, atau mapel..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                />
                {searchStaff && (
                  <button
                    type="button"
                    onClick={() => setSearchStaff('')}
                    aria-label="Hapus pencarian staff"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Baris Kontrol Admin Staff Pengajar (Unggah Excel & Edit Manual) */}
            {isAdminLoggedIn && (
              <div
                id="admin-staff-controls"
                className="flex mt-4 p-4 rounded-2xl bg-amber-50/90 dark:bg-slate-900/80 border border-amber-200 dark:border-amber-800/60 flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-navy-950 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                      Pengelolaan Data Staff Pengajar (Mode Admin)
                    </p>
                    <p
                      id="staff-source-info"
                      className="text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      Sumber Aktif: {staffSourceLabel}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={staffExcelInputRef}
                    type="file"
                    id="staff-excel-input"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleStaffExcelUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => staffExcelInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportStaffTemplate(staffPengajarData);
                      showToast(
                        'Template Excel Staff Pengajar berhasil diunduh.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Template Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStaffEditIndex(null);
                      setStaffModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-navy-950 text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />+ Tambah Guru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateStaffData(
                        JSON.parse(JSON.stringify(defaultStaffPengajarData)),
                        DEFAULT_SOURCE_LABEL
                      );
                      showToast(
                        'Data staff pengajar dikembalikan ke data standar.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>
            )}

            {/* Grid Kartu Staff Pengajar */}
            <div
              id="staff-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6"
            >
              {filteredStaff.length === 0 ? (
                <div className="col-span-full py-10 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30">
                  <p className="text-sm font-bold text-navy-900 dark:text-white">
                    Data Staff Pengajar Tidak Ditemukan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Ubah kata kunci pencarian nama guru, NIP, atau mata
                    pelajaran.
                  </p>
                </div>
              ) : (
                filteredStaff.map((g) => (
                  <div
                    key={g.originalIndex}
                    className="glass-subcard p-4 rounded-2xl space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                          {g.kode}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          NIP. {g.nip}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-navy-900 dark:text-white">
                          {g.nama}
                        </h3>
                        <p className="text-xs font-semibold text-sky-600 dark:text-sky-400 mt-0.5">
                          {g.jabatan}
                        </p>
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                      <p>
                        <span className="font-semibold">Mapel:</span> {g.mapel}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <p>
                          <span className="font-semibold">Rombel:</span>{' '}
                          {g.rombel}
                        </p>
                        {isAdminLoggedIn && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setStaffEditIndex(g.originalIndex);
                                setStaffModalOpen(true);
                              }}
                              title="Edit Data Guru"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 dark:bg-amber-900/50 dark:text-amber-300 text-[11px] font-bold transition-colors"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = staffPengajarData.filter(
                                  (_, idx) => idx !== g.originalIndex
                                );
                                updateStaffData(
                                  next,
                                  'Edit Manual Admin Kurikulum'
                                );
                                showToast('Data staff pengajar dihapus.');
                              }}
                              title="Hapus Data Guru"
                              className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 5: DOKUMEN KURIKULUM                                  */}
        {/* ========================================================= */}
        <section
          id="tab-dokumen"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'dokumen' ? '' : 'hidden'
          }`}
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-600 text-white">
                  PERANGKAT & ARSIP AKADEMIK
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1.5">
                  Dokumen Kurikulum & Perangkat Ajar
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Dokumen resmi Kurikulum Satuan Pendidikan (KSP), SK Pembagian
                  Tugas, CP/ATP, dan Panduan Penilaian.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  id="filter-dokumen-kategori"
                  value={filterDokumenKategori}
                  onChange={(e) => setFilterDokumenKategori(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="ALL">Semua Kategori Dokumen</option>
                  <option value="Kurikulum">Kurikulum Satuan (KSP)</option>
                  <option value="SK & Regulasi">SK & Regulasi Akademik</option>
                  <option value="Perangkat Ajar">CP, ATP & Modul Ajar</option>
                  <option value="Asesmen">Panduan Asesmen & Rapor</option>
                </select>
              </div>
            </div>

            {/* Baris Kontrol Admin / Guru Dokumen Kurikulum (Tambah & Hapus) */}
            {canManageDokumen && (
              <div
                id="admin-dokumen-controls"
                className="flex mt-4 p-4 rounded-2xl bg-emerald-50/90 dark:bg-slate-900/80 border border-emerald-200 dark:border-emerald-800/60 flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <FilePlus2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                      Pengelolaan Dokumen Kurikulum (
                      {isGuruLoggedIn ? 'Mode Guru' : 'Mode Admin'})
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Tambahkan dokumen kurikulum baru, perbarui informasi, atau
                      hapus dokumen yang tidak diperlukan.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDokumenEditIndex(null);
                      setDokumenModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />+ Tambah Dokumen
                  </button>
                  {isAdminLoggedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        updateDokumenData(
                          JSON.parse(JSON.stringify(defaultDokumenKurikulumData)),
                          DEFAULT_SOURCE_LABEL
                        );
                        showToast(
                          'Daftar dokumen kurikulum dikembalikan ke data awal.'
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Daftar Dokumen Kurikulum: List/Tabel pada Mode Desktop & Kartu pada Mode Mobile */}
            <div id="dokumen-grid" className="mt-6">
              {filteredDokumen.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30">
                  <p className="text-sm font-bold text-navy-900 dark:text-white">
                    Belum ada dokumen kurikulum pada kategori ini.
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Pilih kategori lain atau tambahkan dokumen kurikulum baru
                    melalui mode Admin atau Guru.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                          <th className="py-3.5 px-4">
                            Judul Dokumen Kurikulum
                          </th>
                          <th className="py-3.5 px-3">Kategori</th>
                          <th className="py-3.5 px-3 whitespace-nowrap">
                            Tanggal Terbit
                          </th>
                          <th className="py-3.5 px-3 whitespace-nowrap">
                            Format / Ukuran
                          </th>
                          <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/70 dark:bg-slate-900/50">
                        {filteredDokumen.map((d) => (
                          <tr
                            key={d.originalIndex}
                            className="hover:bg-emerald-50/60 dark:hover:bg-slate-800/70 transition-colors"
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                  <FileText className="w-4 h-4" />
                                </div>
                                <span className="font-bold text-navy-900 dark:text-white leading-snug">
                                  {d.judul}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                                {d.kategori}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {d.tanggal}
                            </td>
                            <td className="py-3.5 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {d.ukuran}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {d.url ? (
                                  <a
                                    href={d.url}
                                    target={
                                      d.url.startsWith('data:')
                                        ? undefined
                                        : '_blank'
                                    }
                                    rel={
                                      d.url.startsWith('data:')
                                        ? undefined
                                        : 'noopener noreferrer'
                                    }
                                    download={
                                      d.url.startsWith('/uploads/') ||
                                      d.url.startsWith('data:')
                                        ? `${d.judul || 'dokumen'}`
                                        : undefined
                                    }
                                    onClick={() =>
                                      showToast(`Membuka dokumen ${d.judul}...`)
                                    }
                                    title="Unduh / Buka Dokumen"
                                    className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors inline-flex items-center justify-center"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      showToast(`Mengunduh ${d.judul}...`)
                                    }
                                    title="Unduh Dokumen"
                                    className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors inline-flex items-center justify-center"
                                  >
                                    <Download className="w-4 h-4" />
                                  </button>
                                )}
                                {canManageDokumen && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDokumenEditIndex(d.originalIndex);
                                        setDokumenModalOpen(true);
                                      }}
                                      title="Edit Dokumen"
                                      className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next =
                                          dokumenKurikulumData.filter(
                                            (_, idx) => idx !== d.originalIndex
                                          );
                                        updateDokumenData(
                                          next,
                                          editSourceLabel
                                        );
                                        showToast(
                                          'Dokumen kurikulum berhasil dihapus.'
                                        );
                                      }}
                                      title="Hapus Dokumen"
                                      className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredDokumen.map((d) => (
                      <div
                        key={d.originalIndex}
                        className="glass-subcard p-4 rounded-2xl flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                              {d.kategori}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {d.tanggal}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-navy-900 dark:text-white leading-snug">
                            {d.judul}
                          </h3>
                        </div>
                        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">
                            {d.ukuran}
                          </span>
                          <div className="inline-flex items-center gap-1.5">
                            {d.url ? (
                              <a
                                href={d.url}
                                target={
                                  d.url.startsWith('data:')
                                    ? undefined
                                    : '_blank'
                                }
                                rel={
                                  d.url.startsWith('data:')
                                    ? undefined
                                    : 'noopener noreferrer'
                                }
                                download={
                                  d.url.startsWith('/uploads/') ||
                                  d.url.startsWith('data:')
                                    ? `${d.judul || 'dokumen'}`
                                    : undefined
                                }
                                onClick={() =>
                                  showToast(`Membuka dokumen ${d.judul}...`)
                                }
                                title="Unduh / Buka Dokumen"
                                className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm inline-flex items-center justify-center"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  showToast(`Mengunduh ${d.judul}...`)
                                }
                                title="Unduh Dokumen"
                                className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm inline-flex items-center justify-center"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            )}
                            {canManageDokumen && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDokumenEditIndex(d.originalIndex);
                                    setDokumenModalOpen(true);
                                  }}
                                  title="Edit Dokumen"
                                  className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = dokumenKurikulumData.filter(
                                      (_, idx) => idx !== d.originalIndex
                                    );
                                    updateDokumenData(
                                      next,
                                      editSourceLabel
                                    );
                                    showToast(
                                      'Dokumen kurikulum berhasil dihapus.'
                                    );
                                  }}
                                  title="Hapus Dokumen"
                                  className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 6: WALI KELAS                                         */}
        {/* ========================================================= */}
        <section
          id="tab-walikelas"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'walikelas' ? '' : 'hidden'
          }`}
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-purple-600 text-white">
                  KOORDINASI ROMBONGAN BELAJAR
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1.5">
                  Daftar Wali Kelas & Status Validasi Rapor
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Penugasan wali kelas per tingkat, jumlah siswa aktif, serta
                  progres kelengkapan nilai e-Rapor.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  id="filter-walikelas-tingkat"
                  value={filterWaliKelasTingkat}
                  onChange={(e) => setFilterWaliKelasTingkat(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-purple-500 outline-none"
                >
                  <option value="ALL">Semua Kelas (X - XII)</option>
                  <option value="X">Kelas X (Fase E)</option>
                  <option value="XI">Kelas XI (Fase F)</option>
                  <option value="XII">Kelas XII (Fase F Lanjut)</option>
                </select>
              </div>
            </div>

            {/* Baris Kontrol Admin Wali Kelas (Unggah Excel & Edit Manual) */}
            {isAdminLoggedIn && (
              <div
                id="admin-walikelas-controls"
                className="flex mt-4 p-4 rounded-2xl bg-purple-50/90 dark:bg-slate-900/80 border border-purple-200 dark:border-purple-800/60 flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                      Pengelolaan Data Wali Kelas (Mode Admin)
                    </p>
                    <p
                      id="walikelas-source-info"
                      className="text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      Sumber Aktif: {waliKelasSourceLabel}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={waliKelasExcelInputRef}
                    type="file"
                    id="walikelas-excel-input"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleWaliKelasExcelUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => waliKelasExcelInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportWaliKelasTemplate(waliKelasData);
                      showToast('Template Excel Wali Kelas berhasil diunduh.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Template Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWaliKelasEditIndex(null);
                      setWaliKelasModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />+ Tambah Wali Kelas
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateWaliKelasData(
                        JSON.parse(JSON.stringify(defaultWaliKelasData)),
                        DEFAULT_SOURCE_LABEL
                      );
                      showToast(
                        'Data wali kelas dikembalikan ke data standar.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4">Rombel</th>
                    <th className="py-3.5 px-4">Kelas</th>
                    <th className="py-3.5 px-4">Nama Wali Kelas</th>
                    <th className="py-3.5 px-4">NIP / NUPTK</th>
                    <th className="py-3.5 px-3 text-center">Jml Siswa</th>
                    <th className="py-3.5 px-4">Kontak Koordinasi</th>
                    <th className="py-3.5 px-4 text-center">Status e-Rapor</th>
                    {isAdminLoggedIn && (
                      <th
                        id="walikelas-admin-col-header"
                        className="py-3.5 px-4 text-right"
                      >
                        Aksi
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody
                  id="walikelas-table-body"
                  className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/60 dark:bg-slate-900/40"
                >
                  {filteredWaliKelas.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdminLoggedIn ? 8 : 7}
                        className="py-8 px-4 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400"
                      >
                        Tidak ada data wali kelas yang sesuai dengan filter
                        tingkat kelas yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    filteredWaliKelas.map((w) => {
                      const statusBadge =
                        w.statusRapor === 'Terverifikasi'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300';
                      return (
                        <tr
                          key={w.originalIndex}
                          className="hover:bg-purple-50/60 dark:hover:bg-slate-800/60 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-bold text-navy-900 dark:text-white whitespace-nowrap">
                            {w.kelas}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                            Kelas {w.tingkat}
                          </td>
                          <td className="py-3.5 px-4 font-semibold">
                            {w.nama}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap">
                            {w.nip}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold">
                            {w.siswa}
                          </td>
                          <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                            {w.kontak}
                          </td>
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusBadge}`}
                            >
                              {w.statusRapor}
                            </span>
                          </td>
                          {isAdminLoggedIn && (
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWaliKelasEditIndex(w.originalIndex);
                                    setWaliKelasModalOpen(true);
                                  }}
                                  title="Edit Wali Kelas"
                                  className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = waliKelasData.filter(
                                      (_, idx) => idx !== w.originalIndex
                                    );
                                    updateWaliKelasData(
                                      next,
                                      'Edit Manual Admin Kurikulum'
                                    );
                                    showToast('Data wali kelas dihapus.');
                                  }}
                                  title="Hapus Wali Kelas"
                                  className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 7: HASIL UJIAN (DIREKTORI FOLDER GOOGLE DRIVE)        */}
        {/* ========================================================= */}
        <section
          id="tab-nilai"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'nilai' ? '' : 'hidden'
          }`}
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm">
            {/* Header & Kontrol Admin */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white">
                  Hasil Ujian
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Tombol Aksi Admin & Guru */}
                {canManageHasilUjian && (
                  <div
                    id="admin-drive-actions"
                    className="flex flex-wrap items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDriveEditId(null);
                        setDriveModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
                    >
                      <FolderPlus className="w-4 h-4" />+ Tambah Folder Drive
                    </button>
                    {isAdminLoggedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          updateDriveData(
                            JSON.parse(JSON.stringify(defaultDriveFolders)),
                            DEFAULT_SOURCE_LABEL
                          );
                          setActiveInlineFolderId(null);
                          showToast(
                            'Daftar folder Google Drive dikembalikan ke data awal.'
                          );
                        }}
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

            {!canManageHasilUjian ? (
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
                  <button
                    type="button"
                    onClick={() => setAdminLoginModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('beranda')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Kembali ke Beranda
                  </button>
                </div>
              </div>
            ) : activeInlineFolder === null ? (
              <>
                {/* Baris Filter Pencarian & Kategori Ujian */}
                <div
                  id="drive-filter-bar"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-5"
                >
                  <div className="lg:col-span-2 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      id="filter-drive-search"
                      value={filterDriveSearch}
                      onChange={(e) => setFilterDriveSearch(e.target.value)}
                      placeholder="Cari nama ujian, nama file, atau tahun ajaran..."
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    {filterDriveSearch && (
                      <button
                        type="button"
                        onClick={() => setFilterDriveSearch('')}
                        aria-label="Hapus kata kunci pencarian"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <select
                    id="filter-drive-tahun"
                    value={filterDriveTahun}
                    onChange={(e) => setFilterDriveTahun(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    <option value="ALL">Semua Tahun Ajaran</option>
                    <option value="2026/2027">TA 2026/2027</option>
                    <option value="2025/2026">TA 2025/2026</option>
                    <option value="2024/2025">TA 2024/2025</option>
                  </select>
                  <select
                    id="filter-drive-semester"
                    value={filterDriveSemester}
                    onChange={(e) => setFilterDriveSemester(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    <option value="ALL">Semua Semester</option>
                    <option value="Ganjil">Semester Ganjil</option>
                    <option value="Genap">Semester Genap</option>
                  </select>
                  <select
                    id="filter-drive-jenis"
                    value={filterDriveJenis}
                    onChange={(e) => setFilterDriveJenis(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    <option value="ALL">Semua Jenis Ujian</option>
                    <option value="SAS">SAS (Sumatif Akhir Semester)</option>
                    <option value="STS">STS (Sumatif Tengah Semester)</option>
                    <option value="UKK">UKK (Uji Kompetensi Keahlian)</option>
                    <option value="ABM">ABM (Asesmen Bakat Minat)</option>
                    <option value="TKA">TKA (Tes Kemampuan Akademik)</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                {/* Hasil Pencarian Langsung File Hasil Ujian */}
                {driveSearchTerms.length > 0 && matchedDriveFiles.length > 0 && (
                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                        File Hasil Ujian Ditemukan ({matchedDriveFiles.length})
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
                          {matchedDriveFiles.map(({ folder, file }, idx) => {
                            const viewHref = file.webViewLink || folder.url;
                            const idMatch = viewHref.match(
                              /\/d\/([a-zA-Z0-9_-]{10,128})/
                            );
                            const resolvedFileId =
                              file.id || (idMatch ? idMatch[1] : '');
                            const downloadHref =
                              file.webContentLink ||
                              (resolvedFileId && file.type !== 'Folder'
                                ? viewHref.includes('docs.google.com/spreadsheets')
                                  ? `https://docs.google.com/spreadsheets/d/${resolvedFileId}/export?format=xlsx`
                                  : viewHref.includes('docs.google.com/document')
                                  ? `https://docs.google.com/document/d/${resolvedFileId}/export?format=pdf`
                                  : `https://drive.google.com/uc?export=download&id=${resolvedFileId}`
                                : viewHref);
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
                                    onClick={() => openInlineFolder(folder.id)}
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
                                      <ExternalLink className="w-4 h-4" />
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
                      {matchedDriveFiles.map(({ folder, file }, idx) => {
                        const viewHref = file.webViewLink || folder.url;
                        const idMatch = viewHref.match(
                          /\/d\/([a-zA-Z0-9_-]{10,128})/
                        );
                        const resolvedFileId =
                          file.id || (idMatch ? idMatch[1] : '');
                        const downloadHref =
                          file.webContentLink ||
                          (resolvedFileId && file.type !== 'Folder'
                            ? viewHref.includes('docs.google.com/spreadsheets')
                              ? `https://docs.google.com/spreadsheets/d/${resolvedFileId}/export?format=xlsx`
                              : viewHref.includes('docs.google.com/document')
                              ? `https://docs.google.com/document/d/${resolvedFileId}/export?format=pdf`
                              : `https://drive.google.com/uc?export=download&id=${resolvedFileId}`
                            : viewHref);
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
                                onClick={() => openInlineFolder(folder.id)}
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
                                <ExternalLink className="w-4 h-4" />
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
                <div id="drive-folders-grid" className="mt-6">
                  {filteredDriveFolders.length === 0 ? (
                    <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30 space-y-3">
                      <div>
                        <p className="text-sm font-bold text-navy-900 dark:text-white">
                          Folder Hasil Ujian Tidak Ditemukan
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Ubah filter tahun ajaran, semester, jenis ujian, atau
                          kata kunci pencarian.
                        </p>
                      </div>
                      {(filterDriveSearch ||
                        filterDriveTahun !== 'ALL' ||
                        filterDriveSemester !== 'ALL' ||
                        filterDriveJenis !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterDriveSearch('');
                            setFilterDriveTahun('ALL');
                            setFilterDriveSemester('ALL');
                            setFilterDriveJenis('ALL');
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
                              <th className="py-3.5 px-4">
                                Folder Hasil Ujian
                              </th>
                              <th className="py-3.5 px-3 text-center">Jenis</th>
                              <th className="py-3.5 px-3">Tahun Ajaran</th>
                              <th className="py-3.5 px-3">Semester</th>
                              <th className="py-3.5 px-3 text-center">
                                Isi File
                              </th>
                              {canManageHasilUjian && (
                                <th className="py-3.5 px-4 text-right">Aksi</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/70 dark:bg-slate-900/50">
                            {filteredDriveFolders.map((folder) => {
                              const fileCount = (
                                liveDriveFilesMap[folder.id] ??
                                folder.files ??
                                []
                              ).length;
                              return (
                                <tr
                                  key={folder.id}
                                  onClick={() => openInlineFolder(folder.id)}
                                  className="cursor-pointer hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition-colors"
                                >
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-start gap-3">
                                      <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 mt-0.5">
                                        <Folder className="w-5 h-5" />
                                      </div>
                                      <div>
                                        <p className="font-bold text-navy-900 dark:text-white leading-snug">
                                          {folder.judul}
                                        </p>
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
                                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                      {fileCount} File
                                    </span>
                                  </td>
                                  {canManageHasilUjian && (
                                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setDriveEditId(folder.id);
                                            setDriveModalOpen(true);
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
                                            setPendingDeleteId(folder.id);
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
                        {filteredDriveFolders.map((folder) => {
                          const fileCount = (
                            liveDriveFilesMap[folder.id] ??
                            folder.files ??
                            []
                          ).length;
                          return (
                            <div
                              key={folder.id}
                              onClick={() => openInlineFolder(folder.id)}
                              className="cursor-pointer glass-subcard p-4 rounded-2xl space-y-3"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                                    <Folder className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300">
                                        {folder.jenis}
                                      </span>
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
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  {fileCount} File Tersedia
                                </span>
                                {canManageHasilUjian && (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriveEditId(folder.id);
                                        setDriveModalOpen(true);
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
                                        setPendingDeleteId(folder.id);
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
              <div id="drive-inline-view" className="mt-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-sky-50/80 dark:bg-slate-900/80 border border-sky-200 dark:border-slate-700">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openInlineFolder(null)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-navy-900 dark:text-white border border-slate-300 dark:border-slate-600 text-xs font-bold shadow-sm transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Daftar Folder
                    </button>
                    <div className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                      Hasil Ujian <span className="mx-1 text-slate-400">/</span>{' '}
                      <span className="text-sky-700 dark:text-sky-400">
                        {activeInlineFolder.judul}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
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
                </div>

                {driveFetchError && canManageHasilUjian && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <div>
                        <p className="font-bold">
                          Tidak dapat memuat daftar file langsung dari Google
                          Drive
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
                    <div className="relative max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        id="inline-drive-search"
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

                    {filteredInlineFolderFiles.length === 0 ? (
                      <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30 space-y-2.5">
                        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                          File dengan kata kunci &quot;{inlineFileSearch}&quot; tidak ditemukan di folder ini.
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
                          {filteredInlineFolderFiles.map((file, idx) => {
                            const viewHref =
                              file.webViewLink || activeInlineFolder.url;
                            const idMatch = viewHref.match(
                              /\/d\/([a-zA-Z0-9_-]{10,128})/
                            );
                            const resolvedFileId =
                              file.id || (idMatch ? idMatch[1] : '');
                            const downloadHref =
                              file.webContentLink ||
                              (resolvedFileId && file.type !== 'Folder'
                                ? viewHref.includes('docs.google.com/spreadsheets')
                                  ? `https://docs.google.com/spreadsheets/d/${resolvedFileId}/export?format=xlsx`
                                  : viewHref.includes('docs.google.com/document')
                                  ? `https://docs.google.com/document/d/${resolvedFileId}/export?format=pdf`
                                  : `https://drive.google.com/uc?export=download&id=${resolvedFileId}`
                                : viewHref);
                            return (
                              <tr
                                key={file.id || idx}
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
                                      <ExternalLink className="w-4 h-4" />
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

                    <div className="md:hidden space-y-2.5">
                      {filteredInlineFolderFiles.map((file, idx) => {
                        const viewHref =
                          file.webViewLink || activeInlineFolder.url;
                        const idMatch = viewHref.match(
                          /\/d\/([a-zA-Z0-9_-]{10,128})/
                        );
                        const resolvedFileId =
                          file.id || (idMatch ? idMatch[1] : '');
                        const downloadHref =
                          file.webContentLink ||
                          (resolvedFileId && file.type !== 'Folder'
                            ? viewHref.includes('docs.google.com/spreadsheets')
                              ? `https://docs.google.com/spreadsheets/d/${resolvedFileId}/export?format=xlsx`
                              : viewHref.includes('docs.google.com/document')
                              ? `https://docs.google.com/document/d/${resolvedFileId}/export?format=pdf`
                              : `https://drive.google.com/uc?export=download&id=${resolvedFileId}`
                            : viewHref);
                        return (
                          <div
                            key={file.id || idx}
                            className="p-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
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
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {file.type || 'Dokumen'} • {file.size || '-'} •{' '}
                                {file.updated || '-'}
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
                                <ExternalLink className="w-4 h-4" />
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
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* TAB 8: BERITA & PENGUMUMAN KURIKULUM                      */}
        {/* ========================================================= */}
        <section
          id="tab-berita"
          className={`tab-content space-y-6 ${
            currentActiveTab === 'berita' ? '' : 'hidden'
          }`}
        >
          {isEditingBerita && canManageBerita ? (
            <BeritaEditorPage
              initialData={
                beritaEditId !== null
                  ? beritaData.find((b) => b.id === beritaEditId) || null
                  : null
              }
              onCancel={() => {
                setIsEditingBerita(false);
                if (activeBeritaId !== null) {
                  openBeritaArticle(activeBeritaId);
                } else {
                  openBeritaArticle(null);
                }
              }}
              onSave={(savedItem) => {
                const next =
                  beritaEditId !== null
                    ? beritaData.map((b) =>
                        b.id === beritaEditId ? savedItem : b
                      )
                    : [savedItem, ...beritaData];
                updateBeritaData(next, editSourceLabel);
                setIsEditingBerita(false);
                openBeritaArticle(savedItem.id);
                showToast(
                  beritaEditId !== null
                    ? 'Artikel / berita berhasil diperbarui.'
                    : 'Artikel / berita baru berhasil diterbitkan.'
                );
              }}
              onDelete={
                beritaEditId !== null
                  ? (id) => {
                      const next = beritaData.filter((b) => b.id !== id);
                      updateBeritaData(next, editSourceLabel);
                      setIsEditingBerita(false);
                      openBeritaArticle(null);
                      showToast('Artikel / berita berhasil dihapus.');
                    }
                  : undefined
              }
            />
          ) : activeBeritaArticle ? (
            <div id="berita-fullpage-view" className="space-y-6">
              {/* Bar Navigasi Halaman Artikel Penuh */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openBeritaArticle(null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs sm:text-sm font-bold text-navy-900 dark:text-white shadow-sm transition-all"
                  >
                    <ArrowLeft className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Kembali ke Daftar Berita
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('beranda')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    Beranda
                  </button>
                </div>

                {canManageBerita && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openBeritaEditor(activeBeritaArticle.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Artikel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = beritaData.filter(
                          (b) => b.id !== activeBeritaArticle.id
                        );
                        updateBeritaData(next, editSourceLabel);
                        openBeritaArticle(null);
                        showToast('Artikel / berita berhasil dihapus.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                )}
              </div>

              {/* Konten Artikel 1 Halaman Penuh */}
              <article className="glass-card rounded-2xl overflow-hidden shadow-sm">
                {activeBeritaArticle.gambar && (
                  <div className="w-full max-h-[460px] bg-slate-100 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-700/80 overflow-hidden">
                    <img
                      src={activeBeritaArticle.gambar}
                      alt={activeBeritaArticle.judul}
                      className="w-full max-h-[460px] object-cover"
                    />
                  </div>
                )}

                <div className="p-6 sm:p-8 lg:p-10 max-w-4xl mx-auto space-y-6">
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${beritaKatColors[activeBeritaArticle.kategori]}`}
                    >
                      {activeBeritaArticle.kategori}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                      <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      {activeBeritaArticle.tanggal}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
                      <User className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      {activeBeritaArticle.penulis}
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy-900 dark:text-white leading-tight">
                    {activeBeritaArticle.judul}
                  </h1>

                  <div className="p-4 sm:p-5 rounded-r-2xl border-l-4 border-sky-600 bg-sky-50/80 dark:bg-slate-800/70">
                    <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                      {activeBeritaArticle.ringkasan}
                    </p>
                  </div>

                  <div className="pt-2 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                    {renderArticleBody(activeBeritaArticle)}
                  </div>

                  <div className="pt-6 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openBeritaArticle(null)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Lihat Semua Artikel &amp; Berita
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Portal Akademik &amp; Kurikulum SMKN 6 Garut
                    </span>
                  </div>
                </div>
              </article>

              {/* Artikel & Berita Lainnya */}
              {beritaData.filter((b) => b.id !== activeBeritaArticle.id)
                .length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white">
                    Artikel &amp; Berita Lainnya
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {beritaData
                      .filter((b) => b.id !== activeBeritaArticle.id)
                      .slice(0, 3)
                      .map((other) => (
                        <article
                          key={other.id}
                          onClick={() => openBeritaArticle(other.id)}
                          className="cursor-pointer glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
                        >
                          <div>
                            {other.gambar && (
                              <div className="h-36 w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-200/70 dark:border-slate-700/70">
                                <img
                                  src={other.gambar}
                                  alt={other.judul}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <div className="p-4 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${beritaKatColors[other.kategori]}`}
                                >
                                  {other.kategori}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {other.tanggal}
                                </span>
                              </div>
                              <h4 className="text-sm font-extrabold text-navy-900 dark:text-white line-clamp-2">
                                {other.judul}
                              </h4>
                            </div>
                          </div>
                          <div className="px-4 pb-3.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-xs font-bold text-sky-600 dark:text-sky-400">
                            <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {other.penulis}
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              Baca <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </article>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-card rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-sky-600 text-white">
                    BERITA &amp; PENGUMUMAN
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white mt-1.5">
                    Berita Akademik &amp; Informasi Kurikulum
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Kabar terbaru seputar kegiatan KBM, asesmen, prestasi siswa,
                    dan pengumuman resmi SMKN 6 Garut.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      id="search-berita"
                      value={searchBerita}
                      onChange={(e) => setSearchBerita(e.target.value)}
                      placeholder="Cari berita atau penulis..."
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    {searchBerita && (
                      <button
                        type="button"
                        onClick={() => setSearchBerita('')}
                        aria-label="Hapus pencarian berita"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <select
                    id="filter-berita-kategori"
                    value={filterBeritaKategori}
                    onChange={(e) => setFilterBeritaKategori(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    <option value="ALL">Semua Kategori</option>
                    <option value="Pengumuman">Pengumuman</option>
                    <option value="Akademik">Akademik</option>
                    <option value="Kegiatan">Kegiatan</option>
                    <option value="Prestasi">Prestasi</option>
                  </select>
                </div>
              </div>

              {canManageBerita && (
                <div
                  id="admin-berita-controls"
                  className="flex p-4 rounded-2xl bg-sky-50/90 dark:bg-slate-900/80 border border-sky-200 dark:border-sky-800/60 flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                      <Newspaper className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white">
                        Manajemen Artikel &amp; Berita (
                        {isGuruLoggedIn ? 'Mode Guru' : 'Mode Admin'})
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Kelola artikel, unggah gambar kegiatan dari perangkat
                        atau URL, dan publikasikan di Beranda maupun halaman
                        Berita ({beritaData.length} artikel).
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl bg-white dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setAdminBeritaViewMode('table')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          adminBeritaViewMode === 'table'
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <Table className="w-3.5 h-3.5" />
                        Tabel Manajemen
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdminBeritaViewMode('cards')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          adminBeritaViewMode === 'cards'
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        Tampilan Kartu
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => openBeritaEditor(null)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Artikel
                    </button>
                    {isAdminLoggedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          updateBeritaData(
                            JSON.parse(JSON.stringify(defaultBeritaData)),
                            DEFAULT_SOURCE_LABEL
                          );
                          setActiveBeritaId(null);
                          showToast('Daftar berita dikembalikan ke data awal.');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              )}

              {filteredBerita.length === 0 ? (
                <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/30 space-y-3">
                  <p className="text-sm font-bold text-navy-900 dark:text-white">
                    Berita Tidak Ditemukan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ubah kata kunci pencarian atau pilih kategori berita lain.
                  </p>
                  {(searchBerita || filterBeritaKategori !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchBerita('');
                        setFilterBeritaKategori('ALL');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Filter Berita
                    </button>
                  )}
                </div>
              ) : canManageBerita && adminBeritaViewMode === 'table' ? (
                <>
                  {/* Tabel Manajemen Artikel Desktop */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white text-xs uppercase tracking-wider">
                          <th className="py-3.5 px-4">Artikel &amp; Gambar</th>
                          <th className="py-3.5 px-3">Kategori</th>
                          <th className="py-3.5 px-3">Tanggal</th>
                          <th className="py-3.5 px-3">Penulis</th>
                          <th className="py-3.5 px-4 text-right">
                            Manajemen
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-sm bg-white/75 dark:bg-slate-900/60">
                        {filteredBerita.map((item) => (
                          <tr
                            key={item.id}
                            className="hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition-colors"
                          >
                            <td className="py-3 px-4 max-w-md">
                              <div className="flex items-center gap-3">
                                {item.gambar ? (
                                  <img
                                    src={item.gambar}
                                    alt={item.judul}
                                    className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                  />
                                ) : (
                                  <div className="w-16 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                                    <ImageIcon className="w-5 h-5" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => openBeritaArticle(item.id)}
                                    className="text-left font-bold text-navy-900 dark:text-white hover:text-sky-600 dark:hover:text-sky-400 line-clamp-1 transition-colors"
                                  >
                                    {item.judul}
                                  </button>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                    {item.ringkasan}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${beritaKatColors[item.kategori]}`}
                              >
                                {item.kategori}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {item.tanggal}
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                              {item.penulis}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openBeritaArticle(item.id)}
                                  title="Baca Halaman Penuh"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 text-xs font-semibold transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Baca
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openBeritaEditor(item.id)}
                                  title="Edit Artikel"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 text-xs font-semibold transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = beritaData.filter(
                                      (b) => b.id !== item.id
                                    );
                                    updateBeritaData(
                                      next,
                                      editSourceLabel
                                    );
                                    if (activeBeritaId === item.id) {
                                      openBeritaArticle(null);
                                    }
                                    showToast('Berita berhasil dihapus.');
                                  }}
                                  title="Hapus Artikel"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 text-xs font-semibold transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Manajemen Artikel Mobile */}
                  <div className="md:hidden space-y-3">
                    {filteredBerita.map((item) => (
                      <div
                        key={item.id}
                        className="glass-subcard p-4 rounded-2xl space-y-3"
                      >
                        <div className="flex items-start gap-3">
                          {item.gambar ? (
                            <img
                              src={item.gambar}
                              alt={item.judul}
                              className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${beritaKatColors[item.kategori]}`}
                              >
                                {item.kategori}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {item.tanggal}
                              </span>
                            </div>
                            <h4 className="text-sm font-extrabold text-navy-900 dark:text-white line-clamp-2">
                              {item.judul}
                            </h4>
                            <p className="text-[11px] text-slate-500 truncate">
                              {item.penulis}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                          <button
                            type="button"
                            onClick={() => openBeritaArticle(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Baca
                          </button>
                          <button
                            type="button"
                            onClick={() => openBeritaEditor(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 text-xs font-semibold"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = beritaData.filter(
                                (b) => b.id !== item.id
                              );
                              updateBeritaData(
                                next,
                                editSourceLabel
                              );
                              showToast('Berita berhasil dihapus.');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 text-xs font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredBerita.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => openBeritaArticle(item.id)}
                      className="cursor-pointer glass-subcard rounded-2xl hover:shadow-md hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {item.gambar && (
                          <div className="h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-200/70 dark:border-slate-700/70">
                            <img
                              src={item.gambar}
                              alt={item.judul}
                              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="p-5 pb-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${beritaKatColors[item.kategori]}`}
                            >
                              {item.kategori}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {item.tanggal}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-navy-900 dark:text-white leading-snug">
                            {item.judul}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                            {item.ringkasan}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 pb-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          <User className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                          <span className="truncate">{item.penulis}</span>
                        </span>

                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400">
                            Baca <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                          {canManageBerita && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openBeritaEditor(item.id);
                                }}
                                title="Edit Berita"
                                className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const next = beritaData.filter(
                                    (b) => b.id !== item.id
                                  );
                                  updateBeritaData(
                                    next,
                                    editSourceLabel
                                  );
                                  showToast('Berita berhasil dihapus.');
                                }}
                                title="Hapus Berita"
                                className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 bg-white/55 dark:bg-navy-900/50 backdrop-blur-xl border-t border-white/70 dark:border-white/10 py-5 mt-8 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Kurikulum SMKN 6 Garut
          </p>
          <p>Tahun Ajaran 2026/2027 • Informasi dan Dokumentasi Akademik</p>
        </div>
      </footer>

      {/* Modals */}
      <AdminLoginModal
        isOpen={adminLoginModalOpen}
        onClose={() => setAdminLoginModalOpen(false)}
        onSuccess={(user) => {
          setAuthUser(user);
          setAdminLoginModalOpen(false);
          showToast(
            user.role === 'guru'
              ? `Berhasil masuk sebagai Guru (${user.username}).`
              : 'Berhasil masuk sebagai Admin Kurikulum.'
          );
        }}
        onGoogleLogin={async () => {
          const { user, accessToken } = await signInWithGoogleAndGetToken();
          setDriveAccessToken(accessToken);
          setAuthUser({
            username: user.email || 'admin',
            role: 'admin',
            displayName: 'Admin Kurikulum',
          });
          setAdminLoginModalOpen(false);
          showToast(
            'Berhasil masuk dengan Google (Firestore & Google Drive Aktif).'
          );
          // Sync any Google Drive folders whose file list is empty from Google Drive
          const syncedFolders = await Promise.all(
            driveFolders.map(async (folder) => {
              try {
                const folderId = extractDriveFolderId(folder.url);
                if (folderId && !folderId.startsWith('1SMKN6Garut_')) {
                  const files = await fetchDriveFolderFiles(
                    folder.url,
                    accessToken
                  );
                  return { ...folder, files };
                }
              } catch {
                // Keep existing folder files if fetch fails
              }
              return folder;
            })
          );
          setDriveFolders(syncedFolders);
          // Seed or sync current datasets to Firestore
          await Promise.all([
            saveCurriculumModule(
              'kalender',
              kalenderAkademikData,
              kalenderSourceLabel
            ),
            saveCurriculumModule(
              'jadwal',
              jadwalPelajaranData,
              jadwalSourceLabel
            ),
            saveCurriculumModule('staff', staffPengajarData, staffSourceLabel),
            saveCurriculumModule(
              'dokumen',
              dokumenKurikulumData,
              'Database Firestore Kurikulum'
            ),
            saveCurriculumModule(
              'walikelas',
              waliKelasData,
              waliKelasSourceLabel
            ),
            saveCurriculumModule(
              'drive',
              syncedFolders,
              'Database Firestore Kurikulum'
            ),
            saveCurriculumModule(
              'berita',
              beritaData,
              'Database Firestore Kurikulum'
            ),
            saveCurriculumModule(
              'links',
              linkTerkaitData,
              'Database Firestore Kurikulum'
            ),
          ]);
        }}
      />

      <DeleteConfirmModal
        isOpen={pendingDeleteId !== null}
        description={
          pendingDeleteFolder
            ? `Tautan folder "${pendingDeleteFolder.judul}" akan dihapus dari daftar Hasil Ujian.`
            : 'Tautan folder Google Drive ini akan dihapus dari daftar Hasil Ujian.'
        }
        onClose={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) {
            const next = driveFolders.filter((f) => f.id !== pendingDeleteId);
            updateDriveData(next, editSourceLabel);
            showToast('Folder Google Drive berhasil dihapus.');
          }
          setPendingDeleteId(null);
        }}
      />

      <DeleteConfirmModal
        isOpen={pendingDeleteLinkId !== null}
        description={
          pendingDeleteLink
            ? `Tautan "${pendingDeleteLink.judul}" akan dihapus dari daftar Link Terkait.`
            : 'Tautan ini akan dihapus dari daftar Link Terkait.'
        }
        onClose={() => setPendingDeleteLinkId(null)}
        onConfirm={() => {
          if (pendingDeleteLinkId !== null) {
            const next = linkTerkaitData.filter(
              (l) => l.id !== pendingDeleteLinkId
            );
            updateLinkTerkaitData(next, 'Edit Manual Admin Kurikulum');
            showToast('Link terkait berhasil dihapus.');
          }
          setPendingDeleteLinkId(null);
        }}
      />

      <KalenderModal
        isOpen={kalenderModalOpen}
        initialData={
          kalenderEditIndex !== null
            ? kalenderAkademikData[kalenderEditIndex] || null
            : null
        }
        onClose={() => setKalenderModalOpen(false)}
        onSave={(newItem) => {
          const next =
            kalenderEditIndex !== null
              ? kalenderAkademikData.map((item, idx) =>
                  idx === kalenderEditIndex ? newItem : item
                )
              : [...kalenderAkademikData, newItem];
          updateKalenderData(next, 'Edit Manual Admin Kurikulum');
          showToast(
            kalenderEditIndex !== null
              ? 'Agenda kalender akademik berhasil diperbarui.'
              : 'Agenda kalender akademik baru berhasil ditambahkan.'
          );
          setKalenderModalOpen(false);
        }}
      />

      <JadwalModal
        isOpen={jadwalModalOpen}
        initialData={
          jadwalEditIndex !== null
            ? jadwalPelajaranData[jadwalEditIndex] || null
            : null
        }
        onClose={() => setJadwalModalOpen(false)}
        onSave={(newItem) => {
          const next =
            jadwalEditIndex !== null
              ? jadwalPelajaranData.map((item, idx) =>
                  idx === jadwalEditIndex ? newItem : item
                )
              : [...jadwalPelajaranData, newItem];
          updateJadwalData(next, 'Edit Manual Admin Kurikulum');
          showToast(
            jadwalEditIndex !== null
              ? 'Jadwal pelajaran berhasil diperbarui.'
              : 'Jadwal pelajaran baru berhasil ditambahkan.'
          );
          setJadwalModalOpen(false);
        }}
      />

      <StaffModal
        isOpen={staffModalOpen}
        initialData={
          staffEditIndex !== null
            ? staffPengajarData[staffEditIndex] || null
            : null
        }
        nextCode={`GR-${String(staffPengajarData.length + 1).padStart(2, '0')}`}
        onClose={() => setStaffModalOpen(false)}
        onSave={(newItem) => {
          const next =
            staffEditIndex !== null
              ? staffPengajarData.map((item, idx) =>
                  idx === staffEditIndex ? newItem : item
                )
              : [...staffPengajarData, newItem];
          updateStaffData(next, 'Edit Manual Admin Kurikulum');
          showToast(
            staffEditIndex !== null
              ? 'Data staff pengajar berhasil diperbarui.'
              : 'Data staff pengajar baru berhasil ditambahkan.'
          );
          setStaffModalOpen(false);
        }}
      />

      <DokumenModal
        isOpen={dokumenModalOpen}
        initialData={
          dokumenEditIndex !== null
            ? dokumenKurikulumData[dokumenEditIndex] || null
            : null
        }
        nextCode={(() => {
          const existingCodes = new Set(
            dokumenKurikulumData.map((d) => d.kode.trim().toUpperCase())
          );
          let maxNum = dokumenKurikulumData.length;
          dokumenKurikulumData.forEach((d) => {
            const match = d.kode.trim().toUpperCase().match(/^DOK-(\d+)$/);
            if (match) {
              maxNum = Math.max(maxNum, Number(match[1]));
            }
          });
          let seq = maxNum + 1;
          let candidate = `DOK-${String(seq).padStart(2, '0')}`;
          while (existingCodes.has(candidate)) {
            seq += 1;
            candidate = `DOK-${String(seq).padStart(2, '0')}`;
          }
          return candidate;
        })()}
        onClose={() => setDokumenModalOpen(false)}
        onSave={(newItem) => {
          const next =
            dokumenEditIndex !== null
              ? dokumenKurikulumData.map((item, idx) =>
                  idx === dokumenEditIndex ? newItem : item
                )
              : [newItem, ...dokumenKurikulumData];
          updateDokumenData(next, editSourceLabel);
          showToast(
            dokumenEditIndex !== null
              ? 'Dokumen kurikulum berhasil diperbarui.'
              : 'Dokumen kurikulum baru berhasil ditambahkan.'
          );
          setDokumenModalOpen(false);
        }}
      />

      <WaliKelasModal
        isOpen={waliKelasModalOpen}
        initialData={
          waliKelasEditIndex !== null
            ? waliKelasData[waliKelasEditIndex] || null
            : null
        }
        onClose={() => setWaliKelasModalOpen(false)}
        onSave={(newItem) => {
          const next =
            waliKelasEditIndex !== null
              ? waliKelasData.map((item, idx) =>
                  idx === waliKelasEditIndex ? newItem : item
                )
              : [...waliKelasData, newItem];
          updateWaliKelasData(next, 'Edit Manual Admin Kurikulum');
          showToast(
            waliKelasEditIndex !== null
              ? 'Data wali kelas berhasil diperbarui.'
              : 'Data wali kelas baru berhasil ditambahkan.'
          );
          setWaliKelasModalOpen(false);
        }}
      />

      <DriveFolderModal
        isOpen={driveModalOpen}
        initialData={
          driveEditId !== null
            ? driveFolders.find((f) => f.id === driveEditId) || null
            : null
        }
        onClose={() => setDriveModalOpen(false)}
        onSave={(payload) => {
          const next =
            driveEditId !== null
              ? driveFolders.map((f) => (f.id === driveEditId ? payload : f))
              : [payload, ...driveFolders];
          updateDriveData(next, editSourceLabel);
          showToast(
            driveEditId !== null
              ? 'Folder Google Drive berhasil diperbarui.'
              : 'Folder Google Drive baru berhasil ditambahkan.'
          );
          setDriveModalOpen(false);
        }}
      />

      <LogoSettingsModal
        isOpen={logoModalOpen}
        currentLogoUrl={logoUrl}
        defaultLogoUrl={DEFAULT_LOGO_URL}
        currentGradient={headerGradient}
        defaultGradient={DEFAULT_HEADER_GRADIENT}
        currentHeroBgUrl={heroBgUrl}
        defaultHeroBgUrl={DEFAULT_HERO_BG_URL}
        currentHeroGradient={heroGradient}
        defaultHeroGradient={DEFAULT_HERO_GRADIENT}
        currentFontSettings={siteFontSettings}
        defaultFontSettings={DEFAULT_FONT_SETTINGS}
        onClose={() => setLogoModalOpen(false)}
        onSave={(
          newLogoUrl,
          newGradient,
          newHeroBg,
          newHeroGrad,
          newFontSettings
        ) => {
          updateAppearanceSettings(
            newLogoUrl,
            newGradient,
            newHeroBg,
            newHeroGrad,
            newFontSettings
          );
          setLogoModalOpen(false);
          showToast(
            'Tampilan logo, gradien, hero, dan font berhasil diperbarui.'
          );
        }}
      />

      <FontSettingsModal
        isOpen={fontModalOpen}
        currentSettings={effectiveFontSettings}
        siteDefaultSettings={siteFontSettings}
        hasLocalOverride={userFontOverride !== null}
        isAdminLoggedIn={isAdminLoggedIn}
        onClose={() => setFontModalOpen(false)}
        onApplyLocal={(nextSettings) => {
          setUserFontOverride(normalizeFontSettings(nextSettings));
          setFontModalOpen(false);
          showToast('Pengaturan font diterapkan pada perangkat ini.');
        }}
        onSaveSiteDefault={(nextSettings) => {
          updateSiteFontDefault(nextSettings);
          setFontModalOpen(false);
          showToast('Pengaturan font default situs berhasil disimpan.');
        }}
        onResetToSiteDefault={() => {
          setUserFontOverride(null);
          showToast('Pengaturan font dikembalikan ke standar situs.');
        }}
      />

      <LinkTerkaitModal
        isOpen={linkModalOpen}
        initialData={
          linkEditId !== null
            ? linkTerkaitData.find((l) => l.id === linkEditId) || null
            : null
        }
        onClose={() => setLinkModalOpen(false)}
        onSave={(savedItem) => {
          const next =
            linkEditId !== null
              ? linkTerkaitData.map((item) =>
                  item.id === linkEditId ? savedItem : item
                )
              : [savedItem, ...linkTerkaitData];
          updateLinkTerkaitData(next, 'Edit Manual Admin Kurikulum');
          showToast(
            linkEditId !== null
              ? 'Link terkait berhasil diperbarui.'
              : 'Link terkait baru berhasil ditambahkan.'
          );
          setLinkModalOpen(false);
        }}
      />



      {/* Toast Notification */}
      <div
        id="toast-box"
        className={`fixed bottom-5 right-5 z-50 transform transition-all duration-300 pointer-events-none no-print ${
          toastVisible ? '' : 'translate-y-20 opacity-0'
        }`}
      >
        <div className="px-4 py-3 rounded-xl bg-navy-900 dark:bg-sky-600 text-white text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-white" />
          <span id="toast-text">{toastText}</span>
        </div>
      </div>
    </div>
  );
}

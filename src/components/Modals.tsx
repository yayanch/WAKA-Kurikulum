import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  X,
  Trash2,
  RefreshCw,
  Upload,
  RotateCcw,
  Image as ImageIcon,
  Palette,
  Newspaper,
  CalendarDays,
  User,
  Link2,
  Globe,
  Building2,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  FileText,
  Users,
  Share2,
  MessageCircle,
  Award,
  LayoutGrid,
  Type,
  Check,
  Minus,
  Plus,
  FilePlus2,
  Eye,
  Download,
  ExternalLink,
  Loader2,
  AlertCircle,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  FONT_PAIR_PRESETS,
  FONT_SCALE_OPTIONS,
  FontId,
  PortalFontSettings,
  getFontOption,
  loadAllPreviewGoogleFonts,
} from '../utils/fontSettings';
import {
  KalenderItem,
  JadwalItem,
  StaffItem,
  DokumenItem,
  WaliKelasItem,
  DriveFolderItem,
  DriveFileItem,
  BeritaItem,
  LinkTerkaitItem,
  LinkTerkaitKategori,
  LinkTerkaitIkon,
} from '../data/defaultData';
import {
  AuthSessionUser,
  getAuthSessionToken,
  getDriveAccessToken,
  loginWithCredentials,
  signInWithGoogleAndGetToken,
} from '../firebase';
import {
  fetchDriveFolderFiles,
  fetchPublicDriveFolderFiles,
} from '../utils/googleDrive';
import {
  HeroTextColorMode,
  hexToRgba,
  isHeroBackgroundLight,
  measureImageColor,
  normalizeHexColor,
  RgbColor,
} from '../utils/colorContrast';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: AuthSessionUser) => void;
  onGoogleLogin?: () => Promise<void>;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [hasError, setHasError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState(
    'Username atau password tidak sesuai. Silakan periksa kembali.'
  );

  useEffect(() => {
    if (isOpen) {
      setUsername('');
      setPassword('');
      setHasError(false);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setHasError(false);
    setIsSubmitting(true);
    try {
      const { user } = await loginWithCredentials(username.trim(), password);
      onSuccess(user);
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Username atau password tidak sesuai. Silakan periksa kembali.'
      );
      setHasError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="admin-login-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-100" />
            <h3 className="text-base font-bold">Login</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {hasError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorText}
            </div>
          )}
          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
            >
              Username
            </label>
            <input
              type="text"
              id="admin-username"
              required
              autoComplete="username"
              maxLength={64}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
            >
              Password
            </label>
            <input
              type="password"
              id="admin-password"
              required
              autoComplete="current-password"
              maxLength={64}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              {isSubmitting ? 'Memeriksa...' : 'Masuk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DeleteConfirmModalProps {
  isOpen: boolean;
  description: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  description,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      id="delete-confirm-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden">
        <div className="p-5 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            Hapus Tautan Folder Drive?
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {description}
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              Ya, Hapus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface KalenderModalProps {
  isOpen: boolean;
  initialData: KalenderItem | null;
  onClose: () => void;
  onSave: (item: KalenderItem) => void;
}

export const KalenderModal: React.FC<KalenderModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
}) => {
  const [tanggal, setTanggal] = useState('');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [agenda, setAgenda] = useState('');
  const [kategori, setKategori] = useState<
    'KBM' | 'Penilaian' | 'Rapor' | 'Libur'
  >('KBM');
  const [keterangan, setKeterangan] = useState('');

  useEffect(() => {
    if (initialData) {
      setTanggal(initialData.tanggal);
      setSemester(initialData.semester);
      setAgenda(initialData.agenda);
      setKategori(initialData.kategori);
      setKeterangan(initialData.keterangan);
    } else {
      setTanggal('');
      setSemester('Ganjil');
      setAgenda('');
      setKategori('KBM');
      setKeterangan('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      tanggal: tanggal.trim().slice(0, 120),
      semester,
      agenda: agenda.trim().slice(0, 256),
      kategori,
      keterangan: keterangan.trim().slice(0, 300),
    });
  };

  return (
    <div
      id="kalender-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">
            {initialData
              ? 'Edit Agenda Kalender Akademik'
              : 'Tambah Agenda Kalender Akademik'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal / Rentang Waktu
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                placeholder="Contoh: 21 - 26 Sept 2026"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) =>
                  setSemester(e.target.value as 'Ganjil' | 'Genap')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Agenda Kegiatan Akademik
            </label>
            <input
              type="text"
              required
              maxLength={256}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Contoh: Sumatif Tengah Semester (STS) Ganjil"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Kategori
            </label>
            <select
              value={kategori}
              onChange={(e) =>
                setKategori(
                  e.target.value as 'KBM' | 'Penilaian' | 'Rapor' | 'Libur'
                )
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            >
              <option value="KBM">KBM (Hari Efektif & KBM)</option>
              <option value="Penilaian">Penilaian (Asesmen / Ujian)</option>
              <option value="Rapor">Rapor (Pengolahan & Rapor)</option>
              <option value="Libur">Libur (Libur Akademik)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Keterangan / Sasaran
            </label>
            <textarea
              rows={2}
              required
              maxLength={300}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Keterangan kegiatan atau kelas sasaran..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm"
            >
              Simpan Agenda
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface JadwalModalProps {
  isOpen: boolean;
  initialData: JadwalItem | null;
  onClose: () => void;
  onSave: (item: JadwalItem) => void;
}

export const JadwalModal: React.FC<JadwalModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
}) => {
  const [hari, setHari] = useState<JadwalItem['hari']>('Senin');
  const [jam, setJam] = useState('');
  const [kelas, setKelas] = useState('');
  const [ruang, setRuang] = useState('');
  const [mapel, setMapel] = useState('');
  const [guru, setGuru] = useState('');

  useEffect(() => {
    if (initialData) {
      setHari(initialData.hari);
      setJam(initialData.jam);
      setKelas(initialData.kelas);
      setRuang(initialData.ruang);
      setMapel(initialData.mapel);
      setGuru(initialData.guru);
    } else {
      setHari('Senin');
      setJam('');
      setKelas('');
      setRuang('');
      setMapel('');
      setGuru('');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      hari,
      jam: jam.trim().slice(0, 80),
      kelas: kelas.trim().slice(0, 64),
      ruang: ruang.trim().slice(0, 80),
      mapel: mapel.trim().slice(0, 128),
      guru: guru.trim().slice(0, 128),
    });
  };

  return (
    <div
      id="jadwal-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">
            {initialData ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Hari
              </label>
              <select
                value={hari}
                onChange={(e) => setHari(e.target.value as JadwalItem['hari'])}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="Senin">Senin</option>
                <option value="Selasa">Selasa</option>
                <option value="Rabu">Rabu</option>
                <option value="Kamis">Kamis</option>
                <option value="Jumat">Jumat</option>
                <option value="Sabtu">Sabtu</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Jam Ke- / Waktu
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={jam}
                onChange={(e) => setJam(e.target.value)}
                placeholder="Contoh: 1 - 3 (07.15 - 09.30)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kelas / Rombel
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                placeholder="Contoh: XI TKJ 1"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Ruang / Laboratorium
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={ruang}
                onChange={(e) => setRuang(e.target.value)}
                placeholder="Contoh: Lab. Jaringan 1"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Mata Pelajaran
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={mapel}
              onChange={(e) => setMapel(e.target.value)}
              placeholder="Contoh: Administrasi Sistem Jaringan"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Guru Pengampu
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={guru}
              onChange={(e) => setGuru(e.target.value)}
              placeholder="Contoh: Budi Santoso, S.Kom."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              Simpan Jadwal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface StaffModalProps {
  isOpen: boolean;
  initialData: StaffItem | null;
  nextCode: string;
  onClose: () => void;
  onSave: (item: StaffItem) => void;
}

export const StaffModal: React.FC<StaffModalProps> = ({
  isOpen,
  initialData,
  nextCode,
  onClose,
  onSave,
}) => {
  const [kode, setKode] = useState('');
  const [nip, setNip] = useState('');
  const [nama, setNama] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [mapel, setMapel] = useState('');
  const [rombel, setRombel] = useState('');

  useEffect(() => {
    if (initialData) {
      setKode(initialData.kode);
      setNip(initialData.nip);
      setNama(initialData.nama);
      setJabatan(initialData.jabatan);
      setMapel(initialData.mapel);
      setRombel(initialData.rombel);
    } else {
      setKode(nextCode);
      setNip('');
      setNama('');
      setJabatan('');
      setMapel('');
      setRombel('');
    }
  }, [initialData, nextCode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      kode: kode.trim().slice(0, 32),
      nip: nip.trim().slice(0, 64),
      nama: nama.trim().slice(0, 128),
      jabatan: jabatan.trim().slice(0, 128),
      mapel: mapel.trim().slice(0, 128),
      rombel: rombel.trim().slice(0, 128),
    });
  };

  return (
    <div
      id="staff-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">
            {initialData
              ? 'Edit Data Staff Pengajar'
              : 'Tambah Data Staff Pengajar'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kode Guru
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                placeholder="Contoh: GR-09"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                NIP / NUPTK
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Contoh: 19890101 201903 1 004"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-mono focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nama Lengkap & Gelar
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Rina Marlina, S.Pd., M.Pd."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Jabatan / Tugas Tambahan
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
              placeholder="Contoh: Wali Kelas X RPL 1 / Guru Mapel"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Mata Pelajaran Diampu
              </label>
              <input
                type="text"
                required
                maxLength={128}
                value={mapel}
                onChange={(e) => setMapel(e.target.value)}
                placeholder="Contoh: Dasar Pemrograman"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Rombel / Kelas Ajar
              </label>
              <input
                type="text"
                required
                maxLength={128}
                value={rombel}
                onChange={(e) => setRombel(e.target.value)}
                placeholder="Contoh: X & XI RPL"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-navy-950 text-xs font-bold shadow-sm"
            >
              Simpan Data Guru
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function formatDokumenBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(mb >= 10 ? 1 : 2).replace(/\.0+$/, '')} MB`;
}

function detectFormatFromFile(file: File): string {
  const parts = file.name.split('.');
  const ext = parts.length > 1 ? parts.pop()?.toUpperCase() : '';
  if (ext) return ext;
  if (file.type === 'application/pdf') return 'PDF';
  if (file.type.includes('word')) return 'DOCX';
  if (file.type.includes('sheet') || file.type.includes('excel')) return 'XLSX';
  if (file.type.includes('presentation') || file.type.includes('powerpoint')) {
    return 'PPTX';
  }
  if (file.type.startsWith('image/')) {
    return file.type.replace('image/', '').toUpperCase();
  }
  return 'FILE';
}

function detectFormatFromUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().toLowerCase();
  if (!trimmed) return '';
  if (trimmed.includes('docs.google.com/document')) return 'Google Docs';
  if (trimmed.includes('docs.google.com/spreadsheets')) return 'Google Sheets';
  if (trimmed.includes('docs.google.com/presentation')) return 'Google Slides';
  if (trimmed.includes('drive.google.com')) return 'Google Drive';

  const cleanPath = trimmed.split('?')[0].split('#')[0];
  const extMatch = cleanPath.match(/\.([a-z0-9]{2,5})$/);
  if (extMatch && extMatch[1]) {
    return extMatch[1].toUpperCase();
  }
  return 'Tautan Web';
}

interface DokumenModalProps {
  isOpen: boolean;
  initialData: DokumenItem | null;
  nextCode: string;
  onClose: () => void;
  onSave: (item: DokumenItem) => void;
}

export const DokumenModal: React.FC<DokumenModalProps> = ({
  isOpen,
  initialData,
  nextCode,
  onClose,
  onSave,
}) => {
  const [kode, setKode] = useState('');
  const [kategori, setKategori] = useState<DokumenItem['kategori']>('Kurikulum');
  const [judul, setJudul] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [ukuran, setUkuran] = useState('');
  const [url, setUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const docFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialData) {
      setKode(initialData.kode);
      setKategori(initialData.kategori);
      setJudul(initialData.judul);
      setTanggal(initialData.tanggal);
      setUkuran(initialData.ukuran);
      setUrl(initialData.url || '');
      if (initialData.url && initialData.url.startsWith('/uploads/dokumen/')) {
        const rawSeg = initialData.url.split('/').pop() || '';
        const decoded = decodeURIComponent(rawSeg).replace(/^\d+-[a-z0-9]+-/i, '');
        setUploadedFileName(decoded);
      } else if (initialData.url && initialData.url.startsWith('data:')) {
        setUploadedFileName(initialData.judul || 'File Terunggah');
      } else {
        setUploadedFileName('');
      }
    } else {
      setKode(nextCode);
      setKategori('Kurikulum');
      setJudul('');
      setTanggal(
        new Date().toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      );
      setUkuran('');
      setUrl('');
      setUploadedFileName('');
    }
    setIsUploadingFile(false);
    setUploadError(null);
  }, [initialData, nextCode, isOpen]);

  // Automatically derive format & size when user pastes/changes a link (unless a local file upload is active)
  useEffect(() => {
    if (!isOpen || uploadedFileName) return;
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      if (!initialData) setUkuran('');
      return;
    }

    const detectedFmt = detectFormatFromUrl(trimmedUrl);
    setUkuran((prev) => {
      if (initialData && trimmedUrl === (initialData.url || '') && prev) {
        return prev;
      }
      return detectedFmt ? `Tautan • ${detectedFmt}` : prev;
    });

    if (/^https?:\/\//i.test(trimmedUrl) && !trimmedUrl.includes('drive.google.com') && !trimmedUrl.includes('docs.google.com')) {
      let cancelled = false;
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      fetch(trimmedUrl, { method: 'HEAD', signal: controller.signal })
        .then((res) => {
          if (cancelled || !res.ok) return;
          const contentLen = res.headers.get('content-length');
          const contentType = res.headers.get('content-type') || '';
          let fmt = detectedFmt;
          if (contentType.includes('pdf')) fmt = 'PDF';
          else if (contentType.includes('word')) fmt = 'DOCX';
          else if (contentType.includes('sheet') || contentType.includes('excel')) fmt = 'XLSX';
          else if (contentType.includes('presentation')) fmt = 'PPTX';

          if (contentLen && Number(contentLen) > 0) {
            const formatted = formatDokumenBytes(Number(contentLen));
            setUkuran(`${formatted} • ${fmt || 'FILE'}`);
          } else if (fmt) {
            setUkuran(`Tautan • ${fmt}`);
          }
        })
        .catch(() => {
          // Ignore CORS/network errors on external HEAD probes
        })
        .finally(() => {
          window.clearTimeout(timeoutId);
        });

      return () => {
        cancelled = true;
        controller.abort();
        window.clearTimeout(timeoutId);
      };
    }
  }, [url, isOpen, uploadedFileName, initialData]);

  if (!isOpen) return null;

  const handleDokumenFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);

    const formattedSize = formatDokumenBytes(file.size);
    const formatExt = detectFormatFromFile(file);
    const autoUkuran = `${formattedSize} • ${formatExt}`;
    setUkuran(autoUkuran);
    setUploadedFileName(file.name);

    if (!judul.trim()) {
      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();
      if (cleanTitle) setJudul(cleanTitle);
    }

    if (file.size > 24 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal 24 MB.');
      return;
    }

    setIsUploadingFile(true);
    try {
      const uploadHeaders: Record<string, string> = {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        'X-Requested-With': 'XMLHttpRequest',
      };
      const sessionToken = getAuthSessionToken();
      if (sessionToken) {
        uploadHeaders['Authorization'] = `Bearer ${sessionToken}`;
      }
      const res = await fetch('/api/upload-dokumen', {
        method: 'POST',
        credentials: 'include',
        headers: uploadHeaders,
        body: file,
      });

      if (res.ok) {
        const data = (await res.json()) as {
          url?: string;
          ukuranLabel?: string;
        };
        if (data.url) {
          setUrl(data.url);
          if (data.ukuranLabel) setUkuran(data.ukuranLabel);
          setIsUploadingFile(false);
          return;
        }
      } else {
        const errPayload = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        if (errPayload.error) {
          setUploadError(errPayload.error);
          setIsUploadingFile(false);
          return;
        }
      }
    } catch {
      // Fall through to inline data URL fallback for small files
    }

    if (file.size <= 350 * 1024) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const resStr = ev.target?.result;
        if (typeof resStr === 'string') {
          setUrl(resStr);
        } else {
          setUploadError('Gagal membaca file dari perangkat.');
        }
        setIsUploadingFile(false);
      };
      reader.onerror = () => {
        setUploadError('Gagal membaca file dari perangkat.');
        setIsUploadingFile(false);
      };
      reader.readAsDataURL(file);
    } else {
      setUploadError(
        'Server upload tidak merespons. Gunakan file < 350 KB atau tautan Google Drive.'
      );
      setIsUploadingFile(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    const finalUrl = trimmedUrl.startsWith('data:')
      ? trimmedUrl
      : trimmedUrl.slice(0, 512);
    const fallbackUkuran = trimmedUrl
      ? `Tautan • ${detectFormatFromUrl(trimmedUrl) || 'Web'}`
      : 'Dokumen Digital';

    onSave({
      kode: (kode || nextCode).trim().slice(0, 32),
      kategori,
      judul: judul.trim().slice(0, 256),
      tanggal: tanggal.trim().slice(0, 64),
      ukuran: (ukuran.trim() || fallbackUkuran).slice(0, 64),
      url: finalUrl,
    });
  };

  return (
    <div
      id="dokumen-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between shrink-0">
          <h3 className="text-base font-bold">
            {initialData
              ? 'Edit Dokumen Kurikulum'
              : 'Tambah Dokumen Kurikulum'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Kategori Dokumen
            </label>
            <select
              value={kategori}
              onChange={(e) =>
                setKategori(e.target.value as DokumenItem['kategori'])
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="Kurikulum">Kurikulum Satuan (KSP)</option>
              <option value="SK & Regulasi">SK & Regulasi Akademik</option>
              <option value="Perangkat Ajar">CP, ATP & Modul Ajar</option>
              <option value="Asesmen">Panduan Asesmen & Rapor</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Judul Dokumen Kurikulum
            </label>
            <input
              type="text"
              required
              maxLength={256}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Kurikulum Satuan Pendidikan (KSP) SMKN 6 Garut"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
          {/* Unggah File dari Perangkat atau Tautan Eksternal */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                File Dokumen / Tautan Unduhan
              </label>
              <input
                ref={docFileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip,.rar,.png,.jpg,.jpeg,.webp"
                onChange={handleDokumenFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingFile}
                onClick={() => docFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {isUploadingFile
                  ? 'Mengunggah File...'
                  : 'Unggah dari Perangkat'}
              </button>
            </div>

            {uploadError && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
                {uploadError}
              </p>
            )}

            {uploadedFileName && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-emerald-800 dark:text-emerald-200 truncate">
                    {uploadedFileName}
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    {ukuran || 'Siap disimpan'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUploadedFileName('');
                    setUrl('');
                    setUkuran('');
                    setUploadError(null);
                  }}
                  className="px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-800 text-rose-600 dark:text-rose-400 text-[11px] font-bold hover:bg-rose-50 shrink-0"
                >
                  Hapus
                </button>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Atau Masukkan Tautan Unduhan / Google Drive (Opsional):
              </label>
              <input
                type="text"
                value={url.startsWith('data:') ? '' : url}
                onChange={(e) => {
                  setUploadedFileName('');
                  setUploadError(null);
                  setUrl(e.target.value);
                }}
                placeholder="https://drive.google.com/... atau otomatis dari unggahan"
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isUploadingFile}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              Simpan Dokumen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface WaliKelasModalProps {
  isOpen: boolean;
  initialData: WaliKelasItem | null;
  onClose: () => void;
  onSave: (item: WaliKelasItem) => void;
}

export const WaliKelasModal: React.FC<WaliKelasModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
}) => {
  const [kelas, setKelas] = useState('');
  const [tingkat, setTingkat] = useState<'X' | 'XI' | 'XII'>('X');
  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [siswa, setSiswa] = useState<string>('');
  const [kontak, setKontak] = useState('');
  const [statusRapor, setStatusRapor] = useState<
    'Terverifikasi' | 'Proses Input'
  >('Terverifikasi');

  useEffect(() => {
    if (initialData) {
      setKelas(initialData.kelas);
      setTingkat(initialData.tingkat);
      setNama(initialData.nama);
      setNip(initialData.nip);
      setSiswa(String(initialData.siswa));
      setKontak(initialData.kontak);
      setStatusRapor(initialData.statusRapor);
    } else {
      setKelas('');
      setTingkat('X');
      setNama('');
      setNip('');
      setSiswa('');
      setKontak('');
      setStatusRapor('Terverifikasi');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      kelas: kelas.trim().slice(0, 64),
      tingkat,
      nama: nama.trim().slice(0, 128),
      nip: nip.trim().slice(0, 64),
      siswa: Number(siswa) || 0,
      kontak: kontak.trim().slice(0, 64),
      statusRapor,
    });
  };

  return (
    <div
      id="walikelas-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">
            {initialData ? 'Edit Data Wali Kelas' : 'Tambah Data Wali Kelas'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Rombel / Nama Kelas
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                placeholder="Contoh: X RPL 1"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tingkat Kelas
              </label>
              <select
                value={tingkat}
                onChange={(e) =>
                  setTingkat(e.target.value as 'X' | 'XI' | 'XII')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
              >
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nama Wali Kelas & Gelar
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Rina Marlina, S.Pd."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                NIP / NUPTK
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Contoh: 19900101 202012 2 005"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-mono focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Jumlah Siswa
              </label>
              <input
                type="number"
                required
                min={1}
                max={60}
                placeholder="36"
                value={siswa}
                onChange={(e) => setSiswa(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kontak Koordinasi
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                placeholder="Contoh: 0812-3456-7890"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Status e-Rapor
              </label>
              <select
                value={statusRapor}
                onChange={(e) =>
                  setStatusRapor(
                    e.target.value as 'Terverifikasi' | 'Proses Input'
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
              >
                <option value="Terverifikasi">Terverifikasi</option>
                <option value="Proses Input">Proses Input</option>
              </select>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm"
            >
              Simpan Wali Kelas
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DriveFolderModalProps {
  isOpen: boolean;
  variant?: 'nilai' | 'lainnya';
  initialData: DriveFolderItem | null;
  onClose: () => void;
  onSave: (item: DriveFolderItem) => void;
}

export const DriveFolderModal: React.FC<DriveFolderModalProps> = ({
  isOpen,
  variant = 'nilai',
  initialData,
  onClose,
  onSave,
}) => {
  const isLainnya = variant === 'lainnya';
  const defaultJenis = isLainnya ? 'Umum' : 'SAS';

  const [judul, setJudul] = useState('');
  const [jenis, setJenis] = useState<string>(defaultJenis);
  const [tahun, setTahun] = useState('TA 2026/2027');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [url, setUrl] = useState('');
  const [filesText, setFilesText] = useState('');
  const [fetchedFiles, setFetchedFiles] = useState<DriveFileItem[] | null>(
    null
  );
  const [isFetchingDrive, setIsFetchingDrive] = useState(false);
  const [driveSyncMsg, setDriveSyncMsg] = useState<string | null>(null);
  const [keterangan, setKeterangan] = useState('');
  const [isProtected, setIsProtected] = useState(false);
  const [urlError, setUrlError] = useState(false);

  useEffect(() => {
    setUrlError(false);
    setDriveSyncMsg(null);
    setFetchedFiles(null);
    if (initialData) {
      setJudul(initialData.judul);
      setJenis(initialData.jenis || defaultJenis);
      setTahun(initialData.tahun);
      setSemester(initialData.semester || 'Ganjil');
      setUrl(initialData.url);
      setFilesText((initialData.files || []).map((f) => f.name).join('\n'));
      setKeterangan(initialData.keterangan);
      setIsProtected(Boolean(initialData.isProtected));
    } else {
      setJudul('');
      setJenis(defaultJenis);
      setTahun('TA 2026/2027');
      setSemester('Ganjil');
      setUrl('');
      setFilesText('');
      setKeterangan('');
      setIsProtected(false);
    }
  }, [initialData, isOpen, defaultJenis]);

  if (!isOpen) return null;

  const handleFetchFromDrive = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setUrlError(true);
      return;
    }
    setUrlError(false);
    setDriveSyncMsg(null);
    setIsFetchingDrive(true);
    try {
      let files = await fetchPublicDriveFolderFiles(trimmedUrl);
      if (!files || files.length === 0) {
        let token = getDriveAccessToken();
        if (!token) {
          const res = await signInWithGoogleAndGetToken();
          token = res.accessToken;
        }
        files = await fetchDriveFolderFiles(trimmedUrl, token);
      }
      setFetchedFiles(files);
      setFilesText(files.map((f) => f.name).join('\n'));
      setDriveSyncMsg(
        files.length > 0
          ? `Berhasil mengambil ${files.length} file dari Google Drive.`
          : 'Folder Google Drive ditemukan namun belum berisi file.'
      );
    } catch (err) {
      setDriveSyncMsg(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil daftar file dari Google Drive.'
      );
    } finally {
      setIsFetchingDrive(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim().slice(0, 512);
    if (
      !trimmedUrl.startsWith('http://') &&
      !trimmedUrl.startsWith('https://')
    ) {
      setUrlError(true);
      return;
    }

    let autoFetchedFiles = fetchedFiles;
    if (!autoFetchedFiles && !filesText.trim()) {
      try {
        setIsFetchingDrive(true);
        const publicFiles = await fetchPublicDriveFolderFiles(trimmedUrl);
        if (publicFiles && publicFiles.length > 0) {
          autoFetchedFiles = publicFiles;
        } else {
          const token = getDriveAccessToken();
          if (token) {
            autoFetchedFiles = await fetchDriveFolderFiles(trimmedUrl, token);
          }
        }
      } catch {
        // Keep empty array if folder cannot be read
      } finally {
        setIsFetchingDrive(false);
      }
    }

    const parsedFiles: DriveFileItem[] = autoFetchedFiles
      ? autoFetchedFiles.slice(0, 100)
      : filesText
          .split('\n')
          .map((line) => line.trim().slice(0, 128))
          .filter(Boolean)
          .slice(0, 100)
          .map((name) => {
            const existing = initialData?.files?.find((f) => f.name === name);
            if (existing) return existing;
            return {
              name,
              type: name.toLowerCase().endsWith('.pdf')
                ? 'PDF'
                : 'Spreadsheet',
              size: '-',
              updated: 'Hari ini',
            };
          });

    onSave({
      id: initialData ? initialData.id : Date.now(),
      judul: judul.trim().slice(0, 256),
      jenis,
      tahun,
      semester,
      kelas: '',
      url: trimmedUrl,
      keterangan: keterangan.trim().slice(0, 400),
      files: parsedFiles,
      ...(isLainnya ? {} : { isProtected }),
    });
  };

  return (
    <div
      id={isLainnya ? 'lainnya-folder-modal' : 'drive-folder-modal'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">
            {isLainnya
              ? initialData
                ? 'Edit Folder Google Drive Lain-lain'
                : 'Tambah Folder Google Drive Lain-lain'
              : initialData
              ? 'Edit Folder Google Drive Hasil Ujian'
              : 'Tambah Folder Google Drive Hasil Ujian'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {isLainnya ? 'Judul Folder' : 'Judul Folder Ujian'}
            </label>
            <input
              type="text"
              required
              maxLength={256}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder={
                isLainnya
                  ? 'Contoh: Dokumentasi Kegiatan & Arsip Sekolah'
                  : 'Contoh: Hasil SAS Ganjil Kelas XI & XII TKJ'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isLainnya ? 'Kategori' : 'Jenis Ujian'}
              </label>
              <select
                value={jenis}
                onChange={(e) => setJenis(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                {isLainnya ? (
                  <>
                    <option value="Umum">Umum</option>
                    <option value="Kegiatan">Kegiatan</option>
                    <option value="Administrasi">Administrasi</option>
                    <option value="Dokumentasi">Dokumentasi</option>
                    <option value="Lainnya">Lainnya</option>
                  </>
                ) : (
                  <>
                    <option value="SAS">SAS (Sumatif Akhir Semester)</option>
                    <option value="STS">STS (Sumatif Tengah Semester)</option>
                    <option value="UKK">UKK (Uji Kompetensi Keahlian)</option>
                    <option value="ABM">ABM (Asesmen Bakat Minat)</option>
                    <option value="TKA">TKA (Tes Kemampuan Akademik)</option>
                    <option value="Lainnya">Lainnya</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tahun Ajaran
              </label>
              <select
                value={tahun}
                onChange={(e) => setTahun(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="TA 2026/2027">TA 2026/2027</option>
                <option value="TA 2025/2026">TA 2025/2026</option>
                <option value="TA 2024/2025">TA 2024/2025</option>
                <option value="TA 2023/2024">TA 2023/2024</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) =>
                  setSemester(e.target.value as 'Ganjil' | 'Genap')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              URL Link Folder Google Drive
            </label>
            <input
              type="url"
              required
              maxLength={512}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-mono focus:ring-2 focus:ring-sky-500 outline-none"
            />
            {urlError && (
              <p className="text-[11px] font-semibold text-rose-600 mt-1">
                Masukkan URL tautan yang valid (disarankan diawali
                https://drive.google.com/...).
              </p>
            )}
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Daftar File di Dalam Folder (Otomatis dari Google Drive)
              </label>
              <button
                type="button"
                disabled={isFetchingDrive}
                onClick={handleFetchFromDrive}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300 text-[11px] font-bold disabled:opacity-60 transition-colors"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isFetchingDrive ? 'animate-spin' : ''}`}
                />
                {isFetchingDrive ? 'Mengambil...' : 'Ambil dari Google Drive'}
              </button>
            </div>
            <textarea
              rows={3}
              maxLength={2000}
              value={filesText}
              onChange={(e) => {
                setFilesText(e.target.value);
                setFetchedFiles(null);
              }}
              placeholder={
                'Opsional — daftar file juga dimuat langsung dari Google Drive saat folder dibuka.'
              }
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-mono focus:ring-2 focus:ring-sky-500 outline-none"
            />
            {driveSyncMsg ? (
              <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 mt-1">
                {driveSyncMsg}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Saat folder dibuka di halaman {isLainnya ? 'Lain-lain' : 'Hasil Ujian'}, daftar file akan
                diambil langsung dari URL folder Google Drive di atas.
              </p>
            )}
          </div>
          {!isLainnya && (
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isProtected}
                  onChange={(e) => setIsProtected(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900 dark:text-white">
                    {isProtected ? (
                      <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    <span>Proteksi Folder (Wajib Login Guru / Admin)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {isProtected
                      ? 'Folder terkunci: hanya akun Guru atau Admin yang login yang dapat membuka dan melihat file di dalam folder ini.'
                      : 'Folder terbuka untuk umum: semua pengunjung dapat membuka folder ini tanpa login.'}
                  </p>
                </div>
              </label>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Keterangan Singkat
            </label>
            <textarea
              rows={2}
              required
              maxLength={400}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Deskripsi isi folder (misal: Rekap nilai teori, praktik kejuruan, dan daftar remedial)..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm"
            >
              Simpan Folder Drive
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DriveFileLinkModalProps {
  isOpen: boolean;
  folders: DriveFolderItem[];
  initialFolderId: number | null;
  initialFile: {
    folderId: number;
    fileIndex: number;
    file: DriveFileItem;
  } | null;
  onClose: () => void;
  onSave: (payload: {
    targetFolderId: number | '__NEW__';
    newFolderTitle?: string;
    newFolderCategory?: string;
    file: DriveFileItem;
    editIndex?: number;
  }) => void;
}

function detectDriveFileTypeFromUrl(url: string, fallback = 'Dokumen'): string {
  const lower = url.toLowerCase();
  if (lower.includes('docs.google.com/spreadsheets')) return 'Spreadsheet';
  if (lower.includes('docs.google.com/document')) return 'Dokumen Word';
  if (lower.includes('docs.google.com/presentation')) return 'Presentasi';
  if (lower.includes('drive.google.com/drive/folders')) return 'Folder';
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv'))
    return 'Spreadsheet';
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) return 'Dokumen Word';
  if (lower.endsWith('.pptx') || lower.endsWith('.ppt')) return 'Presentasi';
  return fallback;
}

function extractDriveFileIdFromUrl(url: string): string {
  const pathMatch = url.match(/\/d\/([a-zA-Z0-9_-]{10,128})/);
  if (pathMatch?.[1]) return pathMatch[1];
  const queryMatch = url.match(/[?&]id=([a-zA-Z0-9_-]{10,128})/);
  if (queryMatch?.[1]) return queryMatch[1];
  return '';
}

function buildDirectDriveDownloadUrl(url: string, fileType: string): string {
  const fileId = extractDriveFileIdFromUrl(url);
  if (!fileId || fileType === 'Folder') return url;
  if (url.includes('docs.google.com/spreadsheets')) {
    return `https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`;
  }
  if (url.includes('docs.google.com/document')) {
    return `https://docs.google.com/document/d/${fileId}/export?format=pdf`;
  }
  if (url.includes('docs.google.com/presentation')) {
    return `https://docs.google.com/presentation/d/${fileId}/export?format=pdf`;
  }
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

export const DriveFileLinkModal: React.FC<DriveFileLinkModalProps> = ({
  isOpen,
  folders,
  initialFolderId,
  initialFile,
  onClose,
  onSave,
}) => {
  const [targetFolderId, setTargetFolderId] = useState<string>('__NEW__');
  const [newFolderTitle, setNewFolderTitle] = useState('');
  const [newFolderCategory, setNewFolderCategory] = useState('Umum');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileType, setFileType] = useState('auto');
  const [fileSize, setFileSize] = useState('');
  const [urlError, setUrlError] = useState(false);

  useEffect(() => {
    setUrlError(false);
    if (initialFile) {
      setTargetFolderId(String(initialFile.folderId));
      setNewFolderTitle('');
      setNewFolderCategory('Umum');
      setFileName(initialFile.file.name || '');
      setFileUrl(initialFile.file.webViewLink || '');
      setFileType(initialFile.file.type || 'Dokumen');
      setFileSize(
        initialFile.file.size && initialFile.file.size !== '-'
          ? initialFile.file.size
          : ''
      );
    } else {
      const preferredId =
        initialFolderId !== null
          ? initialFolderId
          : folders.length > 0
          ? folders[0].id
          : null;
      setTargetFolderId(preferredId !== null ? String(preferredId) : '__NEW__');
      setNewFolderTitle('');
      setNewFolderCategory('Umum');
      setFileName('');
      setFileUrl('');
      setFileType('auto');
      setFileSize('');
    }
  }, [initialFile, initialFolderId, folders, isOpen]);

  if (!isOpen) return null;

  const isEditing = initialFile !== null;
  const isFolderLocked = isEditing || initialFolderId !== null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = fileUrl.trim().slice(0, 512);
    if (
      !trimmedUrl.startsWith('http://') &&
      !trimmedUrl.startsWith('https://')
    ) {
      setUrlError(true);
      return;
    }

    const resolvedType =
      fileType === 'auto'
        ? detectDriveFileTypeFromUrl(trimmedUrl, 'Dokumen')
        : fileType;
    const resolvedId =
      extractDriveFileIdFromUrl(trimmedUrl) ||
      initialFile?.file.id ||
      `manual-${Date.now()}`;
    const todayLabel = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const filePayload: DriveFileItem = {
      id: resolvedId,
      name: fileName.trim().slice(0, 128),
      type: resolvedType,
      size: fileSize.trim().slice(0, 32) || '-',
      updated: initialFile?.file.updated || todayLabel,
      webViewLink: trimmedUrl,
      webContentLink: buildDirectDriveDownloadUrl(trimmedUrl, resolvedType),
      isManualLink: true,
    };

    const resolvedTarget: number | '__NEW__' =
      targetFolderId === '__NEW__' ? '__NEW__' : Number(targetFolderId);

    onSave({
      targetFolderId: resolvedTarget,
      newFolderTitle:
        resolvedTarget === '__NEW__'
          ? newFolderTitle.trim().slice(0, 256) || 'Kumpulan File Google Drive'
          : undefined,
      newFolderCategory:
        resolvedTarget === '__NEW__' ? newFolderCategory : undefined,
      file: filePayload,
      editIndex: initialFile ? initialFile.fileIndex : undefined,
    });
  };

  return (
    <div
      id="lainnya-file-link-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F766E] to-[#0284C7] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FilePlus2 className="w-5 h-5" />
            <h3 className="text-base font-bold">
              {isEditing
                ? 'Edit Link File Google Drive'
                : 'Tambah Link File Google Drive'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-sky-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!isFolderLocked && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Simpan ke Folder
              </label>
              <select
                value={targetFolderId}
                onChange={(e) => setTargetFolderId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                {folders.map((folder) => (
                  <option key={folder.id} value={String(folder.id)}>
                    {folder.judul} ({folder.jenis})
                  </option>
                ))}
                <option value="__NEW__">+ Buat Folder Baru...</option>
              </select>
            </div>
          )}

          {targetFolderId === '__NEW__' && !isFolderLocked && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-teal-50/70 dark:bg-slate-800/70 border border-teal-200/80 dark:border-slate-700">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Folder Baru
                </label>
                <input
                  type="text"
                  required
                  maxLength={256}
                  value={newFolderTitle}
                  onChange={(e) => setNewFolderTitle(e.target.value)}
                  placeholder="Contoh: Arsip Berkas & Link File Drive"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Kategori
                </label>
                <select
                  value={newFolderCategory}
                  onChange={(e) => setNewFolderCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                >
                  <option value="Umum">Umum</option>
                  <option value="Kegiatan">Kegiatan</option>
                  <option value="Administrasi">Administrasi</option>
                  <option value="Dokumentasi">Dokumentasi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nama / Judul File
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Contoh: Jadwal_Kegiatan_Sekolah_2026.pdf"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              URL Link File Google Drive
            </label>
            <input
              type="url"
              required
              maxLength={512}
              value={fileUrl}
              onChange={(e) => {
                setFileUrl(e.target.value);
                if (urlError) setUrlError(false);
              }}
              placeholder="https://drive.google.com/file/d/.../view"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-mono focus:ring-2 focus:ring-sky-500 outline-none"
            />
            {urlError ? (
              <p className="text-[11px] font-semibold text-rose-600 mt-1">
                Masukkan URL tautan yang valid diawali https:// atau http://.
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Mendukung tautan file Google Drive, Google Docs, Google Sheets,
                atau Google Slides.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Format File
              </label>
              <select
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="auto">Deteksi Otomatis dari Link</option>
                <option value="PDF">PDF</option>
                <option value="Spreadsheet">Spreadsheet</option>
                <option value="Dokumen Word">Dokumen Word</option>
                <option value="Presentasi">Presentasi</option>
                <option value="Gambar">Gambar</option>
                <option value="Dokumen">Dokumen</option>
                <option value="Folder">Folder</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Ukuran File (Opsional)
              </label>
              <input
                type="text"
                maxLength={32}
                value={fileSize}
                onChange={(e) => setFileSize(e.target.value)}
                placeholder="Contoh: 1.2 MB"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm"
            >
              {isEditing ? 'Simpan Perubahan' : 'Simpan Link File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export interface HeaderGradientColors {
  from: string;
  via: string;
  to: string;
  opacity?: number;
  textMode?: HeroTextColorMode;
}

const HEADER_GRADIENT_PRESETS: {
  name: string;
  colors: HeaderGradientColors;
  badgeClass: string;
}[] = [
  {
    name: 'Biru Royal (Standar)',
    colors: { from: '#1E3A8A', via: '#2563EB', to: '#1D4ED8' },
    badgeClass: 'bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#1D4ED8]',
  },
  {
    name: 'Navy Akademik',
    colors: { from: '#0F172A', via: '#1E3A8A', to: '#0369A1' },
    badgeClass: 'bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0369A1]',
  },
  {
    name: 'Hijau Zamrud',
    colors: { from: '#064E3B', via: '#059669', to: '#047857' },
    badgeClass: 'bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#047857]',
  },
  {
    name: 'Ungu Indigo',
    colors: { from: '#312E81', via: '#4F46E5', to: '#4338CA' },
    badgeClass: 'bg-gradient-to-r from-[#312E81] via-[#4F46E5] to-[#4338CA]',
  },
  {
    name: 'Merah Maroon',
    colors: { from: '#7F1D1D', via: '#DC2626', to: '#B91C1C' },
    badgeClass: 'bg-gradient-to-r from-[#7F1D1D] via-[#DC2626] to-[#B91C1C]',
  },
  {
    name: 'Biru Samudra (Teal)',
    colors: { from: '#134E4A', via: '#0D9488', to: '#0284C7' },
    badgeClass: 'bg-gradient-to-r from-[#134E4A] via-[#0D9488] to-[#0284C7]',
  },
];

interface LogoSettingsModalProps {
  isOpen: boolean;
  currentLogoUrl: string;
  defaultLogoUrl: string;
  currentGradient: HeaderGradientColors;
  defaultGradient: HeaderGradientColors;
  currentHeroBgUrl: string;
  defaultHeroBgUrl: string;
  currentHeroGradient: HeaderGradientColors;
  defaultHeroGradient: HeaderGradientColors;
  currentFontSettings: PortalFontSettings;
  defaultFontSettings: PortalFontSettings;
  onClose: () => void;
  onSave: (
    newLogoUrl: string,
    newGradient: HeaderGradientColors,
    newHeroBgUrl: string,
    newHeroGradient: HeaderGradientColors,
    newFontSettings: PortalFontSettings
  ) => void;
}

export const LogoSettingsModal: React.FC<LogoSettingsModalProps> = ({
  isOpen,
  currentLogoUrl,
  defaultLogoUrl,
  currentGradient,
  defaultGradient,
  currentHeroBgUrl,
  defaultHeroBgUrl,
  currentHeroGradient,
  defaultHeroGradient,
  currentFontSettings,
  defaultFontSettings,
  onClose,
  onSave,
}) => {
  const [previewUrl, setPreviewUrl] = useState(currentLogoUrl);
  const [urlInput, setUrlInput] = useState('');
  const [gradFrom, setGradFrom] = useState(currentGradient.from);
  const [gradVia, setGradVia] = useState(currentGradient.via);
  const [gradTo, setGradTo] = useState(currentGradient.to);
  const [heroBgInput, setHeroBgInput] = useState(currentHeroBgUrl);
  const [heroGradFrom, setHeroGradFrom] = useState(currentHeroGradient.from);
  const [heroGradVia, setHeroGradVia] = useState(currentHeroGradient.via);
  const [heroGradTo, setHeroGradTo] = useState(currentHeroGradient.to);
  const [heroGradOpacity, setHeroGradOpacity] = useState<number>(
    currentHeroGradient.opacity ?? 78
  );
  const [heroTextMode, setHeroTextMode] = useState<HeroTextColorMode>(
    currentHeroGradient.textMode ?? 'auto'
  );
  const [headingFont, setHeadingFont] = useState<FontId>(
    currentFontSettings.headingFont
  );
  const [bodyFont, setBodyFont] = useState<FontId>(
    currentFontSettings.bodyFont
  );
  const [fontScale, setFontScale] = useState<number>(
    currentFontSettings.fontScale
  );
  const [heroBgAvgColor, setHeroBgAvgColor] = useState<RgbColor | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isProcessingHeroBg, setIsProcessingHeroBg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const heroBgFileInputRef = useRef<HTMLInputElement>(null);

  const handleHeroBgFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih file gambar background yang valid (.png, .jpg, .webp).');
      e.target.value = '';
      return;
    }
    setErrorMsg(null);
    setIsProcessingHeroBg(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result !== 'string') {
        setIsProcessingHeroBg(false);
        return;
      }
      if (file.type === 'image/svg+xml') {
        setHeroBgInput(result);
        setIsProcessingHeroBg(false);
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 1200;
          let width = img.width || maxDim;
          let height = img.height || maxDim;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            setHeroBgInput(dataUrl);
          } else {
            setHeroBgInput(result);
          }
        } catch {
          setHeroBgInput(result);
        } finally {
          setIsProcessingHeroBg(false);
        }
      };
      img.onerror = () => {
        setErrorMsg('Gagal memuat file gambar background.');
        setIsProcessingHeroBg(false);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (isOpen) {
      setPreviewUrl(currentLogoUrl);
      setUrlInput(
        currentLogoUrl.startsWith('data:') ? '' : currentLogoUrl
      );
      setGradFrom(currentGradient.from);
      setGradVia(currentGradient.via);
      setGradTo(currentGradient.to);
      setHeroBgInput(currentHeroBgUrl);
      setHeroGradFrom(currentHeroGradient.from);
      setHeroGradVia(currentHeroGradient.via);
      setHeroGradTo(currentHeroGradient.to);
      setHeroGradOpacity(currentHeroGradient.opacity ?? 78);
      setHeroTextMode(currentHeroGradient.textMode ?? 'auto');
      setHeadingFont(currentFontSettings.headingFont);
      setBodyFont(currentFontSettings.bodyFont);
      setFontScale(currentFontSettings.fontScale);
      loadAllPreviewGoogleFonts();
      setErrorMsg(null);
      setIsProcessing(false);
      setIsProcessingHeroBg(false);
    }
  }, [
    isOpen,
    currentLogoUrl,
    currentGradient,
    currentHeroBgUrl,
    currentHeroGradient,
    currentFontSettings,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    root.style.setProperty('--preview-grad-from', gradFrom);
    root.style.setProperty('--preview-grad-via', gradVia);
    root.style.setProperty('--preview-grad-to', gradTo);
  }, [isOpen, gradFrom, gradVia, gradTo]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const targetUrl = heroBgInput.trim() || defaultHeroBgUrl;
    measureImageColor(targetUrl).then((rgb) => {
      if (!cancelled) setHeroBgAvgColor(rgb);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, heroBgInput, defaultHeroBgUrl]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih file gambar yang valid (.png, .jpg, .webp, .svg).');
      e.target.value = '';
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result !== 'string') {
        setIsProcessing(false);
        return;
      }

      if (file.type === 'image/svg+xml') {
        setPreviewUrl(result);
        setUrlInput('');
        setIsProcessing(false);
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 256;
          let width = img.width || maxDim;
          let height = img.height || maxDim;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/png');
            setPreviewUrl(dataUrl);
            setUrlInput('');
          } else {
            setPreviewUrl(result);
            setUrlInput('');
          }
        } catch {
          setPreviewUrl(result);
          setUrlInput('');
        } finally {
          setIsProcessing(false);
        }
      };
      img.onerror = () => {
        setErrorMsg('Gagal memuat file gambar yang dipilih.');
        setIsProcessing(false);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLogo = (urlInput.trim() || previewUrl || defaultLogoUrl).trim();
    onSave(
      finalLogo,
      {
        from: normalizeHexColor(gradFrom, defaultGradient.from),
        via: normalizeHexColor(gradVia, defaultGradient.via),
        to: normalizeHexColor(gradTo, defaultGradient.to),
      },
      heroBgInput.trim() || defaultHeroBgUrl,
      {
        from: normalizeHexColor(heroGradFrom, defaultHeroGradient.from),
        via: normalizeHexColor(heroGradVia, defaultHeroGradient.via),
        to: normalizeHexColor(heroGradTo, defaultHeroGradient.to),
        opacity: heroGradOpacity,
        textMode: heroTextMode,
      },
      {
        headingFont,
        bodyFont,
        fontScale,
      }
    );
  };

  return (
    <div
      id="logo-settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 header-preview-gradient text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-blue-100" />
            <h3 className="text-base font-bold">
              Pengaturan Logo, Header &amp; Hero Beranda
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-5 overflow-y-auto"
        >
          {/* Live Preview Header */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Pratinjau Tampilan Header
            </span>
            <div className="header-preview-gradient rounded-2xl p-4 text-white shadow-md border border-white/20 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white border border-white/80 shadow-md flex items-center justify-center p-1 shrink-0">
                <img
                  src={urlInput.trim() || previewUrl || defaultLogoUrl}
                  alt="Pratinjau Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
                  Kurikulum SMKN 6 Garut
                </p>
                <p className="text-[11px] text-white/85 truncate">
                  Informasi dan Dokumentasi Akademik
                </p>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Bagian 1: Pengaturan Warna Gradien Header */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-sky-600" />
                Warna Gradien Header
              </label>
              <button
                type="button"
                onClick={() => {
                  setGradFrom(defaultGradient.from);
                  setGradVia(defaultGradient.via);
                  setGradTo(defaultGradient.to);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Warna
              </button>
            </div>

            {/* Preset Pilihan Gradien */}
            <div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Pilihan Preset Gradien Cepat:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HEADER_GRADIENT_PRESETS.map((preset) => {
                  const isSelected =
                    gradFrom.toLowerCase() ===
                      preset.colors.from.toLowerCase() &&
                    gradVia.toLowerCase() === preset.colors.via.toLowerCase() &&
                    gradTo.toLowerCase() === preset.colors.to.toLowerCase();
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setGradFrom(preset.colors.from);
                        setGradVia(preset.colors.via);
                        setGradTo(preset.colors.to);
                      }}
                      className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-900/30 ring-2 ring-sky-500/30'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg shrink-0 shadow-inner border border-white/30 ${preset.badgeClass}`}
                      />
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kustomisasi 3 Titik Warna Gradien */}
            <div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Kustomisasi Warna Gradien (Kiri • Tengah • Kanan):
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Warna Kiri
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={gradFrom}
                      onChange={(e) => setGradFrom(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={gradFrom}
                      onChange={(e) => setGradFrom(e.target.value)}
                      maxLength={7}
                      className="w-full text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none uppercase"
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Warna Tengah
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={gradVia}
                      onChange={(e) => setGradVia(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={gradVia}
                      onChange={(e) => setGradVia(e.target.value)}
                      maxLength={7}
                      className="w-full text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none uppercase"
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Warna Kanan
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={gradTo}
                      onChange={(e) => setGradTo(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={gradTo}
                      onChange={(e) => setGradTo(e.target.value)}
                      maxLength={7}
                      className="w-full text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none uppercase"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bagian 2: Pengaturan Logo & Favicon */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Gambar Logo & Favicon
              </label>
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl(defaultLogoUrl);
                  setUrlInput(defaultLogoUrl);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Logo Standar
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {isProcessing
                  ? 'Memproses Gambar...'
                  : 'Unggah File Gambar (.png / .jpg)'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Atau Masukkan URL Gambar Logo (Opsional):
              </label>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (e.target.value.trim()) {
                    setPreviewUrl(e.target.value.trim());
                  }
                }}
                placeholder="https://... atau /assets/..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>

          {/* Bagian 3: Latar Belakang Hero Beranda */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Latar Belakang (Background) Hero Beranda
              </label>
              <button
                type="button"
                onClick={() => setHeroBgInput(defaultHeroBgUrl)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Default Background
              </button>
            </div>

            <input
              ref={heroBgFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleHeroBgFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessingHeroBg}
                onClick={() => heroBgFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {isProcessingHeroBg
                  ? 'Memproses Gambar...'
                  : 'Unggah Background dari Perangkat'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Atau Masukkan URL Gambar Background:
              </label>
              <input
                type="text"
                value={heroBgInput}
                onChange={(e) => setHeroBgInput(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>

            {(() => {
              const previewIsLight = isHeroBackgroundLight(
                {
                  from: heroGradFrom,
                  via: heroGradVia,
                  to: heroGradTo,
                  opacity: heroGradOpacity,
                  textMode: heroTextMode,
                },
                heroBgAvgColor
              );
              const previewAlphaEdge = Math.max(0, Math.min(0.95, heroGradOpacity / 100));
              const previewAlphaMid = Math.max(0, previewAlphaEdge - 0.06);
              return (
                <div className="h-32 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative bg-slate-900">
                  {(heroBgInput.trim() || defaultHeroBgUrl) && (
                    <img
                      src={heroBgInput.trim() || defaultHeroBgUrl}
                      alt="Pratinjau Background Hero"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div
                    className={`absolute inset-0 flex flex-col justify-end p-3 transition-all ${
                      previewIsLight ? 'text-slate-900' : 'text-white'
                    }`}
                    style={{
                      backgroundImage: `linear-gradient(to bottom right, ${hexToRgba(heroGradFrom, previewAlphaEdge, defaultHeroGradient.from)}, ${hexToRgba(heroGradVia, previewAlphaMid, defaultHeroGradient.via)}, ${hexToRgba(heroGradTo, previewAlphaEdge, defaultHeroGradient.to)})`,
                    }}
                  >
                    <span
                      className={`inline-block w-fit text-[10px] font-bold px-2 py-0.5 rounded backdrop-blur-sm mb-1 ${
                        previewIsLight
                          ? 'bg-slate-900/10 text-slate-900'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      Pratinjau Double Background Hero • Teks{' '}
                      {previewIsLight ? 'Gelap' : 'Terang'}
                    </span>
                    <p
                      className={`text-xs font-extrabold ${
                        previewIsLight
                          ? 'text-slate-950'
                          : 'text-white drop-shadow-sm'
                      }`}
                    >
                      Kalender &amp; Kegiatan Akademik Berlangsung
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Bagian 4: Warna Gradien Overlay Hero Beranda */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-sky-600" />
                Warna Gradien Overlay Hero Beranda
              </label>
              <button
                type="button"
                onClick={() => {
                  setHeroGradFrom(defaultHeroGradient.from);
                  setHeroGradVia(defaultHeroGradient.via);
                  setHeroGradTo(defaultHeroGradient.to);
                  setHeroGradOpacity(defaultHeroGradient.opacity ?? 78);
                  setHeroTextMode('auto');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Gradien Hero
              </button>
            </div>

            {/* Preset Gradien Cepat untuk Hero */}
            <div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Preset Warna Gradien Hero:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  {
                    name: 'Standar Hero',
                    colors: defaultHeroGradient,
                    badgeStyle: `linear-gradient(to right, ${defaultHeroGradient.from}, ${defaultHeroGradient.via}, ${defaultHeroGradient.to})`,
                  },
                  ...HEADER_GRADIENT_PRESETS.slice(0, 4).map((p) => ({
                    name: p.name,
                    colors: p.colors,
                    badgeStyle: `linear-gradient(to right, ${p.colors.from}, ${p.colors.via}, ${p.colors.to})`,
                  })),
                  {
                    name: 'Terang Minimalis',
                    colors: { from: '#F8FAFC', via: '#E2E8F0', to: '#CBD5E1' },
                    badgeStyle:
                      'linear-gradient(to right, #F8FAFC, #E2E8F0, #CBD5E1)',
                  },
                ].map((preset) => {
                  const isSelected =
                    heroGradFrom.toLowerCase() ===
                      preset.colors.from.toLowerCase() &&
                    heroGradVia.toLowerCase() ===
                      preset.colors.via.toLowerCase() &&
                    heroGradTo.toLowerCase() ===
                      preset.colors.to.toLowerCase();
                  return (
                    <button
                      key={`hero-${preset.name}`}
                      type="button"
                      onClick={() => {
                        setHeroGradFrom(preset.colors.from);
                        setHeroGradVia(preset.colors.via);
                        setHeroGradTo(preset.colors.to);
                      }}
                      className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-900/30 ring-2 ring-sky-500/30'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-lg shrink-0 shadow-inner border border-slate-300/60 dark:border-white/30"
                        style={{ backgroundImage: preset.badgeStyle }}
                      />
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Warna Kiri
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={normalizeHexColor(heroGradFrom, defaultHeroGradient.from)}
                    onChange={(e) => setHeroGradFrom(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={heroGradFrom}
                    onChange={(e) => setHeroGradFrom(e.target.value)}
                    maxLength={7}
                    className="w-full text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none uppercase"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Warna Tengah
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={normalizeHexColor(heroGradVia, defaultHeroGradient.via)}
                    onChange={(e) => setHeroGradVia(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={heroGradVia}
                    onChange={(e) => setHeroGradVia(e.target.value)}
                    maxLength={7}
                    className="w-full text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none uppercase"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Warna Kanan
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={normalizeHexColor(heroGradTo, defaultHeroGradient.to)}
                    onChange={(e) => setHeroGradTo(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={heroGradTo}
                    onChange={(e) => setHeroGradTo(e.target.value)}
                    maxLength={7}
                    className="w-full text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none uppercase"
                  />
                </div>
              </div>
            </div>

            {/* Opasitas / Kepekatan Overlay Gradien */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span>Kepekatan Overlay Gradien (agar foto terlihat jelas)</span>
                <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 font-mono">
                  {heroGradOpacity}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={95}
                step={1}
                value={heroGradOpacity}
                onChange={(e) => setHeroGradOpacity(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0% (Foto Murni)</span>
                <span>95% (Gradien Pekat)</span>
              </div>
            </div>

            {/* Mode Warna Teks Hero */}
            {(() => {
              const autoDetectedLight = isHeroBackgroundLight(
                {
                  from: heroGradFrom,
                  via: heroGradVia,
                  to: heroGradTo,
                  opacity: heroGradOpacity,
                  textMode: 'auto',
                },
                heroBgAvgColor
              );
              return (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    <span>Warna Teks Hero</span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Deteksi Otomatis:{' '}
                      <strong className="text-sky-600 dark:text-sky-400">
                        {autoDetectedLight ? 'Teks Gelap' : 'Teks Putih'}
                      </strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'auto', label: 'Otomatis' },
                        { id: 'light', label: 'Teks Putih' },
                        { id: 'dark', label: 'Teks Gelap' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setHeroTextMode(opt.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                          heroTextMode === opt.id
                            ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Bagian 5: Pengaturan Tipografi & Font Portal */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <Type className="w-4 h-4 text-sky-600" />
                Font &amp; Ukuran Teks Standar Situs
              </label>
              <button
                type="button"
                onClick={() => {
                  setHeadingFont(defaultFontSettings.headingFont);
                  setBodyFont(defaultFontSettings.bodyFont);
                  setFontScale(defaultFontSettings.fontScale);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Font
              </button>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Preset Pasangan Font:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {FONT_PAIR_PRESETS.map((preset) => {
                  const active =
                    headingFont === preset.headingFont &&
                    bodyFont === preset.bodyFont;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setHeadingFont(preset.headingFont);
                        setBodyFont(preset.bodyFont);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-900/30 ring-2 ring-sky-500/30'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <p
                        className="text-xs font-bold text-slate-800 dark:text-white truncate"
                        style={{
                          fontFamily: getFontOption(preset.headingFont).cssFamily,
                        }}
                      >
                        {preset.name}
                      </p>
                      <p
                        className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5"
                        style={{
                          fontFamily: getFontOption(preset.bodyFont).cssFamily,
                        }}
                      >
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Font Judul (Heading)
                </label>
                <select
                  value={headingFont}
                  onChange={(e) => setHeadingFont(e.target.value as FontId)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={`logo-h-${font.id}`} value={font.id}>
                      {font.label} ({font.category})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Font Teks Utama (Body)
                </label>
                <select
                  value={bodyFont}
                  onChange={(e) => setBodyFont(e.target.value as FontId)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={`logo-b-${font.id}`} value={font.id}>
                      {font.label} ({font.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span>Ukuran Teks Global</span>
                <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 font-mono tabular-nums">
                  {fontScale}%
                </span>
              </div>
              <input
                type="range"
                min={90}
                max={115}
                step={5}
                value={fontScale}
                onChange={(e) => setFontScale(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>90% (Ringkas)</span>
                <span>100% (Standar)</span>
                <span>115% (Besar)</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mb-1">
                Pratinjau Tipografi:
              </p>
              <p
                className="text-sm font-bold text-navy-900 dark:text-white"
                style={{ fontFamily: getFontOption(headingFont).cssFamily }}
              >
                Portal Kurikulum SMKN 6 Garut
              </p>
              <p
                className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed"
                style={{ fontFamily: getFontOption(bodyFont).cssFamily }}
              >
                Informasi kalender akademik, jadwal pelajaran, serta dokumen resmi
                tahun ajaran 2026/2027.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isProcessing || isProcessingHeroBg}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface BeritaModalProps {
  isOpen: boolean;
  initialData: BeritaItem | null;
  onClose: () => void;
  onSave: (item: BeritaItem) => void;
}

export const BeritaModal: React.FC<BeritaModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
}) => {
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] =
    useState<BeritaItem['kategori']>('Pengumuman');
  const [tanggal, setTanggal] = useState('');
  const [penulis, setPenulis] = useState('Waka Kurikulum SMKN 6 Garut');
  const [ringkasan, setRingkasan] = useState('');
  const [isi, setIsi] = useState('');
  const [gambarUrlInput, setGambarUrlInput] = useState('');
  const [gambarPreview, setGambarPreview] = useState('');
  const [gambarError, setGambarError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [gambarBadan, setGambarBadan] = useState<string[]>([]);
  const [isProcessingBodyImage, setIsProcessingBodyImage] = useState(false);
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const bodyImageFileInputRef = useRef<HTMLInputElement>(null);

  const handleBodyImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    setIsProcessingBodyImage(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result !== 'string') {
        setIsProcessingBodyImage(false);
        return;
      }
      if (file.type === 'image/svg+xml') {
        setGambarBadan((prev) => [...prev, result]);
        setIsProcessingBodyImage(false);
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 1200;
          let width = img.width || maxDim;
          let height = img.height || maxDim;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            setGambarBadan((prev) => [...prev, dataUrl]);
          } else {
            setGambarBadan((prev) => [...prev, result]);
          }
        } catch {
          setGambarBadan((prev) => [...prev, result]);
        } finally {
          setIsProcessingBodyImage(false);
        }
      };
      img.onerror = () => {
        setIsProcessingBodyImage(false);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    setGambarError(null);
    setIsProcessingImage(false);
    if (initialData) {
      setJudul(initialData.judul);
      setKategori(initialData.kategori);
      setTanggal(initialData.tanggal);
      setPenulis(initialData.penulis);
      setRingkasan(initialData.ringkasan);
      setIsi(initialData.isi);
      const existingImg = initialData.gambar || '';
      setGambarPreview(existingImg);
      setGambarUrlInput(existingImg.startsWith('data:') ? '' : existingImg);
      setGambarBadan(initialData.gambarBadan || []);
    } else {
      const todayStr = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
      setJudul('');
      setKategori('Pengumuman');
      setTanggal(todayStr);
      setPenulis('Waka Kurikulum SMKN 6 Garut');
      setRingkasan('');
      setIsi('');
      setGambarPreview('');
      setGambarUrlInput('');
      setGambarBadan([]);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setGambarError('Pilih file gambar yang valid (.png, .jpg, .webp).');
      e.target.value = '';
      return;
    }

    setGambarError(null);
    setIsProcessingImage(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result !== 'string') {
        setIsProcessingImage(false);
        return;
      }

      if (file.type === 'image/svg+xml') {
        setGambarPreview(result);
        setGambarUrlInput('');
        setIsProcessingImage(false);
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 1200;
          let width = img.width || maxDim;
          let height = img.height || maxDim;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            setGambarPreview(dataUrl);
            setGambarUrlInput('');
          } else {
            setGambarPreview(result);
            setGambarUrlInput('');
          }
        } catch {
          setGambarPreview(result);
          setGambarUrlInput('');
        } finally {
          setIsProcessingImage(false);
        }
      };
      img.onerror = () => {
        setGambarError('Gagal memuat file gambar yang dipilih.');
        setIsProcessingImage(false);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resolvedGambar = (gambarUrlInput.trim() || gambarPreview).trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRingkasan = ringkasan.trim() || isi.trim().slice(0, 160);
    onSave({
      id: initialData ? initialData.id : Date.now(),
      judul: judul.trim().slice(0, 200),
      kategori,
      tanggal: tanggal.trim().slice(0, 64),
      penulis: penulis.trim().slice(0, 128) || 'Admin Kurikulum',
      ringkasan: cleanRingkasan.slice(0, 320),
      isi: isi.trim().slice(0, 4000),
      ...(resolvedGambar ? { gambar: resolvedGambar } : {}),
      ...(gambarBadan.length > 0 ? { gambarBadan } : {}),
    });
  };

  return (
    <div
      id="berita-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-blue-100" />
            <h3 className="text-base font-bold">
              {initialData
                ? 'Edit Artikel / Berita'
                : 'Tambah Artikel / Berita'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto"
        >
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Judul Artikel / Berita
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Jadwal Pelaksanaan Uji Kompetensi Kejuruan..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kategori
              </label>
              <select
                value={kategori}
                onChange={(e) =>
                  setKategori(e.target.value as BeritaItem['kategori'])
                }
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="Pengumuman">Pengumuman</option>
                <option value="Akademik">Akademik</option>
                <option value="Kegiatan">Kegiatan</option>
                <option value="Prestasi">Prestasi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Terbit
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                placeholder="07 Desember 2026"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Penulis / Sumber
              </label>
              <input
                type="text"
                required
                maxLength={128}
                value={penulis}
                onChange={(e) => setPenulis(e.target.value)}
                placeholder="Waka Kurikulum"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>

          {/* Upload Gambar / Link URL Gambar Terkait Artikel */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Gambar Artikel / Kegiatan (Opsional)
              </label>
              {resolvedGambar && (
                <button
                  type="button"
                  onClick={() => {
                    setGambarPreview('');
                    setGambarUrlInput('');
                    setGambarError(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-[11px] font-semibold transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  Hapus Gambar
                </button>
              )}
            </div>

            {gambarError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {gambarError}
              </div>
            )}

            {resolvedGambar && (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <img
                  src={resolvedGambar}
                  alt="Pratinjau gambar artikel"
                  onError={() =>
                    setGambarError(
                      'URL gambar tidak dapat dimuat. Periksa kembali tautan gambar.'
                    )
                  }
                  className="w-full max-h-48 object-cover"
                />
              </div>
            )}

            <input
              ref={imageFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleImageFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessingImage}
                onClick={() => imageFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {isProcessingImage
                  ? 'Memproses Gambar...'
                  : 'Unggah Gambar dari Perangkat'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Atau Masukkan Link URL Gambar:
              </label>
              <input
                type="text"
                value={gambarUrlInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setGambarUrlInput(val);
                  setGambarError(null);
                  if (val.trim()) {
                    setGambarPreview(val.trim());
                  } else if (!gambarPreview.startsWith('data:')) {
                    setGambarPreview('');
                  }
                }}
                placeholder="https://... atau /assets/..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Ringkasan Singkat
            </label>
            <textarea
              rows={2}
              required
              maxLength={320}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              placeholder="Ringkasan singkat yang ditampilkan di kartu berita..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Isi Berita Lengkap
            </label>
            <textarea
              rows={5}
              required
              maxLength={4000}
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis informasi lengkap berita atau pengumuman di sini..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          {/* Galeri Gambar Dokumentasi Badan Artikel */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Galeri Gambar Dokumentasi Badan Artikel ({gambarBadan.length})
              </label>
              <input
                ref={bodyImageFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleBodyImageFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isProcessingBodyImage}
                onClick={() => bodyImageFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {isProcessingBodyImage ? 'Memproses...' : '+ Tambah Foto Dokumentasi'}
              </button>
            </div>

            {gambarBadan.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {gambarBadan.map((imgSrc, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 h-24">
                    <img src={imgSrc} alt={`Badan ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGambarBadan((prev) => prev.filter((_, i) => i !== idx))}
                      title="Hapus foto ini"
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 shadow-sm transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                Belum ada foto dokumentasi di badan artikel. Tambahkan beberapa foto kegiatan jika diperlukan.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isProcessingImage}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              Simpan Artikel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const LINK_ICON_OPTIONS: {
  id: LinkTerkaitIkon;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'auto', label: 'Otomatis', Icon: LayoutGrid },
  { id: 'building', label: 'Instansi', Icon: Building2 },
  { id: 'book', label: 'Belajar', Icon: BookOpen },
  { id: 'clipboard', label: 'Ujian / Rapor', Icon: ClipboardCheck },
  { id: 'graduation', label: 'Akademik', Icon: GraduationCap },
  { id: 'file', label: 'Dokumen', Icon: FileText },
  { id: 'users', label: 'Guru / Siswa', Icon: Users },
  { id: 'globe', label: 'Website', Icon: Globe },
  { id: 'share', label: 'Medsos', Icon: Share2 },
  { id: 'message', label: 'Kontak', Icon: MessageCircle },
  { id: 'award', label: 'Prestasi', Icon: Award },
  { id: 'link', label: 'Tautan', Icon: Link2 },
];

export function resolveLinkIconComponent(
  item: Pick<LinkTerkaitItem, 'ikon' | 'kategori' | 'url'>
): React.FC<{ className?: string }> {
  if (item.ikon && item.ikon !== 'auto') {
    const found = LINK_ICON_OPTIONS.find((opt) => opt.id === item.ikon);
    if (found) return found.Icon;
  }
  if (item.kategori === 'Pemerintah') return Building2;
  if (item.kategori === 'Internal Sekolah') return BookOpen;
  if (
    item.url.includes('wa.me') ||
    item.url.includes('whatsapp') ||
    item.url.includes('instagram') ||
    item.url.includes('youtube')
  ) {
    return Share2;
  }
  return Globe;
}

interface LinkTerkaitModalProps {
  isOpen: boolean;
  initialData: LinkTerkaitItem | null;
  onClose: () => void;
  onSave: (item: LinkTerkaitItem) => void;
}

export const LinkTerkaitModal: React.FC<LinkTerkaitModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
}) => {
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<LinkTerkaitKategori>('Pemerintah');
  const [url, setUrl] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [ikon, setIkon] = useState<LinkTerkaitIkon>('auto');
  const [ikonUrl, setIkonUrl] = useState('');
  const [ikonError, setIkonError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const iconFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialData) {
      setJudul(initialData.judul);
      setKategori(initialData.kategori);
      setUrl(initialData.url);
      setKeterangan(initialData.keterangan || '');
      setIkon(initialData.ikon || 'auto');
      setIkonUrl(initialData.ikonUrl || '');
    } else {
      setJudul('');
      setKategori('Pemerintah');
      setUrl('');
      setKeterangan('');
      setIkon('auto');
      setIkonUrl('');
    }
    setIkonError(null);
    setUrlError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleIconFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIkonError(null);

    if (!file.type.startsWith('image/')) {
      setIkonError('Pilih file gambar (PNG, JPG, WebP, atau SVG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl !== 'string') return;
      if (file.type === 'image/svg+xml' || file.size <= 40 * 1024) {
        setIkonUrl(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, size, size);
          setIkonUrl(canvas.toDataURL('image/png'));
        } else {
          setIkonUrl(dataUrl);
        }
      };
      img.onerror = () => {
        setIkonError('Gagal memproses file gambar ikon.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = url.trim();
    if (!rawUrl) {
      setUrlError('URL tujuan wajib diisi.');
      return;
    }

    const lowered = rawUrl.toLowerCase();
    if (
      lowered.startsWith('javascript:') ||
      lowered.startsWith('data:') ||
      lowered.startsWith('vbscript:')
    ) {
      setUrlError('Protokol tautan tidak diizinkan.');
      return;
    }

    const normalizedUrl =
      /^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/')
        ? rawUrl
        : `https://${rawUrl}`;

    if (/^https?:\/\//i.test(normalizedUrl)) {
      try {
        new URL(normalizedUrl);
      } catch {
        setUrlError(
          'Format URL tidak valid. Contoh: https://dapo.kemendikdasmen.go.id'
        );
        return;
      }
    }

    const cleanIkonUrl = ikonUrl.trim();

    onSave({
      id: initialData?.id ?? Date.now(),
      judul: judul.trim().slice(0, 80),
      kategori,
      url: normalizedUrl.slice(0, 512),
      keterangan: keterangan.trim().slice(0, 120),
      ikon,
      ...(cleanIkonUrl ? { ikonUrl: cleanIkonUrl } : {}),
    });
  };

  const ActivePreviewIcon = resolveLinkIconComponent({
    ikon,
    kategori,
    url: url.trim(),
  });

  return (
    <div
      id="link-terkait-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
    >
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-blue-100" />
            <h3 className="text-base font-bold">
              {initialData ? 'Edit Link Terkait' : 'Tambah Link Terkait'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Judul Tautan / Layanan
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Dapodik Kemendikdasmen"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Kategori Tautan
            </label>
            <select
              value={kategori}
              onChange={(e) =>
                setKategori(e.target.value as LinkTerkaitKategori)
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
            >
              <option value="Pemerintah">
                Layanan Pemerintah (Dapodik, e-Rapor)
              </option>
              <option value="Internal Sekolah">
                Aplikasi Belajar &amp; Ujian Internal
              </option>
              <option value="Media Sosial & Kontak">
                Media Sosial &amp; Kontak Resmi
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              URL Tujuan
            </label>
            <input
              type="text"
              required
              maxLength={512}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
            />
            {urlError && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {urlError}
              </p>
            )}
          </div>

          {/* Pilihan Ikon & Ikon Kustom */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 flex items-center justify-center overflow-hidden shrink-0">
                  {ikonUrl ? (
                    <img
                      src={ikonUrl}
                      alt="Pratinjau ikon"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ActivePreviewIcon className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Ikon Tautan
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ikonUrl
                      ? 'Menggunakan gambar ikon kustom'
                      : `Pilihan: ${
                          LINK_ICON_OPTIONS.find((o) => o.id === ikon)?.label ||
                          'Otomatis'
                        }`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={iconFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleIconFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => iconFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  <span>Unggah</span>
                </button>
                {ikonUrl && (
                  <button
                    type="button"
                    onClick={() => setIkonUrl('')}
                    className="px-2 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>

            {ikonError && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {ikonError}
              </p>
            )}

            <div className="grid grid-cols-6 gap-1.5">
              {LINK_ICON_OPTIONS.map(({ id, label, Icon }) => {
                const isSelected = !ikonUrl && ikon === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={label}
                    onClick={() => {
                      setIkonUrl('');
                      setIkon(id);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[10px] font-semibold transition-all ${
                      isSelected
                        ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate max-w-full leading-none">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Keterangan Singkat (Opsional)
            </label>
            <input
              type="text"
              maxLength={120}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: Pengolahan nilai rapor peserta didik"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              Simpan Link
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface FontSettingsModalProps {
  isOpen: boolean;
  currentSettings: PortalFontSettings;
  siteDefaultSettings: PortalFontSettings;
  hasLocalOverride: boolean;
  isAdminLoggedIn: boolean;
  onClose: () => void;
  onApplyLocal: (settings: PortalFontSettings) => void;
  onSaveSiteDefault: (settings: PortalFontSettings) => void;
  onResetToSiteDefault: () => void;
}

export const FontSettingsModal: React.FC<FontSettingsModalProps> = ({
  isOpen,
  currentSettings,
  siteDefaultSettings,
  hasLocalOverride,
  isAdminLoggedIn,
  onClose,
  onApplyLocal,
  onSaveSiteDefault,
  onResetToSiteDefault,
}) => {
  const [headingFont, setHeadingFont] = useState<FontId>(
    currentSettings.headingFont
  );
  const [bodyFont, setBodyFont] = useState<FontId>(currentSettings.bodyFont);
  const [fontScale, setFontScale] = useState<number>(currentSettings.fontScale);

  useEffect(() => {
    if (isOpen) {
      setHeadingFont(currentSettings.headingFont);
      setBodyFont(currentSettings.bodyFont);
      setFontScale(currentSettings.fontScale);
      loadAllPreviewGoogleFonts();
    }
  }, [isOpen, currentSettings]);

  if (!isOpen) return null;

  const draftSettings: PortalFontSettings = {
    headingFont,
    bodyFont,
    fontScale,
  };

  const headingMeta = getFontOption(headingFont);
  const bodyMeta = getFontOption(bodyFont);

  return (
    <div
      id="font-settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-blue-200 dark:border-slate-700 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 header-custom-gradient text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
              <Type className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">
                Pengaturan Font &amp; Ukuran Teks
              </h3>
              <p className="text-[11px] text-blue-100">
                Sesuaikan jenis huruf dan kenyamanan baca portal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pengaturan Font"
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Live Preview */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-sky-50/70 dark:from-slate-800/80 dark:to-navy-900/80 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Pratinjau Langsung • Skala {fontScale}%
              </span>
              <span className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                {headingMeta.label} / {bodyMeta.label}
              </span>
            </div>
            <h4
              className="font-bold text-navy-900 dark:text-white leading-snug"
              style={{
                fontFamily: headingMeta.cssFamily,
                fontSize: `${(18 * fontScale) / 100}px`,
              }}
            >
              Kurikulum SMKN 6 Garut — Tahun Ajaran 2026/2027
            </h4>
            <p
              className="text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed"
              style={{
                fontFamily: bodyMeta.cssFamily,
                fontSize: `${(13.5 * fontScale) / 100}px`,
              }}
            >
              Portal informasi akademik untuk memantau kalender pendidikan,
              jadwal pelajaran, data wali kelas, dan arsip dokumen kurikulum
              secara cepat.
            </p>
          </div>

          {/* Preset Pasangan Font */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-navy-900 dark:text-white">
                Pasangan Font Siap Pakai
              </label>
              <button
                type="button"
                onClick={() => {
                  setHeadingFont(siteDefaultSettings.headingFont);
                  setBodyFont(siteDefaultSettings.bodyFont);
                  setFontScale(siteDefaultSettings.fontScale);
                  if (hasLocalOverride) {
                    onResetToSiteDefault();
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Default
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FONT_PAIR_PRESETS.map((preset) => {
                const isSelected =
                  headingFont === preset.headingFont &&
                  bodyFont === preset.bodyFont;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setHeadingFont(preset.headingFont);
                      setBodyFont(preset.bodyFont);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all relative ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/90 dark:bg-sky-900/30 ring-2 ring-sky-500/25'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-sky-300 dark:hover:border-sky-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-bold text-slate-900 dark:text-white truncate"
                        style={{
                          fontFamily: getFontOption(preset.headingFont)
                            .cssFamily,
                        }}
                      >
                        {preset.name}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                      )}
                    </div>
                    <p
                      className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate"
                      style={{
                        fontFamily: getFontOption(preset.bodyFont).cssFamily,
                      }}
                    >
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pengaturan Font Terpisah (Judul & Isi) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Font Judul (Heading)
              </label>
              <select
                value={headingFont}
                onChange={(e) => setHeadingFont(e.target.value as FontId)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                style={{ fontFamily: headingMeta.cssFamily }}
              >
                {FONT_OPTIONS.map((font) => (
                  <option
                    key={`h-${font.id}`}
                    value={font.id}
                    style={{ fontFamily: font.cssFamily }}
                  >
                    {font.label} · {font.category}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {headingMeta.tagline}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Font Teks Utama (Body)
              </label>
              <select
                value={bodyFont}
                onChange={(e) => setBodyFont(e.target.value as FontId)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                style={{ fontFamily: bodyMeta.cssFamily }}
              >
                {FONT_OPTIONS.map((font) => (
                  <option
                    key={`b-${font.id}`}
                    value={font.id}
                    style={{ fontFamily: font.cssFamily }}
                  >
                    {font.label} · {font.category}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {bodyMeta.tagline}
              </p>
            </div>
          </div>

          {/* Ukuran Teks Global */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Ukuran Teks Portal
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.max(90, s - 5))}
                  disabled={fontScale <= 90}
                  aria-label="Perkecil Teks"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="min-w-[3.2rem] text-center px-2 py-1 rounded-lg bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-bold font-mono tabular-nums">
                  {fontScale}%
                </span>
                <button
                  type="button"
                  onClick={() => setFontScale((s) => Math.min(115, s + 5))}
                  disabled={fontScale >= 115}
                  aria-label="Perbesar Teks"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {FONT_SCALE_OPTIONS.map((opt) => {
                const active = fontScale === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFontScale(opt.value)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all whitespace-nowrap ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!isAdminLoggedIn && hasLocalOverride && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Sedang menggunakan preferensi font pribadi pada perangkat ini.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            {isAdminLoggedIn ? (
              <>
                <button
                  type="button"
                  onClick={() => onApplyLocal(draftSettings)}
                  className="px-4 py-2 rounded-xl border border-sky-500 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-900/30 text-xs font-bold transition-colors"
                >
                  Terapkan Lokal
                </button>
                <button
                  type="button"
                  onClick={() => onSaveSiteDefault(draftSettings)}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
                >
                  Simpan Default Situs
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onApplyLocal(draftSettings)}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                Terapkan Pengaturan Font
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface DokumenPreviewModalProps {
  isOpen: boolean;
  dokumen: DokumenItem | null;
  onClose: () => void;
  onDownloadToast?: (title: string) => void;
}

type PreviewMode = 'iframe' | 'empty' | 'unsupported';

interface ResolvedPreviewInfo {
  mode: PreviewMode;
  embedUrl: string | null;
  reason?: string;
}

const OFFICE_NON_NATIVE_EXTS = new Set([
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'odt',
  'ods',
  'odp',
  'rtf',
]);

const ARCHIVE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz']);

const extractFileExt = (url: string, ukuran?: string): string => {
  const cleanUrl = url.split('#')[0].split('?')[0].trim().toLowerCase();
  const match = cleanUrl.match(/\.([a-z0-9]{2,6})$/);
  if (match) return match[1];
  if (ukuran) {
    const parts = ukuran.split('•');
    if (parts.length > 1) {
      const extHint = parts[parts.length - 1].trim().toLowerCase();
      if (/^[a-z0-9]{2,6}$/.test(extHint)) return extHint;
    }
  }
  return '';
};

const isPrivateOrLocalHttpUrl = (rawUrl: string): boolean => {
  if (rawUrl.startsWith('/')) return true;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      parsed.origin === window.location.origin
    );
  } catch {
    return true;
  }
};

const resolveDokumenPreviewInfo = (
  rawUrl: string,
  ukuran?: string,
  blobUrl?: string | null
): ResolvedPreviewInfo => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      mode: 'empty',
      embedUrl: null,
      reason:
        'Dokumen ini belum memiliki file atau tautan URL yang dapat ditampilkan dalam pratinjau.',
    };
  }

  if (trimmed.startsWith('data:')) {
    const mimeMatch = trimmed.match(/^data:([^;,]+)/i);
    const mime = (mimeMatch?.[1] || '').toLowerCase();
    const isNativeMime =
      mime === 'application/pdf' ||
      mime.startsWith('image/') ||
      mime.startsWith('text/');

    if (!isNativeMime && mime) {
      return {
        mode: 'unsupported',
        embedUrl: null,
        reason:
          'Format dokumen ini tidak mendukung pratinjau langsung di browser. Silakan unduh dokumen untuk membukanya.',
      };
    }

    return {
      mode: 'iframe',
      embedUrl: blobUrl || trimmed,
    };
  }

  // Google Drive file link -> /preview
  const driveFileMatch = trimmed.match(
    /https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i
  );
  if (driveFileMatch?.[1]) {
    return {
      mode: 'iframe',
      embedUrl: `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`,
    };
  }

  const driveOpenMatch = trimmed.match(
    /https?:\/\/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i
  );
  if (driveOpenMatch?.[1]) {
    return {
      mode: 'iframe',
      embedUrl: `https://drive.google.com/file/d/${driveOpenMatch[1]}/preview`,
    };
  }

  // Google Docs / Sheets / Slides -> /preview
  const googleDocsMatch = trimmed.match(
    /https?:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/i
  );
  if (googleDocsMatch?.[1] && googleDocsMatch?.[2]) {
    return {
      mode: 'iframe',
      embedUrl: `https://docs.google.com/${googleDocsMatch[1].toLowerCase()}/d/${googleDocsMatch[2]}/preview`,
    };
  }

  const ext = extractFileExt(trimmed, ukuran);
  if (ARCHIVE_EXTS.has(ext)) {
    return {
      mode: 'unsupported',
      embedUrl: null,
      reason:
        'File arsip terkompresi tidak dapat ditampilkan di dalam iframe. Silakan unduh dokumen terlebih dahulu.',
    };
  }

  if (OFFICE_NON_NATIVE_EXTS.has(ext)) {
    if (!isPrivateOrLocalHttpUrl(trimmed) && /^https:\/\//i.test(trimmed)) {
      return {
        mode: 'iframe',
        embedUrl: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
          trimmed
        )}`,
      };
    }
    return {
      mode: 'unsupported',
      embedUrl: null,
      reason:
        'File dokumen Office lokal (.doc/.docx/.xls/.xlsx/.ppt/.pptx) tidak dapat dirender langsung di dalam iframe browser. Silakan gunakan tombol Unduh untuk membukanya.',
    };
  }

  return {
    mode: 'iframe',
    embedUrl: trimmed,
  };
};

export const DokumenPreviewModal: React.FC<DokumenPreviewModalProps> = ({
  isOpen,
  dokumen,
  onClose,
  onDownloadToast,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isFrameLoading, setIsFrameLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !dokumen?.url || !dokumen.url.startsWith('data:')) {
      setBlobUrl(null);
      return;
    }

    let activeUrl: string | null = null;
    try {
      const [header, base64OrEncoded] = dokumen.url.split(',');
      if (header && base64OrEncoded !== undefined) {
        const mimeMatch = header.match(/data:([^;]+)/i);
        const mime = mimeMatch?.[1] || 'application/octet-stream';
        const isBase64 = /;base64/i.test(header);
        let bytes: Uint8Array;
        if (isBase64) {
          const binary = atob(base64OrEncoded);
          bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i += 1) {
            bytes[i] = binary.charCodeAt(i);
          }
        } else {
          const decoded = decodeURIComponent(base64OrEncoded);
          bytes = new TextEncoder().encode(decoded);
        }
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime });
        activeUrl = URL.createObjectURL(blob);
        setBlobUrl(activeUrl);
      } else {
        setBlobUrl(null);
      }
    } catch {
      setBlobUrl(null);
    }

    return () => {
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [isOpen, dokumen?.url]);

  const previewInfo = dokumen
    ? resolveDokumenPreviewInfo(dokumen.url, dokumen.ukuran, blobUrl)
    : { mode: 'empty' as PreviewMode, embedUrl: null };

  useEffect(() => {
    if (isOpen && previewInfo.mode === 'iframe' && previewInfo.embedUrl) {
      setIsFrameLoading(true);
    } else {
      setIsFrameLoading(false);
    }
  }, [isOpen, previewInfo.mode, previewInfo.embedUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !dokumen) return null;

  const hasUrl = Boolean(dokumen.url && dokumen.url.trim());
  const externalHref =
    dokumen.url.startsWith('data:') && blobUrl ? blobUrl : dokumen.url;

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl w-full max-w-5xl h-[88vh] max-h-[900px] shadow-2xl overflow-hidden flex flex-col animate-fade-in">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white truncate">
                {dokumen.judul}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="px-2 py-0.5 rounded-md font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  {dokumen.kategori}
                </span>
                <span>{dokumen.tanggal}</span>
                <span>•</span>
                <span>{dokumen.ukuran}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasUrl && externalHref && (
              <a
                href={externalHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Buka di Tab Baru"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Buka Tab Baru</span>
              </a>
            )}
            {hasUrl ? (
              <a
                href={dokumen.url}
                target={dokumen.url.startsWith('data:') ? undefined : '_blank'}
                rel={
                  dokumen.url.startsWith('data:')
                    ? undefined
                    : 'noopener noreferrer'
                }
                download={
                  dokumen.url.startsWith('/uploads/') ||
                  dokumen.url.startsWith('data:')
                    ? `${dokumen.judul || 'dokumen'}`
                    : undefined
                }
                onClick={() => onDownloadToast?.(dokumen.judul)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                title="Unduh Dokumen"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onDownloadToast?.(dokumen.judul)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                title="Unduh Dokumen"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Preview"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="relative flex-1 bg-slate-100 dark:bg-slate-950 overflow-hidden">
          {previewInfo.mode === 'iframe' && previewInfo.embedUrl ? (
            <>
              {isFrameLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-slate-100/90 dark:bg-slate-950/90">
                  <Loader2 className="w-7 h-7 animate-spin text-sky-600 dark:text-sky-400" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Memuat pratinjau dokumen...
                  </p>
                </div>
              )}
              <iframe
                key={previewInfo.embedUrl}
                src={previewInfo.embedUrl}
                title={`Preview ${dokumen.judul}`}
                className="w-full h-full border-0 bg-white dark:bg-slate-950"
                onLoad={() => setIsFrameLoading(false)}
                onError={() => setIsFrameLoading(false)}
                allowFullScreen
              />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mb-4">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-navy-900 dark:text-white mb-1.5">
                {previewInfo.mode === 'empty'
                  ? 'Pratinjau Belum Tersedia'
                  : 'Format Tidak Mendukung Pratinjau Iframe'}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mb-5 leading-relaxed">
                {previewInfo.reason}
              </p>
              {hasUrl && (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={dokumen.url}
                    target={
                      dokumen.url.startsWith('data:') ? undefined : '_blank'
                    }
                    rel={
                      dokumen.url.startsWith('data:')
                        ? undefined
                        : 'noopener noreferrer'
                    }
                    download={
                      dokumen.url.startsWith('/uploads/') ||
                      dokumen.url.startsWith('data:')
                        ? `${dokumen.judul || 'dokumen'}`
                        : undefined
                    }
                    onClick={() => onDownloadToast?.(dokumen.judul)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Dokumen
                  </a>
                  {externalHref && (
                    <a
                      href={externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Buka Tautan
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

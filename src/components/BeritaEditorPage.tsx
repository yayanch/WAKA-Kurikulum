import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Save,
  Trash2,
  Upload,
  Image as ImageIcon,
  Calendar,
  User,
  Newspaper,
  Tag,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { BeritaItem } from '../data/defaultData';

interface BeritaEditorPageProps {
  initialData: BeritaItem | null;
  onCancel: () => void;
  onSave: (item: BeritaItem) => void;
  onDelete?: (id: number) => void;
}

export const BeritaEditorPage: React.FC<BeritaEditorPageProps> = ({
  initialData,
  onCancel,
  onSave,
  onDelete,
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
  const [gambarBadan, setGambarBadan] = useState<string[]>([]);
  const [gambarError, setGambarError] = useState<string | null>(null);
  const [isProcessingCover, setIsProcessingCover] = useState(false);
  const [isProcessingBodyImage, setIsProcessingBodyImage] = useState(false);

  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const bodyImageFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGambarError(null);
    setIsProcessingCover(false);
    setIsProcessingBodyImage(false);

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
  }, [initialData]);

  // Handle Cover Image Upload
  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setGambarError('Pilih file gambar sampul yang valid (.png, .jpg, .webp).');
      e.target.value = '';
      return;
    }

    setGambarError(null);
    setIsProcessingCover(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result !== 'string') {
        setIsProcessingCover(false);
        return;
      }

      if (file.type === 'image/svg+xml') {
        setGambarPreview(result);
        setGambarUrlInput('');
        setIsProcessingCover(false);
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
          setIsProcessingCover(false);
        }
      };
      img.onerror = () => {
        setGambarError('Gagal memuat file gambar sampul yang dipilih.');
        setIsProcessingCover(false);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Handle Body Images Upload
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

  const resolvedGambar = (gambarUrlInput.trim() || gambarPreview).trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) return;

    const cleanRingkasan = ringkasan.trim() || isi.trim().slice(0, 160);
    onSave({
      id: initialData ? initialData.id : Date.now(),
      judul: judul.trim().slice(0, 200),
      kategori,
      tanggal: tanggal.trim().slice(0, 64),
      penulis: penulis.trim().slice(0, 128) || 'Admin Kurikulum',
      ringkasan: cleanRingkasan.slice(0, 320),
      isi: isi.trim().slice(0, 5000),
      ...(resolvedGambar ? { gambar: resolvedGambar } : {}),
      ...(gambarBadan.length > 0 ? { gambarBadan } : {}),
    });
  };

  return (
    <div id="berita-editor-fullpage" className="space-y-6">
      {/* Top Navigation & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white/70 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs sm:text-sm font-bold text-navy-900 dark:text-white shadow-sm transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            Kembali
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-sky-600 text-white">
                MODE ADMIN
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white">
                {initialData ? 'Edit Artikel / Berita' : 'Tulis Artikel / Berita Baru'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              Halaman penuh editor publikasi informasi dan dokumentasi akademik kurikulum
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isProcessingCover || isProcessingBodyImage}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {initialData ? 'Perbarui Artikel' : 'Terbitkan Artikel'}
          </button>
        </div>
      </div>

      {/* Editor Form Card */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Judul & Informasi Penulis */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Judul Artikel / Berita <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Jadwal Pelaksanaan Uji Kompetensi Kejuruan (UKK) & Sertifikasi LSP-P1..."
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-base sm:text-lg font-bold text-navy-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-sky-600" />
                Kategori Artikel
              </label>
              <select
                value={kategori}
                onChange={(e) =>
                  setKategori(e.target.value as BeritaItem['kategori'])
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="Pengumuman">Pengumuman</option>
                <option value="Akademik">Akademik</option>
                <option value="Kegiatan">Kegiatan</option>
                <option value="Prestasi">Prestasi</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                Tanggal Publikasi
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                placeholder="Contoh: 08 Desember 2026"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-sky-600" />
                Penulis / Sumber Berita
              </label>
              <input
                type="text"
                required
                maxLength={128}
                value={penulis}
                onChange={(e) => setPenulis(e.target.value)}
                placeholder="Contoh: Waka Kurikulum SMKN 6 Garut"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Gambar Sampul (Cover Image) */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Gambar Sampul Artikel (Cover Banner)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gambar utama yang tampil di kartu Beranda, daftar berita, dan bagian atas halaman penuh artikel
              </p>
            </div>

            {resolvedGambar && (
              <button
                type="button"
                onClick={() => {
                  setGambarPreview('');
                  setGambarUrlInput('');
                  setGambarError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Sampul
              </button>
            )}
          </div>

          {gambarError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{gambarError}</span>
            </div>
          )}

          {resolvedGambar && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 max-h-72 w-full relative">
              <img
                src={resolvedGambar}
                alt="Pratinjau Sampul"
                onError={() =>
                  setGambarError('URL gambar tidak dapat dimuat. Periksa kembali tautan.')
                }
                className="w-full h-72 object-cover"
              />
              <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/60 text-white text-xs font-bold backdrop-blur-sm">
                Pratinjau Sampul Aktif
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-navy-900 dark:text-white">
                  Unggah dari Perangkat
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Pilih file foto dari laptop atau ponsel Anda (.png, .jpg, .webp)
                </p>
              </div>
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleCoverFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isProcessingCover}
                onClick={() => coverFileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {isProcessingCover ? 'Memproses Gambar...' : 'Pilih File Gambar Sampul'}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-navy-900 dark:text-white">
                  Atau Gunakan Tautan URL Gambar
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tempel tautan gambar eksternal yang dapat diakses publik
                </p>
              </div>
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
        </div>

        {/* Card 3: Ringkasan & Isi Artikel Lengkap */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Ringkasan Singkat (Lead Paragraph)
            </label>
            <textarea
              rows={2}
              required
              maxLength={320}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              placeholder="Tuliskan 1-2 kalimat ringkasan penting artikel yang ditampilkan di kartu pengantar..."
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-sm focus:ring-2 focus:ring-sky-500 outline-none resize-none leading-relaxed"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Maksimal 320 karakter ({ringkasan.length}/320).
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Isi Artikel Lengkap <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={14}
              required
              maxLength={5000}
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tuliskan isi lengkap artikel kegiatan atau pengumuman akademik kurikulum di sini... Gunakan enter untuk paragraf baru."
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-sm sm:text-base leading-relaxed focus:ring-2 focus:ring-sky-500 outline-none font-sans"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Maksimal 5000 karakter ({isi.length}/5000). Paragraf akan otomatis tersusun dengan rapi.
            </p>
          </div>
        </div>

        {/* Card 4: Galeri Foto Dokumentasi Badan Artikel */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Galeri Foto Dokumentasi Badan Artikel ({gambarBadan.length} Foto)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unggah foto dokumentasi kegiatan dari perangkat untuk ditampilkan di badan artikel
              </p>
            </div>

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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              {isProcessingBodyImage ? 'Memproses Foto...' : '+ Tambah Foto Dokumentasi'}
            </button>
          </div>

          {gambarBadan.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
              {gambarBadan.map((imgSrc, idx) => (
                <div
                  key={idx}
                  className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 h-32 sm:h-40 shadow-sm"
                >
                  <img
                    src={imgSrc}
                    alt={`Dokumentasi ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold">
                    Foto {idx + 1}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setGambarBadan((prev) => prev.filter((_, i) => i !== idx))
                    }
                    title="Hapus foto ini"
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 shadow-sm transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                Belum ada foto dokumentasi di badan artikel
              </p>
              <p>
                Klik tombol &quot;+ Tambah Foto Dokumentasi&quot; untuk menyisipkan foto dokumentasi kegiatan.
              </p>
            </div>
          )}
        </div>

        {/* Bottom Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div>
            {initialData && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Apakah Anda yakin ingin menghapus artikel ini?')) {
                    onDelete(initialData.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-bold border border-rose-200 dark:border-rose-900 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Hapus Artikel Ini
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isProcessingCover || isProcessingBodyImage}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {initialData ? 'Simpan Perubahan Artikel' : 'Publikasikan Artikel Sekarang'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

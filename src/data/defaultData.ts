export type TabId =
  | 'beranda'
  | 'kalender'
  | 'jadwal'
  | 'staff'
  | 'nilai'
  | 'dokumen'
  | 'walikelas'
  | 'berita'
  | 'lainnya'
  | 'visitorlog';

export interface KalenderItem {
  tanggal: string;
  semester: 'Ganjil' | 'Genap';
  agenda: string;
  kategori: 'KBM' | 'Penilaian' | 'Rapor' | 'Libur';
  keterangan: string;
}

export interface JadwalItem {
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  jam: string;
  kelas: string;
  mapel: string;
  guru: string;
  ruang: string;
}

export interface StaffItem {
  kode: string;
  nama: string;
  nip: string;
  mapel: string;
  jabatan: string;
  rombel: string;
}

export interface DokumenItem {
  kode: string;
  judul: string;
  kategori: 'Kurikulum' | 'SK & Regulasi' | 'Perangkat Ajar' | 'Asesmen';
  tanggal: string;
  ukuran: string;
  url: string;
}

export interface WaliKelasItem {
  kelas: string;
  tingkat: 'X' | 'XI' | 'XII';
  nama: string;
  nip: string;
  siswa: number;
  kontak: string;
  statusRapor: 'Terverifikasi' | 'Proses Input';
}

export interface DriveFileItem {
  id?: string;
  name: string;
  type: string;
  size: string;
  updated: string;
  webViewLink?: string;
  webContentLink?: string;
  mimeType?: string;
  isManualLink?: boolean;
  isHidden?: boolean;
}

export interface DriveFolderItem {
  id: number;
  judul: string;
  jenis: string;
  tahun: string;
  semester: 'Ganjil' | 'Genap';
  kelas: string;
  url: string;
  keterangan: string;
  files: DriveFileItem[];
  isProtected?: boolean;
}

export interface BeritaItem {
  id: number;
  judul: string;
  kategori: 'Pengumuman' | 'Akademik' | 'Prestasi' | 'Kegiatan';
  tanggal: string;
  penulis: string;
  ringkasan: string;
  isi: string;
  gambar?: string;
  gambarBadan?: string[];
}

export type LinkTerkaitKategori =
  | 'Pemerintah'
  | 'Internal Sekolah'
  | 'Media Sosial & Kontak';

export type LinkTerkaitIkon =
  | 'auto'
  | 'globe'
  | 'building'
  | 'book'
  | 'clipboard'
  | 'graduation'
  | 'file'
  | 'users'
  | 'share'
  | 'message'
  | 'award'
  | 'link';

export interface LinkTerkaitItem {
  id: number;
  judul: string;
  kategori: LinkTerkaitKategori;
  url: string;
  keterangan: string;
  ikon?: LinkTerkaitIkon;
  ikonUrl?: string;
}

export interface VisitorLogItem {
  id: string;
  timestamp: string;
  path: string;
  tabId: string;
  userAgent: string;
  ipMask: string;
  deviceType: string;
  ipAddress: string;
  userStatus: 'Admin' | 'Guru' | 'Anonim';
}

export const STORAGE_KEYS = {
  KALENDER: 'smkn6garut_kalender_akademik_v1',
  KALENDER_SOURCE: 'smkn6garut_kalender_source_v1',
  JADWAL: 'smkn6garut_jadwal_pelajaran_v1',
  JADWAL_SOURCE: 'smkn6garut_jadwal_source_v1',
  STAFF: 'smkn6garut_staff_pengajar_v1',
  STAFF_SOURCE: 'smkn6garut_staff_source_v1',
  DOKUMEN: 'smkn6garut_dokumen_kurikulum_v1',
  WALIKELAS: 'smkn6garut_wali_kelas_v1',
  WALIKELAS_SOURCE: 'smkn6garut_wali_kelas_source_v1',
  DRIVE: 'smkn6garut_hasil_ujian_drive_v5',
  LAINNYA: 'smkn6garut_lainnya_drive_v1',
  BERITA: 'smkn6garut_berita_kurikulum_v1',
  LINKS: 'smkn6garut_link_terkait_v1',
  ADMIN: 'smkn6garut_admin_logged_in_v1',
  THEME: 'smkn6garut_theme_v1',
  VISITOR_LOG: 'smkn6garut_visitor_log_v1',
};

export const DEFAULT_SOURCE_LABEL =
  'Data Standar Kurikulum (Dapat diunggah dari Excel atau diedit manual)';

export const defaultKalenderAkademikData: KalenderItem[] = [
  {
    tanggal: '13 - 15 Juli 2026',
    semester: 'Ganjil',
    agenda: 'Masa Pengenalan Lingkungan Sekolah (MPLS) & Matrikulasi',
    kategori: 'KBM',
    keterangan: 'Seluruh Peserta Didik Baru Kelas X (TJKT, TKR, TSM, RPL)',
  },
  {
    tanggal: '20 Juli 2026',
    semester: 'Ganjil',
    agenda: 'Hari Pertama Efektif Kegiatan Belajar Mengajar',
    kategori: 'KBM',
    keterangan: 'Kelas X, XI, dan XII Semua Konsentrasi Keahlian',
  },
  {
    tanggal: '21 - 26 Sept 2026',
    semester: 'Ganjil',
    agenda: 'Sumatif Tengah Semester (STS) Ganjil',
    kategori: 'Penilaian',
    keterangan: 'Berbasis CBT & Praktik Bengkel/Laboratorium',
  },
  {
    tanggal: '07 - 12 Des 2026',
    semester: 'Ganjil',
    agenda: 'Sumatif Akhir Semester (SAS) & Uji Kompetensi',
    kategori: 'Penilaian',
    keterangan: 'Jadwal Terpadu Waka Kurikulum SMKN 6 Garut',
  },
  {
    tanggal: '14 - 17 Des 2026',
    semester: 'Ganjil',
    agenda: 'Pekan Remedial, Pengolahan Nilai & Rapat Pleno',
    kategori: 'Rapor',
    keterangan: 'Verifikasi Nilai Akhir & Ketuntasan KKTP',
  },
  {
    tanggal: '19 Desember 2026',
    semester: 'Ganjil',
    agenda: 'Pembagian Rapor Semester Ganjil TA 2026/2027',
    kategori: 'Rapor',
    keterangan: 'Dihadiri Orang Tua / Wali Peserta Didik',
  },
  {
    tanggal: '21 Des 2026 - 03 Jan 2027',
    semester: 'Ganjil',
    agenda: 'Libur Akhir Semester Ganjil',
    kategori: 'Libur',
    keterangan: 'Libur Akademik & Tahun Baru',
  },
  {
    tanggal: '04 Januari 2027',
    semester: 'Genap',
    agenda: 'Awal Masuk Semester Genap & Pembekalan PKL',
    kategori: 'KBM',
    keterangan: 'Seluruh Tingkat & Peserta PKL Kelas XI',
  },
  {
    tanggal: '08 - 13 Mar 2027',
    semester: 'Genap',
    agenda: 'Sumatif Tengah Semester (STS) Genap & Try Out UKK',
    kategori: 'Penilaian',
    keterangan: 'Persiapan Sertifikasi LSP-P1 Kelas XII',
  },
  {
    tanggal: '12 - 17 Apr 2027',
    semester: 'Genap',
    agenda: 'Uji Kompetensi Kejuruan (UKK) Utama Kelas XII',
    kategori: 'Penilaian',
    keterangan: 'Penguji Eksternal DUDI & Asesor LSP',
  },
  {
    tanggal: '07 - 12 Juni 2027',
    semester: 'Genap',
    agenda: 'Sumatif Akhir Tahun (SAT) Kenaikan Kelas',
    kategori: 'Penilaian',
    keterangan: 'Kelas X dan XI Semua Rombel',
  },
  {
    tanggal: '19 Juni 2027',
    semester: 'Genap',
    agenda: 'Pembagian Rapor Kenaikan Kelas & Libur Akhir Tahun',
    kategori: 'Rapor',
    keterangan: 'Penutupan Tahun Ajaran 2026/2027',
  },
];

export const defaultJadwalPelajaranData: JadwalItem[] = [
  {
    hari: 'Senin',
    jam: '1 - 3 (07.15 - 09.30)',
    kelas: 'XI TKJ 1',
    mapel: 'Administrasi Sistem Jaringan',
    guru: 'Budi Santoso, S.Kom.',
    ruang: 'Lab. Jaringan 1',
  },
  {
    hari: 'Senin',
    jam: '4 - 6 (09.45 - 12.00)',
    kelas: 'XII TKJ 1',
    mapel: 'Teknologi Layanan Jaringan',
    guru: 'Rizky Pratama, S.T.',
    ruang: 'Lab. Server & Cloud',
  },
  {
    hari: 'Selasa',
    jam: '1 - 4 (07.00 - 10.00)',
    kelas: 'X TJKT 1',
    mapel: 'Dasar-Dasar Teknik Jaringan',
    guru: 'Hendra Wijaya, S.Kom.',
    ruang: 'Lab. Dasar TJKT',
  },
  {
    hari: 'Selasa',
    jam: '5 - 8 (10.15 - 13.15)',
    kelas: 'XI TKJ 2',
    mapel: 'Matematika Terapan',
    guru: 'Siti Aminah, S.Pd., M.Pd.',
    ruang: 'R. Teori 12',
  },
  {
    hari: 'Rabu',
    jam: '1 - 4 (07.00 - 10.00)',
    kelas: 'XII TKJ 1',
    mapel: 'Projek Kreatif & Kewirausahaan',
    guru: 'Drs. H. Ahmad Fauzi, M.Pd.',
    ruang: 'Workshop RPL/TKJ',
  },
  {
    hari: 'Kamis',
    jam: '1 - 3 (07.00 - 09.15)',
    kelas: 'XI TKJ 1',
    mapel: 'Bahasa Inggris Teknis',
    guru: 'Dra. Ratna Dewi',
    ruang: 'R. Bahasa',
  },
  {
    hari: 'Jumat',
    jam: '2 - 5 (08.00 - 11.00)',
    kelas: 'X TJKT 1',
    mapel: 'Informatika & Pemrograman',
    guru: 'Fauzan Hakim, S.Kom., M.T.',
    ruang: 'Lab. Komputer 2',
  },
];

export const defaultStaffPengajarData: StaffItem[] = [
  {
    kode: 'GR-01',
    nama: 'Drs. H. Ahmad Fauzi, M.Pd.',
    nip: '19720415 199802 1 003',
    mapel: 'Projek Kreatif & Kewirausahaan',
    jabatan: 'Waka Bidang Kurikulum',
    rombel: 'XII TKJ, TKR, RPL',
  },
  {
    kode: 'GR-02',
    nama: 'Budi Santoso, S.Kom.',
    nip: '19850812 201001 1 014',
    mapel: 'Administrasi Sistem Jaringan',
    jabatan: 'Ketua Kompetensi Keahlian TJKT',
    rombel: 'XI & XII TKJ',
  },
  {
    kode: 'GR-03',
    nama: 'Rizky Pratama, S.T.',
    nip: '19900321 201903 1 008',
    mapel: 'Teknologi Layanan Jaringan',
    jabatan: 'Wali Kelas XII TKJ 1',
    rombel: 'XI & XII TKJ',
  },
  {
    kode: 'GR-04',
    nama: 'Siti Aminah, S.Pd., M.Pd.',
    nip: '19831105 200902 2 006',
    mapel: 'Matematika Terapan',
    jabatan: 'Wali Kelas XI TKJ 1',
    rombel: 'X & XI TJKT/TKJ',
  },
  {
    kode: 'GR-05',
    nama: 'Hendra Wijaya, S.Kom.',
    nip: '19920718 202012 1 005',
    mapel: 'Informatika & Dasar Program Keahlian',
    jabatan: 'Wali Kelas X TJKT 2',
    rombel: 'X TJKT 1 & 2',
  },
  {
    kode: 'GR-06',
    nama: 'Dra. Ratna Dewi',
    nip: '19760928 200501 2 009',
    mapel: 'Bahasa Inggris Teknis',
    jabatan: 'Wali Kelas XI TKJ 2',
    rombel: 'XI & XII TKJ',
  },
  {
    kode: 'GR-07',
    nama: 'Asep Saepulloh, S.T.',
    nip: '19840519 201101 1 007',
    mapel: 'Teknik Kendaraan Ringan & Sepeda Motor',
    jabatan: 'Wali Kelas XI TKR 1',
    rombel: 'XI & XII TKR/TSM',
  },
  {
    kode: 'GR-08',
    nama: 'Fauzan Hakim, S.Kom., M.T.',
    nip: '19881203 201504 1 002',
    mapel: 'Rekayasa Perangkat Lunak & Cloud',
    jabatan: 'Wali Kelas XII RPL 1',
    rombel: 'XII RPL 1 & TKJ 2',
  },
];

export const defaultDokumenKurikulumData: DokumenItem[] = [
  {
    kode: 'KSP-2026',
    judul: 'Kurikulum Satuan Pendidikan (KSP) SMKN 6 Garut TA 2026/2027',
    kategori: 'Kurikulum',
    tanggal: '10 Juli 2026',
    ukuran: '4.2 MB • PDF',
    url: '',
  },
  {
    kode: 'SK-KBM-01',
    judul: 'SK Pembagian Tugas Mengajar & Wali Kelas Semester Ganjil',
    kategori: 'SK & Regulasi',
    tanggal: '15 Juli 2026',
    ukuran: '1.8 MB • PDF',
    url: '',
  },
  {
    kode: 'CP-ATP-TJKT',
    judul: 'Capaian Pembelajaran (CP) & ATP Konsentrasi Keahlian TJKT',
    kategori: 'Perangkat Ajar',
    tanggal: '18 Juli 2026',
    ukuran: '2.5 MB • DOCX/PDF',
    url: '',
  },
  {
    kode: 'MODUL-P5',
    judul: 'Panduan Projek Penguatan Profil Pelajar Pancasila (P5) Kebekerjaan',
    kategori: 'Perangkat Ajar',
    tanggal: '22 Juli 2026',
    ukuran: '3.1 MB • PDF',
    url: '',
  },
  {
    kode: 'SOP-ASESMEN',
    judul: 'Pedoman Penilaian Sumatif, KKTP, dan Pengolahan e-Rapor SMK',
    kategori: 'Asesmen',
    tanggal: '05 Sept 2026',
    ukuran: '1.4 MB • PDF',
    url: '',
  },
  {
    kode: 'POS-UKK',
    judul: 'Prosedur Operasional Standar (POS) Uji Kompetensi Keahlian',
    kategori: 'Asesmen',
    tanggal: '12 Okt 2026',
    ukuran: '2.1 MB • PDF',
    url: '',
  },
];

export const defaultWaliKelasData: WaliKelasItem[] = [
  {
    kelas: 'X TJKT 1',
    tingkat: 'X',
    nama: 'Dian Purnama Sari, S.Pd.',
    nip: '19940214 202221 2 011',
    siswa: 36,
    kontak: '0812-2345-6701',
    statusRapor: 'Terverifikasi',
  },
  {
    kelas: 'X TJKT 2',
    tingkat: 'X',
    nama: 'Hendra Wijaya, S.Kom.',
    nip: '19920718 202012 1 005',
    siswa: 35,
    kontak: '0812-2345-6702',
    statusRapor: 'Proses Input',
  },
  {
    kelas: 'XI TKJ 1',
    tingkat: 'XI',
    nama: 'Siti Aminah, S.Pd., M.Pd.',
    nip: '19831105 200902 2 006',
    siswa: 34,
    kontak: '0812-2345-6703',
    statusRapor: 'Terverifikasi',
  },
  {
    kelas: 'XI TKJ 2',
    tingkat: 'XI',
    nama: 'Dra. Ratna Dewi',
    nip: '19760928 200501 2 009',
    siswa: 34,
    kontak: '0812-2345-6704',
    statusRapor: 'Proses Input',
  },
  {
    kelas: 'XI TKR 1',
    tingkat: 'XI',
    nama: 'Asep Saepulloh, S.T.',
    nip: '19840519 201101 1 007',
    siswa: 35,
    kontak: '0812-2345-6707',
    statusRapor: 'Terverifikasi',
  },
  {
    kelas: 'XII TKJ 1',
    tingkat: 'XII',
    nama: 'Rizky Pratama, S.T.',
    nip: '19900321 201903 1 008',
    siswa: 32,
    kontak: '0812-2345-6705',
    statusRapor: 'Terverifikasi',
  },
  {
    kelas: 'XII TKJ 2',
    tingkat: 'XII',
    nama: 'Budi Santoso, S.Kom.',
    nip: '19850812 201001 1 014',
    siswa: 33,
    kontak: '0812-2345-6706',
    statusRapor: 'Terverifikasi',
  },
  {
    kelas: 'XII RPL 1',
    tingkat: 'XII',
    nama: 'Fauzan Hakim, S.Kom., M.T.',
    nip: '19881203 201504 1 002',
    siswa: 31,
    kontak: '0812-2345-6708',
    statusRapor: 'Terverifikasi',
  },
];

export const defaultDriveFolders: DriveFolderItem[] = [
  {
    id: 101,
    judul: 'Hasil Sumatif Akhir Semester (SAS) Ganjil - Kelas X',
    jenis: 'SAS',
    tahun: 'TA 2026/2027',
    semester: 'Ganjil',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_SAS_Ganjil_Kelas_X',
    keterangan:
      'Rekapitulasi nilai akhir teori, praktik kejuruan, dan daftar peserta remedial Kelas X.',
    files: [
      {
        name: 'Rekap_Nilai_SAS_Kelas_X_Rombel_1_2.xlsx',
        type: 'Spreadsheet',
        size: '420 KB',
        updated: '05 Des 2026',
      },
      {
        name: 'Rekap_Nilai_SAS_Kelas_X_Rombel_3_4.xlsx',
        type: 'Spreadsheet',
        size: '510 KB',
        updated: '05 Des 2026',
      },
      {
        name: 'Daftar_Peserta_Remedial_Kelas_X.pdf',
        type: 'PDF',
        size: '290 KB',
        updated: '06 Des 2026',
      },
    ],
  },
  {
    id: 103,
    judul: 'Hasil Sumatif Akhir Semester (SAS) Ganjil - Kelas XII',
    jenis: 'SAS',
    tahun: 'TA 2026/2027',
    semester: 'Ganjil',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_SAS_Ganjil_Kelas_XII',
    keterangan:
      'Dokumentasi nilai akhir semester, evaluasi proyek, dan rekapitulasi ketuntasan Kelas XII.',
    files: [
      {
        name: 'Rekap_Nilai_SAS_Kelas_XII_Lengkap.xlsx',
        type: 'Spreadsheet',
        size: '465 KB',
        updated: '06 Des 2026',
      },
      {
        name: 'Rubrik_Penilaian_Proyek_Kelas_XII.pdf',
        type: 'PDF',
        size: '310 KB',
        updated: '06 Des 2026',
      },
    ],
  },
  {
    id: 104,
    judul: 'Hasil Sumatif Tengah Semester (STS) Ganjil',
    jenis: 'STS',
    tahun: 'TA 2026/2027',
    semester: 'Ganjil',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_STS_Ganjil_All',
    keterangan:
      'Laporan capaian nilai tengah semester berbasis CBT dan evaluasi praktikum awal semester ganjil.',
    files: [
      {
        name: 'Rekap_STS_Ganjil_Kelas_X.xlsx',
        type: 'Spreadsheet',
        size: '720 KB',
        updated: '28 Sept 2026',
      },
      {
        name: 'Rekap_STS_Ganjil_Kelas_XI.xlsx',
        type: 'Spreadsheet',
        size: '695 KB',
        updated: '28 Sept 2026',
      },
      {
        name: 'Rekap_STS_Ganjil_Kelas_XII.xlsx',
        type: 'Spreadsheet',
        size: '680 KB',
        updated: '28 Sept 2026',
      },
    ],
  },
  {
    id: 105,
    judul: 'Hasil Uji Kompetensi Keahlian (UKK) & Sertifikasi LSP-P1',
    jenis: 'UKK',
    tahun: 'TA 2025/2026',
    semester: 'Genap',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_UKK_LSP_XII',
    keterangan:
      'Berita acara kelulusan uji kompetensi keahlian bersama penguji eksternal DUDI dan asesor LSP-P1.',
    files: [
      {
        name: 'SK_Kelulusan_UKK_SMKN6_Garut.pdf',
        type: 'PDF',
        size: '890 KB',
        updated: '22 Apr 2026',
      },
      {
        name: 'Rekap_Nilai_Asesor_DUDI_Kelas_XII.xlsx',
        type: 'Spreadsheet',
        size: '530 KB',
        updated: '22 Apr 2026',
      },
    ],
  },
  {
    id: 106,
    judul: 'Hasil Tes Kemampuan Akademik (TKA) & ABM Kelas XII',
    jenis: 'TKA',
    tahun: 'TA 2026/2027',
    semester: 'Ganjil',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_TKA_ABM_XII',
    keterangan:
      'Hasil pemetaan potensi akademik, literasi-numerasi TKA, serta kesiapan studi lanjut/kebekerjaan peserta didik.',
    files: [
      {
        name: 'Hasil_Skor_TKA_Kelas_XII_Semua_Rombel.xlsx',
        type: 'Spreadsheet',
        size: '640 KB',
        updated: '18 Nov 2026',
      },
      {
        name: 'Analisis_Capaian_TKA_SMKN6Garut.pdf',
        type: 'PDF',
        size: '410 KB',
        updated: '19 Nov 2026',
      },
    ],
  },
];

export const defaultLainnyaFolders: DriveFolderItem[] = [
  {
    id: 201,
    judul: 'Dokumentasi Kegiatan Kurikulum & Rapat Dewan Guru',
    jenis: 'Kegiatan',
    tahun: 'TA 2026/2027',
    semester: 'Ganjil',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_Lainnya_Kegiatan_2026',
    keterangan:
      'Arsip dokumentasi foto, daftar hadir, dan notula rapat koordinasi bidang kurikulum serta kegiatan akademik sekolah.',
    files: [
      {
        name: 'Notula_Rapat_Awal_Tahun_2026.pdf',
        type: 'PDF',
        size: '340 KB',
        updated: '15 Jul 2026',
      },
      {
        name: 'Rekap_Daftar_Hadir_Rapat_Kurikulum.xlsx',
        type: 'Spreadsheet',
        size: '280 KB',
        updated: '16 Jul 2026',
      },
    ],
  },
  {
    id: 202,
    judul: 'Arsip Administrasi & Program Kerja Sekolah',
    jenis: 'Administrasi',
    tahun: 'TA 2026/2027',
    semester: 'Ganjil',
    kelas: '',
    url: 'https://drive.google.com/drive/folders/1SMKN6Garut_Lainnya_Admin_2026',
    keterangan:
      'Kumpulan berkas administrasi pendukung pembelajaran, formulir akademik, dan panduan teknis kegiatan sekolah.',
    files: [
      {
        name: 'Format_Administrasi_Pendukung_KBM.docx',
        type: 'Dokumen Word',
        size: '215 KB',
        updated: '20 Agu 2026',
      },
      {
        name: 'Panduan_Teknis_Kegiatan_Sekolah.pdf',
        type: 'PDF',
        size: '520 KB',
        updated: '22 Agu 2026',
      },
    ],
  },
];

export const defaultBeritaData: BeritaItem[] = [
  {
    id: 1,
    judul: 'Pelaksanaan Sumatif Akhir Semester (SAS) Ganjil TA 2026/2027',
    kategori: 'Akademik',
    tanggal: '07 Desember 2026',
    penulis: 'Waka Kurikulum SMKN 6 Garut',
    ringkasan:
      'Ujian SAS Ganjil dilaksanakan secara terpadu berbasis CBT dan praktik bengkel/laboratorium mulai 7 hingga 12 Desember 2026.',
    isi: 'Pelaksanaan Sumatif Akhir Semester (SAS) Ganjil Tahun Ajaran 2026/2027 di SMKN 6 Garut berlangsung pada 7–12 Desember 2026 untuk seluruh tingkat Kelas X, XI, dan XII pada konsentrasi keahlian TJKT/TKJ, TKR, TSM, dan RPL. Seluruh peserta didik diwajibkan hadir 15 menit sebelum sesi dimulai dengan membawa kartu peserta ujian dan mematuhi tata tertib ruang ujian maupun bengkel praktik.',
  },
  {
    id: 2,
    judul: 'Jadwal Pengolahan Nilai e-Rapor dan Rapat Pleno Kenaikan/Ketuntasan',
    kategori: 'Pengumuman',
    tanggal: '05 Desember 2026',
    penulis: 'Tim Kurikulum & Operator Dapodik',
    ringkasan:
      'Batas akhir input nilai SAS dan verifikasi ketuntasan KKTP oleh guru mata pelajaran serta wali kelas ditetapkan hingga 17 Desember 2026.',
    isi: 'Menindaklanjuti kalender akademik semester ganjil, guru mata pelajaran dan wali kelas diharapkan menyelesaikan proses remedial, pengolahan nilai akhir, serta sinkronisasi e-Rapor sebelum Rapat Pleno Dewan Guru pada 17 Desember 2026. Pembagian rapor semester ganjil kepada orang tua/wali peserta didik dijadwalkan pada Sabtu, 19 Desember 2026.',
  },
  {
    id: 3,
    judul: 'Sosialisasi Persiapan Uji Kompetensi Kejuruan (UKK) Kelas XII',
    kategori: 'Kegiatan',
    tanggal: '28 November 2026',
    penulis: 'Koordinator Program Keahlian',
    ringkasan:
      'Pembekalan skema sertifikasi LSP-P1 dan penguji eksternal DUDI bagi siswa kelas XII seluruh jurusan telah dilaksanakan di Aula SMKN 6 Garut.',
    isi: 'Bidang Kurikulum bersama masing-masing Kepala Program Keahlian telah menyelenggarakan sosialisasi kesiapan Uji Kompetensi Kejuruan (UKK) Tahun Ajaran 2026/2027. Kegiatan ini memetakan standar kompetensi industri mitra (DUDI), jadwal pra-UKK, serta kelengkapan portofolio praktik peserta didik kelas XII sebelum pelaksanaan Try Out pada Maret 2027.',
  },
];

export const defaultLinkTerkaitData: LinkTerkaitItem[] = [
  {
    id: 1,
    judul: 'Dapodik Kemendikdasmen',
    kategori: 'Pemerintah',
    url: 'https://dapo.kemendikdasmen.go.id/',
    keterangan: 'Portal data pokok pendidikan & sinkronisasi kurikulum',
  },
  {
    id: 2,
    judul: 'e-Rapor SMK',
    kategori: 'Pemerintah',
    url: 'https://erapor.smkn6garut.sch.id/',
    keterangan: 'Pengolahan nilai akademik & pencetakan rapor SMK',
  },
  {
    id: 3,
    judul: 'Info GTK & PTK',
    kategori: 'Pemerintah',
    url: 'https://info.gtk.kemdikbud.go.id/',
    keterangan: 'Verifikasi data pendidik & beban mengajar guru',
  },
  {
    id: 4,
    judul: 'Portal Ujian CBT Sekolah',
    kategori: 'Internal Sekolah',
    url: 'https://cbt.smkn6garut.sch.id/',
    keterangan: 'Pelaksanaan ujian SAS, STS & asesmen komputer',
  },
  {
    id: 5,
    judul: 'LMS / E-Learning Kurikulum',
    kategori: 'Internal Sekolah',
    url: 'https://lms.smkn6garut.sch.id/',
    keterangan: 'Materi pembelajaran daring & penugasan siswa',
  },
  {
    id: 6,
    judul: 'Website Resmi SMKN 6 Garut',
    kategori: 'Media Sosial & Kontak',
    url: 'https://smkn6garut.sch.id/',
    keterangan: 'Profil sekolah, berita & informasi PPDB resmi',
  },
  {
    id: 7,
    judul: 'Instagram Resmi Sekolah',
    kategori: 'Media Sosial & Kontak',
    url: 'https://www.instagram.com/smkn6garut/',
    keterangan: 'Dokumentasi kegiatan & pengumuman harian',
  },
  {
    id: 8,
    judul: 'Layanan Kontak Kurikulum',
    kategori: 'Media Sosial & Kontak',
    url: 'https://wa.me/628110000000',
    keterangan: 'Pusat bantuan akademik & koordinasi wali kelas',
  },
];



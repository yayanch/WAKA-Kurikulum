import * as XLSX from 'xlsx';
import {
  KalenderItem,
  JadwalItem,
  StaffItem,
  WaliKelasItem,
} from '../data/defaultData';

export function exportKalenderTemplate(data: KalenderItem[]) {
  const rows = data.map((item) => ({
    Tanggal: item.tanggal,
    Semester: item.semester,
    Agenda: item.agenda,
    Kategori: item.kategori,
    Keterangan: item.keterangan,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Kalender_Akademik');
  XLSX.writeFile(wb, 'Template_Kalender_Akademik_SMKN6_Garut.xlsx');
}

export function parseKalenderExcel(buffer: ArrayBuffer): KalenderItem[] {
  const data = new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
  });

  return jsonRows
    .map((row) => {
      const keys = Object.keys(row);
      const getVal = (candidates: string[]) => {
        const foundKey = keys.find((k) =>
          candidates.includes(k.trim().toLowerCase())
        );
        return foundKey ? String(row[foundKey]).trim() : '';
      };
      const rawSem = getVal(['semester', 'smt']);
      const semester: 'Ganjil' | 'Genap' = rawSem
        .toLowerCase()
        .includes('genap')
        ? 'Genap'
        : 'Ganjil';

      const rawKat = getVal(['kategori', 'jenis']);
      let kategori: 'KBM' | 'Penilaian' | 'Rapor' | 'Libur' = 'KBM';
      if (
        rawKat.toLowerCase().includes('nilai') ||
        rawKat.toLowerCase().includes('asesmen') ||
        rawKat.toLowerCase().includes('ujian')
      ) {
        kategori = 'Penilaian';
      } else if (rawKat.toLowerCase().includes('rapor')) {
        kategori = 'Rapor';
      } else if (rawKat.toLowerCase().includes('libur')) {
        kategori = 'Libur';
      }

      return {
        tanggal:
          getVal(['tanggal', 'waktu', 'tanggal / rentang waktu']) || '-',
        semester,
        agenda:
          getVal(['agenda', 'kegiatan', 'agenda kegiatan akademik']) ||
          'Kegiatan Akademik',
        kategori,
        keterangan:
          getVal(['keterangan', 'sasaran', 'keterangan / sasaran']) || '-',
      };
    })
    .filter(
      (item) =>
        (item.agenda && item.agenda !== 'Kegiatan Akademik') ||
        item.tanggal !== '-'
    );
}

export function exportJadwalTemplate(data: JadwalItem[]) {
  const rows = data.map((item) => ({
    Hari: item.hari,
    Jam: item.jam,
    Kelas: item.kelas,
    Mapel: item.mapel,
    Guru: item.guru,
    Ruang: item.ruang,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Jadwal_Pelajaran');
  XLSX.writeFile(wb, 'Template_Jadwal_Pelajaran_SMKN6_Garut.xlsx');
}

export function parseJadwalExcel(buffer: ArrayBuffer): JadwalItem[] {
  const data = new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
  });

  const validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  return jsonRows
    .map((row) => {
      const keys = Object.keys(row);
      const getVal = (candidates: string[]) => {
        const foundKey = keys.find((k) =>
          candidates.includes(k.trim().toLowerCase())
        );
        return foundKey ? String(row[foundKey]).trim() : '';
      };
      const rawHari = getVal(['hari']);
      const matchedDay =
        validDays.find((d) => d.toLowerCase() === rawHari.toLowerCase()) ||
        'Senin';

      return {
        hari: matchedDay as JadwalItem['hari'],
        jam: getVal(['jam', 'jam ke', 'jam ke- / waktu', 'waktu']) || '-',
        kelas: getVal(['kelas', 'rombel', 'kelas / rombel']),
        mapel: getVal(['mapel', 'mata pelajaran']),
        guru: getVal(['guru', 'guru pengampu', 'pengampu']) || '-',
        ruang: getVal(['ruang', 'ruang / lab', 'laboratorium']) || '-',
      };
    })
    .filter((item) => Boolean(item.kelas && item.mapel));
}

export function exportStaffTemplate(data: StaffItem[]) {
  const rows = data.map((item) => ({
    Kode: item.kode,
    Nama: item.nama,
    NIP: item.nip,
    Jabatan: item.jabatan,
    Mapel: item.mapel,
    Rombel: item.rombel,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Staff_Pengajar');
  XLSX.writeFile(wb, 'Template_Staff_Pengajar_SMKN6_Garut.xlsx');
}

export function parseStaffExcel(buffer: ArrayBuffer): StaffItem[] {
  const data = new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
  });

  return jsonRows
    .map((row, idx) => {
      const keys = Object.keys(row);
      const getVal = (candidates: string[]) => {
        const foundKey = keys.find((k) =>
          candidates.includes(k.trim().toLowerCase())
        );
        return foundKey ? String(row[foundKey]).trim() : '';
      };
      return {
        kode:
          getVal(['kode', 'kode guru']) ||
          `GR-${String(idx + 1).padStart(2, '0')}`,
        nama: getVal([
          'nama',
          'nama guru',
          'nama lengkap',
          'nama lengkap & gelar',
        ]),
        nip: getVal(['nip', 'nuptk', 'nip / nuptk']) || '-',
        jabatan:
          getVal(['jabatan', 'tugas tambahan', 'jabatan / tugas tambahan']) ||
          'Guru Mata Pelajaran',
        mapel:
          getVal(['mapel', 'mata pelajaran', 'mata pelajaran diampu']) || '-',
        rombel: getVal(['rombel', 'kelas', 'rombel / kelas ajar']) || '-',
      };
    })
    .filter((item) => Boolean(item.nama && item.nama.length > 0));
}

export function exportWaliKelasTemplate(data: WaliKelasItem[]) {
  const rows = data.map((item) => ({
    Rombel: item.kelas,
    Tingkat: item.tingkat,
    Nama: item.nama,
    NIP: item.nip,
    Siswa: item.siswa,
    Kontak: item.kontak,
    Status: item.statusRapor,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Wali_Kelas');
  XLSX.writeFile(wb, 'Template_Wali_Kelas_SMKN6_Garut.xlsx');
}

export function parseWaliKelasExcel(buffer: ArrayBuffer): WaliKelasItem[] {
  const data = new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
  });

  return jsonRows
    .map((row) => {
      const keys = Object.keys(row);
      const getVal = (candidates: string[]) => {
        const foundKey = keys.find((k) =>
          candidates.includes(k.trim().toLowerCase())
        );
        return foundKey ? String(row[foundKey]).trim() : '';
      };
      const rombelVal = getVal(['rombel', 'kelas', 'nama kelas']);
      let tingkatVal = getVal(['tingkat', 'tingkat kelas'])
        .toUpperCase()
        .replace(/^KELAS\s*/i, '')
        .trim();

      if (!['X', 'XI', 'XII'].includes(tingkatVal)) {
        if (rombelVal.toUpperCase().startsWith('XII')) tingkatVal = 'XII';
        else if (rombelVal.toUpperCase().startsWith('XI')) tingkatVal = 'XI';
        else tingkatVal = 'X';
      }

      const rawStatus = getVal([
        'status',
        'status e-rapor',
        'status rapor',
      ]);
      const statusRapor: 'Terverifikasi' | 'Proses Input' = rawStatus
        .toLowerCase()
        .includes('proses')
        ? 'Proses Input'
        : 'Terverifikasi';

      return {
        kelas: rombelVal,
        tingkat: tingkatVal as 'X' | 'XI' | 'XII',
        nama: getVal([
          'nama',
          'wali kelas',
          'nama wali kelas',
          'nama wali kelas & gelar',
        ]),
        nip: getVal(['nip', 'nuptk', 'nip / nuptk']) || '-',
        siswa:
          parseInt(getVal(['siswa', 'jml siswa', 'jumlah siswa']), 10) || 35,
        kontak: getVal(['kontak', 'no hp', 'kontak koordinasi']) || '-',
        statusRapor,
      };
    })
    .filter((item) => Boolean(item.kelas && item.nama));
}

export function downloadSimulatedFile(fileName: string, folderTitle: string) {
  if (fileName.toLowerCase().endsWith('.xlsx')) {
    const sampleScores = [
      {
        No: 1,
        NIS: '24251001',
        Nama_Siswa: 'Aditya Pratama',
        Rombel: 'TKJ / RPL',
        Nilai_Teori: 88,
        Nilai_Praktik: 92,
        Predikat: 'Sangat Kompeten',
        Status_KKTP: 'Tuntas',
      },
      {
        No: 2,
        NIS: '24251002',
        Nama_Siswa: 'Bunga Citra Lestari',
        Rombel: 'TKJ / RPL',
        Nilai_Teori: 85,
        Nilai_Praktik: 89,
        Predikat: 'Kompeten',
        Status_KKTP: 'Tuntas',
      },
      {
        No: 3,
        NIS: '24251003',
        Nama_Siswa: 'Daffa Fauzan Ramadhan',
        Rombel: 'TKJ / RPL',
        Nilai_Teori: 79,
        Nilai_Praktik: 84,
        Predikat: 'Kompeten',
        Status_KKTP: 'Tuntas',
      },
      {
        No: 4,
        NIS: '24251004',
        Nama_Siswa: 'Nabila Putri Az-Zahra',
        Rombel: 'TKJ / RPL',
        Nilai_Teori: 94,
        Nilai_Praktik: 95,
        Predikat: 'Sangat Kompeten',
        Status_KKTP: 'Tuntas',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleScores);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Nilai');
    XLSX.writeFile(wb, fileName);
  } else {
    const content = [
      'DOKUMEN RESMI WAKA KURIKULUM SMKN 6 GARUT',
      '==========================================',
      `Nama File : ${fileName}`,
      `Konteks   : ${folderTitle}`,
      `Tanggal   : ${new Date().toLocaleDateString('id-ID')}`,
      '',
      'Dokumen ini diunduh dari Portal Akademik & Kurikulum SMKN 6 Garut.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.txt') ? fileName : `${fileName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

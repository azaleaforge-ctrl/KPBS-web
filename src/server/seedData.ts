import {
  calculateCapaian,
  calculateSkorIndikator,
  classifyKategori,
  round1,
} from '@/lib/mbo';
import type {
  AuditLog,
  DatabaseStore,
  Divisi,
  FeedbackBanding,
  Granularity,
  Indikator,
  Karyawan,
  LokasiKpbs,
  PengajuanPromosi,
  Penilaian,
  PenilaianStatus,
  RekomendasiPelatihan,
  UserRecord,
} from '@/lib/types';
import { hashPassword } from './crypto';

export function createMasterLocations(isDemo: boolean): LokasiKpbs[] {
  const now = '2025-10-01T07:00:00.000Z';
  return [
    {
      id_lokasi: 'LOC-PGL',
      nama_lokasi: 'KPBS Pangalengan',
      target_penimbangan_harian: 1400,
      is_demo: isDemo,
      created_at: now,
    },
    {
      id_lokasi: 'LOC-KTM',
      nama_lokasi: 'Kertamanah',
      target_penimbangan_harian: 1300,
      is_demo: isDemo,
      created_at: now,
    },
    {
      id_lokasi: 'LOC-CKG',
      nama_lokasi: 'Cikalong / Gununghalu',
      target_penimbangan_harian: 1000,
      is_demo: isDemo,
      created_at: now,
    },
  ];
}

export function createMasterIndicators(isDemo: boolean): Indikator[] {
  return [
    // Produksi (3 indikator = 100%)
    {
      id_indikator: 'IND-PRD-1',
      divisi: 'Produksi',
      nama_indikator: 'Target penimbangan harian',
      bobot: 45,
      target: 100,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Workshop Kalibrasi & Manajemen Penerimaan Susu Harian',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-PRD-2',
      divisi: 'Produksi',
      nama_indikator: 'Kebersihan setelah pengolahan susu',
      bobot: 30,
      target: 90,
      satuan: 'skor',
      arah: 'higher_is_better',
      pelatihan_saran: 'Workshop SOP Higienitas Pengolahan Susu',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-PRD-3',
      divisi: 'Produksi',
      nama_indikator: 'Kehadiran dan ketepatan waktu',
      bobot: 25,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pembinaan Kedisiplinan Shift & Serah Terima Kerja',
      is_active: true,
      is_demo: isDemo,
    },
    // Logistik (4 indikator = 100%)
    {
      id_indikator: 'IND-LOG-1',
      divisi: 'Logistik',
      nama_indikator: 'Volume susu diproses per mesin',
      bobot: 30,
      target: 100,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pelatihan Optimalisasi Kapasitas Mesin Pendingin',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-LOG-2',
      divisi: 'Logistik',
      nama_indikator: 'Kebersihan mesin',
      bobot: 25,
      target: 90,
      satuan: 'skor',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pelatihan Sanitasi CIP & Perawatan Preventif Mesin',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-LOG-3',
      divisi: 'Logistik',
      nama_indikator: 'Ketepatan mematikan listrik di tiap KPBS',
      bobot: 25,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'SOP Efisiensi Energi & Keselamatan Kelistrikan Pos',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-LOG-4',
      divisi: 'Logistik',
      nama_indikator: 'Kehadiran dan ketepatan waktu',
      bobot: 20,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pembinaan Kedisiplinan Shift Logistik',
      is_active: true,
      is_demo: isDemo,
    },
    // SPP (3 indikator = 100%)
    {
      id_indikator: 'IND-SPP-1',
      divisi: 'SPP',
      nama_indikator: 'Ketersediaan stok RC',
      bobot: 45,
      target: 100,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pelatihan Perencanaan Stok Pakan Konsentrat RC',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-SPP-2',
      divisi: 'SPP',
      nama_indikator: 'Ketersediaan karung RC di setiap gudang',
      bobot: 35,
      target: 100,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Workshop Audit Distribusi Gudang & FIFO Pakan',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-SPP-3',
      divisi: 'SPP',
      nama_indikator: 'Kebersihan tempat stok pakan',
      bobot: 20,
      target: 90,
      satuan: 'skor',
      arah: 'higher_is_better',
      pelatihan_saran: 'SOP Kebersihan Gudang Pakan & Pengendalian Kelembaban',
      is_active: true,
      is_demo: isDemo,
    },
    // KMT (3 indikator = 100%)
    {
      id_indikator: 'IND-KMT-1',
      divisi: 'KMT',
      nama_indikator: 'Pakan bebas bau obat tanaman',
      bobot: 40,
      target: 100,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pelatihan Inspeksi Kualitas Hijauan & Residu Obat',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KMT-2',
      divisi: 'KMT',
      nama_indikator: 'Pencatatan pemakaian RC per bulan',
      bobot: 30,
      target: 100,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Bimbingan Pencatatan Pemakaian Pakan Kandang Peternak',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KMT-3',
      divisi: 'KMT',
      nama_indikator: 'Pemberian rumput tidak berlebihan',
      bobot: 30,
      target: 90,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Penyuluhan Takaran Ransum Sapi Perah Produktif',
      is_active: true,
      is_demo: isDemo,
    },
    // Kantor (6 indikator = 100%)
    {
      id_indikator: 'IND-KTR-1',
      divisi: 'Kantor',
      nama_indikator: 'Ketepatan penyelesaian laporan',
      bobot: 25,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pelatihan Manajemen Waktu & Pelaporan Administrasi',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KTR-2',
      divisi: 'Kantor',
      nama_indikator: 'Akurasi data dan dokumen',
      bobot: 25,
      target: 98,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Workshop Verifikasi Dokumen & Kontrol Kualitas Data',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KTR-3',
      divisi: 'Kantor',
      nama_indikator: 'Realisasi anggaran divisi',
      bobot: 15,
      target: 100,
      satuan: '%',
      arah: 'lower_is_better',
      pelatihan_saran: 'Pelatihan Pengendalian Anggaran Operasional Koperasi',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KTR-4',
      divisi: 'Kantor',
      nama_indikator: 'Waktu layanan administrasi',
      bobot: 20,
      target: 2,
      satuan: 'hari',
      arah: 'lower_is_better',
      pelatihan_saran: 'Pelatihan Layanan Prima Anggota & Peternak KPBS',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KTR-5',
      divisi: 'Kantor',
      nama_indikator: 'Kehadiran dan ketepatan waktu',
      bobot: 10,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pembinaan Disiplin Kerja Administrasi Kantor',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KTR-6',
      divisi: 'Kantor',
      nama_indikator: 'Pelatihan terlaksana',
      bobot: 5,
      target: 1,
      satuan: 'sesi',
      arah: 'higher_is_better',
      pelatihan_saran: 'Program Pengembangan Kompetensi Berkala Staf Kantor',
      is_active: true,
      is_demo: isDemo,
    },
    // Kendaraan (4 indikator = 100%)
    {
      id_indikator: 'IND-KDR-1',
      divisi: 'Kendaraan',
      nama_indikator: 'Ketepatan waktu antar susu ke pusat tujuan',
      bobot: 30,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pelatihan Manajemen Rute & Layanan Peternak',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KDR-2',
      divisi: 'Kendaraan',
      nama_indikator: 'Ketepatan waktu angkut ke tempat pengolahan',
      bobot: 25,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Workshop Jadwal Penjemputan Susu & Koordinasi Pos',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KDR-3',
      divisi: 'Kendaraan',
      nama_indikator: 'Keselamatan berkendara dan K3',
      bobot: 20,
      target: 1,
      satuan: 'kejadian',
      arah: 'lower_is_better',
      pelatihan_saran: 'Pelatihan Defensive Driving & Keselamatan K3 Armada',
      is_active: true,
      is_demo: isDemo,
    },
    {
      id_indikator: 'IND-KDR-4',
      divisi: 'Kendaraan',
      nama_indikator: 'Kehadiran dan ketepatan waktu',
      bobot: 25,
      target: 95,
      satuan: '%',
      arah: 'higher_is_better',
      pelatihan_saran: 'Pembinaan Disiplin Keberangkatan Armada Pagi',
      is_active: true,
      is_demo: isDemo,
    },
  ];
}

export function createProductionAdminUser(): UserRecord {
  return {
    id_user: 'usr-admin-prod-001',
    id_karyawan: null,
    nama: 'Elya Rahmawati (Admin HR)',
    email: 'admin@kpbs.co.id',
    password_hash: hashPassword('AdminKPBS2025!'),
    role: 'ADMIN_HR',
    divisi: null,
    is_active: true,
    is_demo: false,
    created_at: '2025-01-10T08:00:00.000Z',
  };
}

interface RawEmployeeSeed {
  id: string;
  nama: string;
  divisi: Divisi;
  jabatan: string;
  shift: string;
  lama: string;
  lokasi: string;
  gaji: number;
  realisasiOkt: number[];
  statusOkt?: PenilaianStatus;
}

const RAW_EMPLOYEES: RawEmployeeSeed[] = [
  // Produksi (8)
  { id: 'K-001', nama: 'Asep Saepudin', divisi: 'Produksi', jabatan: 'Kepala Divisi', shift: 'Shift Pagi', lama: '6 tahun 6 bulan', lokasi: 'LOC-PGL', gaji: 5800000, realisasiOkt: [84.6, 80, 89], statusOkt: 'APPROVED' },
  { id: 'K-002', nama: 'Dede Sumarna', divisi: 'Produksi', jabatan: 'Petugas Penimbangan', shift: 'Shift Pagi', lama: '2 tahun 6 bulan', lokasi: 'LOC-PGL', gaji: 3900000, realisasiOkt: [114.5, 100, 100], statusOkt: 'APPROVED' },
  { id: 'K-003', nama: 'Cecep Hidayat', divisi: 'Produksi', jabatan: 'Petugas Penimbangan', shift: 'Shift Siang', lama: '5 tahun 1 bulan', lokasi: 'LOC-KTM', gaji: 4100000, realisasiOkt: [119.7, 90, 95], statusOkt: 'APPROVED' },
  { id: 'K-004', nama: 'Yayan Suryana', divisi: 'Produksi', jabatan: 'Petugas Pengolahan', shift: 'Shift Malam', lama: '9 tahun 3 bulan', lokasi: 'LOC-PGL', gaji: 4400000, realisasiOkt: [87.9, 79, 82], statusOkt: 'APPROVED' },
  { id: 'K-005', nama: 'Ujang Kurnia', divisi: 'Produksi', jabatan: 'Petugas Penimbangan', shift: 'Shift Pagi', lama: '10 tahun 9 bulan', lokasi: 'LOC-KTM', gaji: 4550000, realisasiOkt: [98.9, 82, 82], statusOkt: 'APPROVED' },
  { id: 'K-006', nama: 'Neneng Rohaeti', divisi: 'Produksi', jabatan: 'Petugas Pengolahan', shift: 'Shift Siang', lama: '5 tahun 5 bulan', lokasi: 'LOC-CKG', gaji: 4050000, realisasiOkt: [87.1, 74, 83], statusOkt: 'SUBMITTED' },
  { id: 'K-007', nama: 'Euis Kartini', divisi: 'Produksi', jabatan: 'Petugas Penimbangan', shift: 'Shift Malam', lama: '4 bulan', lokasi: 'LOC-CKG', gaji: 3500000, realisasiOkt: [93.7, 86, 86], statusOkt: 'SUBMITTED' },
  { id: 'K-008', nama: 'Iis Aisyah', divisi: 'Produksi', jabatan: 'Petugas Pengolahan', shift: 'Shift Pagi', lama: '2 tahun 5 bulan', lokasi: 'LOC-PGL', gaji: 3850000, realisasiOkt: [88.7, 80, 91], statusOkt: 'DRAFT' },

  // Logistik (6)
  { id: 'K-009', nama: 'Tati Sumiati', divisi: 'Logistik', jabatan: 'Kepala Divisi', shift: 'Shift Pagi', lama: '13 tahun 7 bulan', lokasi: 'LOC-PGL', gaji: 6200000, realisasiOkt: [103.6, 100, 100, 100], statusOkt: 'APPROVED' },
  { id: 'K-010', nama: 'Deni Ramdani', divisi: 'Logistik', jabatan: 'Staf Gudang', shift: 'Shift Pagi', lama: '10 tahun 9 bulan', lokasi: 'LOC-PGL', gaji: 4600000, realisasiOkt: [109.8, 100, 100, 100], statusOkt: 'APPROVED' },
  { id: 'K-011', nama: 'Agus Setiawan', divisi: 'Logistik', jabatan: 'Staf Gudang', shift: 'Shift Siang', lama: '7 tahun', lokasi: 'LOC-KTM', gaji: 4250000, realisasiOkt: [106.5, 84, 89, 100], statusOkt: 'APPROVED' },
  { id: 'K-012', nama: 'Rudi Hermawan', divisi: 'Logistik', jabatan: 'Operator Mesin', shift: 'Shift Malam', lama: '7 tahun 11 bulan', lokasi: 'LOC-PGL', gaji: 4350000, realisasiOkt: [109.5, 97, 99, 93], statusOkt: 'APPROVED' },
  { id: 'K-013', nama: 'Wawan Gunawan', divisi: 'Logistik', jabatan: 'Operator Mesin', shift: 'Shift Pagi', lama: '8 tahun 4 bulan', lokasi: 'LOC-KTM', gaji: 4400000, realisasiOkt: [94.8, 100, 100, 100], statusOkt: 'SUBMITTED' },
  { id: 'K-014', nama: 'Dian Permana', divisi: 'Logistik', jabatan: 'Staf Gudang', shift: 'Shift Siang', lama: '1 tahun 11 bulan', lokasi: 'LOC-CKG', gaji: 3750000, realisasiOkt: [95.2, 87, 92, 98], statusOkt: 'APPROVED' },

  // SPP (5)
  { id: 'K-015', nama: 'Eka Nurjanah', divisi: 'SPP', jabatan: 'Kepala Divisi', shift: 'Shift Pagi', lama: '11 tahun 3 bulan', lokasi: 'LOC-PGL', gaji: 5950000, realisasiOkt: [100, 100, 91], statusOkt: 'APPROVED' },
  { id: 'K-016', nama: 'Lilis Suryani', divisi: 'SPP', jabatan: 'Petugas Stok Pakan', shift: 'Shift Pagi', lama: '6 tahun 5 bulan', lokasi: 'LOC-PGL', gaji: 4150000, realisasiOkt: [100, 97, 83], statusOkt: 'APPROVED' },
  { id: 'K-017', nama: 'Yusuf Maulana', divisi: 'SPP', jabatan: 'Petugas Stok Pakan', shift: 'Shift Siang', lama: '10 tahun 1 bulan', lokasi: 'LOC-KTM', gaji: 4500000, realisasiOkt: [100, 100, 94], statusOkt: 'APPROVED' },
  { id: 'K-018', nama: 'Rizki Firmansyah', divisi: 'SPP', jabatan: 'Petugas Stok Pakan', shift: 'Shift Pagi', lama: '6 tahun 11 bulan', lokasi: 'LOC-PGL', gaji: 4200000, realisasiOkt: [100, 94, 93], statusOkt: 'SUBMITTED' },
  { id: 'K-019', nama: 'Nina Marlina', divisi: 'SPP', jabatan: 'Petugas Stok Pakan', shift: 'Shift Siang', lama: '10 bulan', lokasi: 'LOC-CKG', gaji: 3600000, realisasiOkt: [100, 98, 85], statusOkt: 'APPROVED' },

  // KMT (4)
  { id: 'K-020', nama: 'Heri Kusnadi', divisi: 'KMT', jabatan: 'Kepala Divisi', shift: 'Shift Pagi', lama: '13 tahun 10 bulan', lokasi: 'LOC-PGL', gaji: 6150000, realisasiOkt: [96, 89, 81], statusOkt: 'APPROVED' },
  { id: 'K-021', nama: 'Ade Rahmat', divisi: 'KMT', jabatan: 'Staf Pemeriksa Pakan', shift: 'Shift Pagi', lama: '9 tahun 4 bulan', lokasi: 'LOC-KTM', gaji: 4450000, realisasiOkt: [100, 100, 100], statusOkt: 'APPROVED' },
  { id: 'K-022', nama: 'Siti Aminah', divisi: 'KMT', jabatan: 'Staf Pemeriksa Pakan', shift: 'Shift Siang', lama: '10 tahun 11 bulan', lokasi: 'LOC-PGL', gaji: 4550000, realisasiOkt: [100, 100, 94], statusOkt: 'APPROVED' },
  { id: 'K-023', nama: 'Anwar Sanusi', divisi: 'KMT', jabatan: 'Staf Pemeriksa Pakan', shift: 'Shift Malam', lama: '2 tahun 9 bulan', lokasi: 'LOC-CKG', gaji: 3900000, realisasiOkt: [83, 78, 66], statusOkt: 'APPROVED' },

  // Kantor (5)
  { id: 'K-024', nama: 'Mulyana', divisi: 'Kantor', jabatan: 'Kepala Divisi', shift: 'Shift Reguler', lama: '14 tahun 5 bulan', lokasi: 'LOC-PGL', gaji: 6400000, realisasiOkt: [100, 91.2, 98, 1.8, 100, 1], statusOkt: 'APPROVED' },
  { id: 'K-025', nama: 'Ratna Dewi', divisi: 'Kantor', jabatan: 'Staf Administrasi', shift: 'Shift Reguler', lama: '8 tahun 9 bulan', lokasi: 'LOC-PGL', gaji: 4500000, realisasiOkt: [92, 100, 97, 1.9, 97, 1], statusOkt: 'APPROVED' },
  { id: 'K-026', nama: 'Dadan Hamdani', divisi: 'Kantor', jabatan: 'Staf Keuangan', shift: 'Shift Reguler', lama: '9 tahun 3 bulan', lokasi: 'LOC-PGL', gaji: 4700000, realisasiOkt: [84, 98.5, 100, 2.1, 87, 1], statusOkt: 'APPROVED' },
  { id: 'K-027', nama: 'Toto Sutisna', divisi: 'Kantor', jabatan: 'Staf Administrasi', shift: 'Shift Reguler', lama: '10 tahun 6 bulan', lokasi: 'LOC-PGL', gaji: 4600000, realisasiOkt: [81, 88.7, 111, 2.7, 74, 0], statusOkt: 'APPROVED' },
  { id: 'K-028', nama: 'Fitri Handayani', divisi: 'Kantor', jabatan: 'Staf Keuangan', shift: 'Shift Reguler', lama: '5 tahun 1 bulan', lokasi: 'LOC-PGL', gaji: 4300000, realisasiOkt: [86, 93.2, 108, 2.0, 90, 1], statusOkt: 'SUBMITTED' },

  // Kendaraan (4)
  { id: 'K-029', nama: 'Ika Nurmala', divisi: 'Kendaraan', jabatan: 'Koordinator Armada', shift: 'Shift Pagi', lama: '6 tahun 9 bulan', lokasi: 'LOC-PGL', gaji: 5200000, realisasiOkt: [99, 100, 0, 100], statusOkt: 'APPROVED' },
  { id: 'K-030', nama: 'Slamet Riyadi', divisi: 'Kendaraan', jabatan: 'Supir', shift: 'Shift Pagi', lama: '11 tahun 5 bulan', lokasi: 'LOC-PGL', gaji: 4300000, realisasiOkt: [54, 61, 2, 63], statusOkt: 'APPROVED' },
  { id: 'K-031', nama: 'Opik Taufik', divisi: 'Kendaraan', jabatan: 'Supir', shift: 'Shift Siang', lama: '2 tahun 6 bulan', lokasi: 'LOC-KTM', gaji: 3950000, realisasiOkt: [87, 88, 0, 81], statusOkt: 'APPROVED' },
  { id: 'K-032', nama: 'Maman Sulaeman', divisi: 'Kendaraan', jabatan: 'Supir', shift: 'Shift Pagi', lama: '3 tahun 4 bulan', lokasi: 'LOC-CKG', gaji: 4000000, realisasiOkt: [76, 82, 1, 86], statusOkt: 'APPROVED' },
];

function buildEmployeeAssessmentRows(
  emp: RawEmployeeSeed,
  indikatorList: Indikator[],
  periode: string,
  granularity: Granularity,
  realisasiValues: number[],
  status: PenilaianStatus,
  evaluatorId: string,
  approverId: string | null,
  createdAt: string
): { rows: Penilaian[]; totalSkor: number } {
  const divIndicators = indikatorList.filter((i) => i.divisi === emp.divisi);
  const rawRows = divIndicators.map((ind, idx) => {
    const realisasi = realisasiValues[idx] ?? ind.target;
    const capaian = calculateCapaian(realisasi, ind.target, ind.arah);
    const skor = calculateSkorIndikator(capaian, ind.bobot);
    return {
      ind,
      realisasi,
      capaian,
      skor,
    };
  });

  const totalSkor = round1(rawRows.reduce((sum, r) => sum + r.skor, 0));
  const kategori = classifyKategori(totalSkor);

  const rows: Penilaian[] = rawRows.map((item, idx) => ({
    id_penilaian: `pen-${emp.id}-${periode}-${granularity}-${idx + 1}`,
    id_karyawan: emp.id,
    id_indikator: item.ind.id_indikator,
    periode,
    granularity,
    id_lokasi: emp.lokasi,
    target_snapshot: item.ind.target,
    bobot_snapshot: item.ind.bobot,
    realisasi: item.realisasi,
    capaian_persen: item.capaian,
    skor: item.skor,
    is_manual_override: false,
    kategori,
    status,
    catatan: null,
    dinilai_oleh: evaluatorId,
    disetujui_oleh: status === 'APPROVED' ? approverId : null,
    is_demo: true,
    created_at: createdAt,
    updated_at: createdAt,
  }));

  return { rows, totalSkor };
}

function scaleRealizations(
  base: number[],
  indicators: Indikator[],
  factor: number
): number[] {
  return base.map((val, idx) => {
    const ind = indicators[idx];
    if (!ind) return val;
    if (ind.arah === 'lower_is_better') {
      if (ind.satuan === 'kejadian') {
        return Math.max(0, Math.round(val / factor));
      }
      return round1(Math.max(0.5, val / factor));
    }
    if (ind.satuan === 'sesi') {
      return val;
    }
    return round1(Math.max(30, val * factor));
  });
}

export function createInitialDemoDb(): DatabaseStore {
  const lokasi_kpbs = createMasterLocations(true);
  const indikator = createMasterIndicators(true);
  const adminProd = createProductionAdminUser();
  const demoPasswordHash = hashPassword('Kpbs2025!');

  const managerUserId = 'usr-demo-mgr-001';
  const penyuluhUserId = 'usr-demo-pyl-001';
  const keuanganUserId = 'usr-demo-keu-001';
  const kadivProduksiUserId = 'usr-demo-K-001';

  const users: UserRecord[] = [
    adminProd,
    {
      id_user: managerUserId,
      id_karyawan: 'KPBS-MGR01',
      nama: 'H. Rahmat Hidayat (Manajer)',
      email: 'manajer@kpbs.co.id',
      password_hash: demoPasswordHash,
      role: 'MANAJER',
      divisi: null,
      is_active: true,
      is_demo: true,
      created_at: '2025-01-15T08:00:00.000Z',
    },
    {
      id_user: penyuluhUserId,
      id_karyawan: 'KPBS-PYL01',
      nama: 'Ir. Bambang Supriadi (Penyuluh)',
      email: 'penyuluh@kpbs.co.id',
      password_hash: demoPasswordHash,
      role: 'PENYULUH',
      divisi: null,
      is_active: true,
      is_demo: true,
      created_at: '2025-01-15T08:00:00.000Z',
    },
    {
      id_user: keuanganUserId,
      id_karyawan: 'KPBS-KEU01',
      nama: 'Sari Wulandari (Admin Keuangan)',
      email: 'keuangan@kpbs.co.id',
      password_hash: demoPasswordHash,
      role: 'ADMIN_KEUANGAN',
      divisi: null,
      is_active: true,
      is_demo: true,
      created_at: '2025-01-15T08:00:00.000Z',
    },
  ];

  const karyawan: Karyawan[] = RAW_EMPLOYEES.map((emp) => {
    const slug = emp.nama.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    const isKadiv = emp.jabatan === 'Kepala Divisi';
    const userId = `usr-demo-${emp.id}`;
    const emailMap: Record<string, string> = {
      'K-001': 'asep@kpbs.co.id',
      'K-002': 'dede@kpbs.co.id',
      'K-030': 'slamet@kpbs.co.id',
    };

    users.push({
      id_user: userId,
      id_karyawan: emp.id,
      nama: emp.nama,
      email: emailMap[emp.id] ?? `${slug}@kpbs.co.id`,
      password_hash: demoPasswordHash,
      role: isKadiv ? 'KEPALA_DIVISI' : 'KARYAWAN',
      divisi: emp.divisi,
      is_active: true,
      is_demo: true,
      created_at: '2025-02-01T08:00:00.000Z',
    });

    return {
      id_karyawan: emp.id,
      nama: emp.nama,
      divisi: emp.divisi,
      jabatan: emp.jabatan,
      shift: emp.shift,
      lama_bekerja: emp.lama,
      id_lokasi: emp.lokasi,
      pendidikan_terakhir: isKadiv ? 'S1 Peternakan / Manajemen' : 'SMK / SMA Sederajat',
      alamat_rumah: 'Jl. Raya Pangalengan No. 42, Kab. Bandung',
      nomor_telepon: `0812-2300-${emp.id.slice(2).padStart(4, '0')}`,
      status_kepegawaian: 'Karyawan Tetap Koperasi',
      riwayat_pekerjaan: [
        {
          periode: '2022 - Sekarang',
          jabatan: emp.jabatan,
          divisi: emp.divisi,
          catatan: 'Penempatan operasional KPBS Pangalengan',
        },
      ],
      gaji_pokok: emp.gaji,
      is_demo: true,
      created_at: '2025-02-01T08:00:00.000Z',
      updated_at: '2025-10-25T09:00:00.000Z',
    };
  });

  const penilaian: Penilaian[] = [];
  const rekomendasi_pelatihan: RekomendasiPelatihan[] = [];

  // 1. Periode utama: 2025-10 (MONTHLY) untuk seluruh 32 karyawan
  for (const emp of RAW_EMPLOYEES) {
    const status = emp.statusOkt ?? 'APPROVED';
    const evaluator =
      emp.divisi === 'Produksi' ? kadivProduksiUserId : managerUserId;
    const { rows, totalSkor } = buildEmployeeAssessmentRows(
      emp,
      indikator,
      '2025-10',
      'MONTHLY',
      emp.realisasiOkt,
      status,
      evaluator,
      status === 'APPROVED' ? managerUserId : null,
      '2025-10-30T10:00:00.000Z'
    );
    penilaian.push(...rows);

    // Otomatis buat rekomendasi pelatihan untuk skor < 70 atau capaian < 85% saat APPROVED
    if (status === 'APPROVED' && (totalSkor < 70 || rows.some((r) => r.capaian_persen < 85))) {
      const sortedWeak = [...rows].sort((a, b) => a.capaian_persen - b.capaian_persen);
      const limit = totalSkor < 70 ? 2 : 1;
      for (const weak of sortedWeak.slice(0, limit)) {
        if (weak.capaian_persen < 90) {
          const indMeta = indikator.find((i) => i.id_indikator === weak.id_indikator);
          if (indMeta) {
            rekomendasi_pelatihan.push({
              id_rekomendasi: `rek-${emp.id}-2025-10-${indMeta.id_indikator}`,
              id_karyawan: emp.id,
              periode: '2025-10',
              id_indikator: indMeta.id_indikator,
              nama_pelatihan: indMeta.pelatihan_saran,
              skor_pemicu: totalSkor,
              status: emp.id === 'K-030' ? 'ASSIGNED' : 'IN_PROGRESS',
              is_demo: true,
              created_at: '2025-10-31T08:00:00.000Z',
            });
          }
        }
      }
    }
  }

  // 2. Histori 5 bulan sebelumnya (2025-05 s.d. 2025-09) agar grafik tren bulanan hidup
  const priorMonths = [
    { periode: '2025-05', factor: 0.94, date: '2025-05-30T10:00:00.000Z' },
    { periode: '2025-06', factor: 0.96, date: '2025-06-30T10:00:00.000Z' },
    { periode: '2025-07', factor: 0.98, date: '2025-07-30T10:00:00.000Z' },
    { periode: '2025-08', factor: 0.97, date: '2025-08-30T10:00:00.000Z' },
    { periode: '2025-09', factor: 1.01, date: '2025-09-30T10:00:00.000Z' },
  ];

  for (const emp of RAW_EMPLOYEES) {
    const divInds = indikator.filter((i) => i.divisi === emp.divisi);
    for (const pm of priorMonths) {
      // Beri variasi realistis untuk Slamet & Dede
      const empBoost =
        emp.id === 'K-030' ? 1.15 : emp.id === 'K-002' ? 0.96 : 1.0;
      const vals = scaleRealizations(
        emp.realisasiOkt,
        divInds,
        pm.factor * empBoost
      );
      const { rows } = buildEmployeeAssessmentRows(
        emp,
        indikator,
        pm.periode,
        'MONTHLY',
        vals,
        'APPROVED',
        managerUserId,
        managerUserId,
        pm.date
      );
      penilaian.push(...rows);
    }
  }

  // 3. Data tren mingguan (2025-W39 s.d. 2025-W44) & harian (2025-10-20 s.d. 2025-10-26)
  const weeklySeries = [
    { periode: '2025-W39', factor: 0.95 },
    { periode: '2025-W40', factor: 0.98 },
    { periode: '2025-W41', factor: 1.01 },
    { periode: '2025-W42', factor: 0.99 },
    { periode: '2025-W43', factor: 1.02 },
    { periode: '2025-W44', factor: 1.0 },
  ];
  const dailySeries = [
    { periode: '2025-10-20', factor: 0.96 },
    { periode: '2025-10-21', factor: 1.01 },
    { periode: '2025-10-22', factor: 0.98 },
    { periode: '2025-10-23', factor: 1.03 },
    { periode: '2025-10-24', factor: 0.99 },
    { periode: '2025-10-25', factor: 1.02 },
    { periode: '2025-10-26', factor: 1.0 },
  ];

  for (const emp of RAW_EMPLOYEES) {
    const divInds = indikator.filter((i) => i.divisi === emp.divisi);
    for (const w of weeklySeries) {
      const vals = scaleRealizations(emp.realisasiOkt, divInds, w.factor);
      const { rows } = buildEmployeeAssessmentRows(
        emp,
        indikator,
        w.periode,
        'WEEKLY',
        vals,
        'APPROVED',
        managerUserId,
        managerUserId,
        '2025-10-28T10:00:00.000Z'
      );
      penilaian.push(...rows);
    }
    for (const d of dailySeries) {
      const vals = scaleRealizations(emp.realisasiOkt, divInds, d.factor);
      const { rows } = buildEmployeeAssessmentRows(
        emp,
        indikator,
        d.periode,
        'DAILY',
        vals,
        'APPROVED',
        managerUserId,
        managerUserId,
        `${d.periode}T16:00:00.000Z`
      );
      penilaian.push(...rows);
    }
  }

  // 4. Contoh Feedback & Pengajuan Keberatan / Banding (pengganti upload foto bukti)
  const feedback_banding: FeedbackBanding[] = [
    {
      id_feedback: 'bnd-demo-001',
      id_penilaian: 'pen-K-030-2025-10-MONTHLY-1',
      id_karyawan: 'K-030',
      pengirim_id: 'K-030',
      tipe: 'KEBERATAN_KARYAWAN',
      rating: null,
      catatan:
        'Pada tanggal 14 dan 18 Oktober terjadi longsor ringan di jalur Cikalong sehingga pengiriman susu ke pos pusat terlambat 35 menit di luar kendali pengemudi.',
      tanggapan: null,
      status: 'OPEN',
      is_demo: true,
      created_at: '2025-10-31T13:15:00.000Z',
      resolved_at: null,
    },
    {
      id_feedback: 'bnd-demo-002',
      id_penilaian: 'pen-K-004-2025-10-MONTHLY-2',
      id_karyawan: 'K-004',
      pengirim_id: 'K-004',
      tipe: 'KEBERATAN_KARYAWAN',
      rating: null,
      catatan:
        'Peralatan sanitasi tangki malam mengalami gangguan tekanan air pada minggu ke-2, mohon peninjauan ulang skor kebersihan.',
      tanggapan: 'Sedang diverifikasi dengan catatan shift malam Divisi Logistik.',
      status: 'IN_REVIEW',
      is_demo: true,
      created_at: '2025-10-30T15:20:00.000Z',
      resolved_at: null,
    },
    {
      id_feedback: 'bnd-demo-003',
      id_penilaian: 'pen-K-002-2025-10-MONTHLY-1',
      id_karyawan: 'K-002',
      pengirim_id: 'K-001',
      tipe: 'FEEDBACK_ATASAN',
      rating: 5,
      catatan:
        'Konsisten melampaui target penimbangan harian di pos Pangalengan dengan pencatatan yang rapi.',
      tanggapan: 'Terima kasih Pak Asep, siap mempertahankan standar kerja.',
      status: 'RESOLVED',
      is_demo: true,
      created_at: '2025-10-29T11:00:00.000Z',
      resolved_at: '2025-10-29T16:40:00.000Z',
    },
  ];

  // 5. Contoh Pengajuan Promosi 3 Tahap (Kepala Divisi -> Penyuluh -> Manajer)
  const pengajuan_promosi: PengajuanPromosi[] = [
    {
      id_promosi: 'prm-demo-001',
      id_karyawan: 'K-002',
      diajukan_oleh: kadivProduksiUserId,
      jabatan_lama: 'Petugas Penimbangan',
      jabatan_usulan: 'Koordinator Pos Penimbangan',
      ringkasan_kpi: {
        rata_rata_skor: 108.4,
        periode_terakhir: '2025-10',
        kategori_terakhir: 'Sangat Baik',
        histori: [
          { periode: '2025-07', skor: 104.2 },
          { periode: '2025-08', skor: 106.8 },
          { periode: '2025-09', skor: 109.5 },
          { periode: '2025-10', skor: 111.1 },
        ],
      },
      status_alur: 'MENUNGGU_PENYULUH',
      penyuluh_id: null,
      catatan_penyuluh: null,
      manajer_id: null,
      catatan_manajer: null,
      is_demo: true,
      created_at: '2025-10-31T09:00:00.000Z',
      updated_at: '2025-10-31T09:00:00.000Z',
    },
    {
      id_promosi: 'prm-demo-002',
      id_karyawan: 'K-010',
      diajukan_oleh: 'usr-demo-K-009',
      jabatan_lama: 'Staf Gudang',
      jabatan_usulan: 'Supervisor Logistik Pos',
      ringkasan_kpi: {
        rata_rata_skor: 105.9,
        periode_terakhir: '2025-10',
        kategori_terakhir: 'Baik',
        histori: [
          { periode: '2025-07', skor: 103.4 },
          { periode: '2025-08', skor: 104.9 },
          { periode: '2025-09', skor: 107.2 },
          { periode: '2025-10', skor: 108.1 },
        ],
      },
      status_alur: 'MENUNGGU_MANAJER',
      penyuluh_id: penyuluhUserId,
      catatan_penyuluh:
        'Layak diteruskan ke Manajer. Hasil inspeksi gudang dan koordinasi lapangan sangat baik.',
      manajer_id: null,
      catatan_manajer: null,
      is_demo: true,
      created_at: '2025-10-27T10:30:00.000Z',
      updated_at: '2025-10-29T14:10:00.000Z',
    },
    {
      id_promosi: 'prm-demo-003',
      id_karyawan: 'K-021',
      diajukan_oleh: 'usr-demo-K-020',
      jabatan_lama: 'Staf Pemeriksa Pakan',
      jabatan_usulan: 'Pemeriksa Pakan Senior',
      ringkasan_kpi: {
        rata_rata_skor: 101.8,
        periode_terakhir: '2025-10',
        kategori_terakhir: 'Baik',
        histori: [
          { periode: '2025-07', skor: 99.5 },
          { periode: '2025-08', skor: 101.0 },
          { periode: '2025-09', skor: 102.8 },
          { periode: '2025-10', skor: 103.3 },
        ],
      },
      status_alur: 'APPROVED',
      penyuluh_id: penyuluhUserId,
      catatan_penyuluh: 'Terverifikasi aktif mendampingi kelompok peternak KMT.',
      manajer_id: managerUserId,
      catatan_manajer: 'Disetujui efektif periode November 2025.',
      is_demo: true,
      created_at: '2025-10-15T08:00:00.000Z',
      updated_at: '2025-10-22T15:00:00.000Z',
    },
  ];

  // 6. Audit Log Immutabel contoh
  const audit_log: AuditLog[] = [
    {
      id_log: 'log-demo-001',
      entitas: 'penilaian',
      entitas_id: 'pen-K-003-2025-10-MONTHLY-1',
      divisi: 'Produksi',
      aksi: 'APPROVE_KPI',
      diubah_oleh: managerUserId,
      nilai_sebelum: { status: 'SUBMITTED', total_skor: 108.9 },
      nilai_sesudah: { status: 'APPROVED', total_skor: 108.9 },
      alasan: 'Verifikasi laporan penimbangan pos Kertamanah sesuai rekap.',
      is_demo: true,
      created_at: '2025-10-30T14:20:00.000Z',
    },
    {
      id_log: 'log-demo-002',
      entitas: 'indikator',
      entitas_id: 'IND-PRD-2',
      divisi: 'Produksi',
      aksi: 'UBAH_TARGET',
      diubah_oleh: kadivProduksiUserId,
      nilai_sebelum: { target: 88, satuan: 'skor' },
      nilai_sesudah: { target: 90, satuan: 'skor' },
      alasan: 'Penyesuaian standar kebersihan ruang pasteurisasi awal Oktober.',
      is_demo: true,
      created_at: '2025-10-02T09:10:00.000Z',
    },
    {
      id_log: 'log-demo-003',
      entitas: 'penilaian',
      entitas_id: 'pen-K-030-2025-10-MONTHLY-3',
      divisi: 'Kendaraan',
      aksi: 'OVERRIDE_NILAI',
      diubah_oleh: managerUserId,
      nilai_sebelum: { realisasi: 1, skor: 20.0, kategori: 'Cukup' },
      nilai_sesudah: { realisasi: 2, skor: 10.0, kategori: 'Kurang' },
      alasan: 'Rekap berita acara armada mencatat 2 kejadian pelanggaran K3 pada bulan Oktober.',
      is_demo: true,
      created_at: '2025-10-31T08:45:00.000Z',
    },
  ];

  return {
    system_config: {
      config_key: 'global',
      data_mode: 'DEMO',
      active_period: '2025-10',
      demo_wiped_at: null,
      demo_wiped_by: null,
      updated_at: '2025-10-31T08:45:00.000Z',
    },
    lokasi_kpbs,
    karyawan,
    users,
    indikator,
    penilaian,
    feedback_banding,
    audit_log,
    pengajuan_promosi,
    rekomendasi_pelatihan,
  };
}

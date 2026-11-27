export type DataMode = 'DEMO' | 'PRODUCTION';

export type Divisi =
  | 'Produksi'
  | 'Logistik'
  | 'SPP'
  | 'KMT'
  | 'Kantor'
  | 'Kendaraan';

export const DIVISI_LIST: Divisi[] = [
  'Produksi',
  'Logistik',
  'SPP',
  'KMT',
  'Kantor',
  'Kendaraan',
];

export const DIVISI_DESKRIPSI: Record<Divisi, string> = {
  Produksi: 'Penimbangan dan pengolahan susu di tiap KPBS',
  Logistik: 'Mesin, kebersihan, dan listrik di tiap KPBS',
  SPP: 'Stok dan gudang pakan RC',
  KMT: 'Kualitas pakan peternak (pemeriksaan kandang bulanan)',
  Kantor: 'Administrasi dan keuangan operasional koperasi',
  Kendaraan: 'Armada pengangkutan dan pengemudi susu',
};

export type UserRole =
  | 'ADMIN_HR'
  | 'MANAJER'
  | 'PENYULUH'
  | 'KEPALA_DIVISI'
  | 'ADMIN_KEUANGAN'
  | 'KARYAWAN';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN_HR: 'Admin HR',
  MANAJER: 'Manajer',
  PENYULUH: 'Penyuluh',
  KEPALA_DIVISI: 'Kepala Divisi',
  ADMIN_KEUANGAN: 'Admin Keuangan',
  KARYAWAN: 'Karyawan',
};

export type ArahIndikator = 'higher_is_better' | 'lower_is_better';
export type Granularity = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type KpiKategori = 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
export type PenilaianStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REVISION';
export type BandingStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
export type PromosiStatus =
  | 'MENUNGGU_PENYULUH'
  | 'MENUNGGU_MANAJER'
  | 'APPROVED'
  | 'REJECTED';
export type PelatihanStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';

export interface SystemConfig {
  config_key: string;
  data_mode: DataMode;
  active_period: string;
  demo_wiped_at: string | null;
  demo_wiped_by: string | null;
  updated_at: string;
}

export interface LokasiKpbs {
  id_lokasi: string;
  nama_lokasi: string;
  target_penimbangan_harian: number;
  is_demo: boolean;
  created_at: string;
}

export interface RiwayatPekerjaanItem {
  periode: string;
  jabatan: string;
  divisi: string;
  catatan?: string;
}

export interface Karyawan {
  id_karyawan: string;
  nama: string;
  divisi: Divisi;
  jabatan: string;
  shift: string;
  lama_bekerja: string;
  id_lokasi: string;
  nama_lokasi?: string;
  pendidikan_terakhir: string | null;
  alamat_rumah: string | null;
  nomor_telepon: string | null;
  status_kepegawaian: string | null;
  riwayat_pekerjaan: RiwayatPekerjaanItem[];
  gaji_pokok?: number | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserRecord {
  id_user: string;
  id_karyawan: string | null;
  nama: string;
  email: string;
  password_hash: string;
  role: UserRole;
  divisi: Divisi | null;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface SessionUser {
  id_user: string;
  id_karyawan: string | null;
  nama: string;
  email: string;
  role: UserRole;
  divisi: Divisi | null;
}

export interface Indikator {
  id_indikator: string;
  divisi: Divisi;
  nama_indikator: string;
  bobot: number;
  target: number;
  satuan: string;
  arah: ArahIndikator;
  pelatihan_saran: string;
  is_active: boolean;
  is_demo: boolean;
}

export interface Penilaian {
  id_penilaian: string;
  id_karyawan: string;
  id_indikator: string;
  periode: string;
  granularity: Granularity;
  id_lokasi?: string | null;
  target_snapshot: number;
  bobot_snapshot: number;
  realisasi: number;
  capaian_persen: number;
  skor: number;
  is_manual_override: boolean;
  kategori: KpiKategori;
  status: PenilaianStatus;
  catatan: string | null;
  dinilai_oleh: string;
  disetujui_oleh: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeedbackBanding {
  id_feedback: string;
  id_penilaian: string;
  id_karyawan: string;
  nama_karyawan?: string;
  divisi?: Divisi;
  nama_indikator?: string;
  periode?: string;
  pengirim_id: string;
  tipe: 'FEEDBACK_ATASAN' | 'KEBERATAN_KARYAWAN';
  rating: number | null;
  catatan: string;
  tanggapan: string | null;
  status: BandingStatus;
  is_demo: boolean;
  created_at: string;
  resolved_at: string | null;
}

export interface AuditLog {
  id_log: string;
  entitas: string;
  entitas_id: string;
  divisi: Divisi | null;
  aksi: string;
  diubah_oleh: string;
  aktor_nama?: string;
  aktor_role?: UserRole;
  nilai_sebelum: Record<string, unknown> | null;
  nilai_sesudah: Record<string, unknown>;
  alasan: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface PengajuanPromosi {
  id_promosi: string;
  id_karyawan: string;
  nama_karyawan?: string;
  divisi?: Divisi;
  diajukan_oleh: string;
  pengaju_nama?: string;
  jabatan_lama: string;
  jabatan_usulan: string;
  ringkasan_kpi: {
    rata_rata_skor: number;
    periode_terakhir: string;
    kategori_terakhir: KpiKategori;
    histori: Array<{ periode: string; skor: number }>;
  };
  status_alur: PromosiStatus;
  penyuluh_id: string | null;
  penyuluh_nama?: string | null;
  catatan_penyuluh: string | null;
  manajer_id: string | null;
  manajer_nama?: string | null;
  catatan_manajer: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface RekomendasiPelatihan {
  id_rekomendasi: string;
  id_karyawan: string;
  nama_karyawan?: string;
  divisi?: Divisi;
  periode: string;
  id_indikator: string;
  nama_indikator?: string;
  nama_pelatihan: string;
  skor_pemicu: number;
  status: PelatihanStatus;
  is_demo: boolean;
  created_at: string;
}

export interface BackupArchiveMeta {
  filename: string;
  created_at: string;
  size_bytes: number;
  sha256: string;
  data_mode: DataMode;
  total_karyawan: number;
}

export interface DatabaseStore {
  system_config: SystemConfig;
  lokasi_kpbs: LokasiKpbs[];
  karyawan: Karyawan[];
  users: UserRecord[];
  indikator: Indikator[];
  penilaian: Penilaian[];
  feedback_banding: FeedbackBanding[];
  audit_log: AuditLog[];
  pengajuan_promosi: PengajuanPromosi[];
  rekomendasi_pelatihan: RekomendasiPelatihan[];
}

export interface ApiMeta {
  dataMode: DataMode;
  activePeriod: string;
  timestamp: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  success: boolean;
  meta: ApiMeta;
  data: T | null;
  error: ApiErrorPayload | null;
}

export interface KaryawanSkorSummary {
  id_karyawan: string;
  nama: string;
  divisi: Divisi;
  jabatan: string;
  shift: string;
  lama_bekerja: string;
  id_lokasi: string;
  nama_lokasi: string;
  periode: string;
  total_skor: number;
  kategori: KpiKategori;
  status: PenilaianStatus;
  indikator_tercapai: number;
  total_indikator: number;
  has_override: boolean;
  items: Array<
    Penilaian & {
      nama_indikator: string;
      satuan: string;
      arah: ArahIndikator;
      pelatihan_saran: string;
    }
  >;
}

export interface DivisiSummaryItem {
  divisi: Divisi;
  deskripsi: string;
  jumlah_karyawan: number;
  dinilai: number;
  rata_rata_skor: number;
  menunggu_persetujuan: number;
  perlu_pelatihan: number;
}

export interface DashboardSummaryData {
  periode: string;
  role: UserRole;
  scope_divisi: Divisi | null;
  total_karyawan: number;
  total_dinilai: number;
  rata_rata_skor: number;
  skor_tertinggi: { nama: string; divisi: Divisi; skor: number } | null;
  skor_terendah: { nama: string; divisi: Divisi; skor: number } | null;
  menunggu_persetujuan: number;
  perlu_pelatihan: number;
  promosi_menunggu: number;
  banding_terbuka: number;
  distribusi_kategori: Record<KpiKategori, number>;
  ringkasan_divisi: DivisiSummaryItem[];
  daftar_skor: KaryawanSkorSummary[];
  pelatihan_aktif: RekomendasiPelatihan[];
}

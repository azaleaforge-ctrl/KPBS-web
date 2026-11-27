-- Skema Database Relasional Lengkap Sistem KPI / MBO KPBS Pangalengan
-- 10 Tabel Inti dengan Flag Isolasi Data Demo (is_demo)

CREATE TABLE system_config (
  config_key        VARCHAR(50) PRIMARY KEY,
  data_mode         VARCHAR(16) NOT NULL DEFAULT 'DEMO' CHECK (data_mode IN ('DEMO', 'PRODUCTION')),
  active_period     VARCHAR(20) NOT NULL DEFAULT '2025-10',
  demo_wiped_at     TIMESTAMPTZ NULL,
  demo_wiped_by     UUID NULL,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE lokasi_kpbs (
  id_lokasi                 VARCHAR(16) PRIMARY KEY,
  nama_lokasi               VARCHAR(100) NOT NULL UNIQUE,
  target_penimbangan_harian NUMERIC(10,2) NOT NULL,
  is_demo                   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE karyawan (
  id_karyawan         VARCHAR(20) PRIMARY KEY,
  nama                VARCHAR(120) NOT NULL,
  divisi              VARCHAR(40) NOT NULL CHECK (divisi IN ('Produksi','Logistik','SPP','KMT','Kantor','Kendaraan')),
  jabatan             VARCHAR(80) NOT NULL,
  shift               VARCHAR(30) NOT NULL,
  lama_bekerja        VARCHAR(40) NOT NULL,
  id_lokasi           VARCHAR(16) NOT NULL REFERENCES lokasi_kpbs(id_lokasi),
  pendidikan_terakhir VARCHAR(60) NULL,
  alamat_rumah        TEXT NULL,
  nomor_telepon       VARCHAR(25) NULL,
  status_kepegawaian  VARCHAR(40) NULL,
  riwayat_pekerjaan   JSONB NOT NULL DEFAULT '[]'::jsonb,
  gaji_pokok          NUMERIC(14,2) NULL,
  is_demo             BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_karyawan_divisi ON karyawan(divisi);
CREATE INDEX idx_karyawan_demo ON karyawan(is_demo);

CREATE TABLE users (
  id_user        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_karyawan    VARCHAR(20) UNIQUE REFERENCES karyawan(id_karyawan) ON DELETE SET NULL,
  email          VARCHAR(120) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  role           VARCHAR(20) NOT NULL CHECK (
                   role IN ('ADMIN_HR','MANAJER','PENYULUH','KEPALA_DIVISI','ADMIN_KEUANGAN','KARYAWAN')
                 ),
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE indikator (
  id_indikator    VARCHAR(20) PRIMARY KEY,
  divisi          VARCHAR(40) NOT NULL,
  nama_indikator  VARCHAR(150) NOT NULL,
  bobot           NUMERIC(5,2) NOT NULL CHECK (bobot > 0 AND bobot <= 100),
  target          NUMERIC(10,2) NOT NULL,
  satuan          VARCHAR(30) NOT NULL,
  arah            VARCHAR(20) NOT NULL CHECK (arah IN ('higher_is_better','lower_is_better')),
  pelatihan_saran VARCHAR(160) NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo         BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX idx_indikator_divisi ON indikator(divisi);

CREATE TABLE penilaian (
  id_penilaian       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_karyawan        VARCHAR(20) NOT NULL REFERENCES karyawan(id_karyawan) ON DELETE CASCADE,
  id_indikator       VARCHAR(20) NOT NULL REFERENCES indikator(id_indikator),
  periode            VARCHAR(20) NOT NULL,
  granularity        VARCHAR(10) NOT NULL DEFAULT 'MONTHLY' CHECK (granularity IN ('DAILY','WEEKLY','MONTHLY')),
  target_snapshot    NUMERIC(10,2) NOT NULL,
  bobot_snapshot     NUMERIC(5,2) NOT NULL,
  realisasi          NUMERIC(10,2) NOT NULL,
  capaian_persen     NUMERIC(6,2) NOT NULL,
  skor               NUMERIC(6,2) NOT NULL,
  is_manual_override BOOLEAN NOT NULL DEFAULT FALSE,
  kategori           VARCHAR(20) NOT NULL CHECK (kategori IN ('Sangat Baik','Baik','Cukup','Kurang')),
  status             VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','SUBMITTED','APPROVED','REVISION')),
  catatan            TEXT NULL,
  dinilai_oleh       UUID NOT NULL REFERENCES users(id_user),
  disetujui_oleh     UUID NULL REFERENCES users(id_user),
  is_demo            BOOLEAN NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id_karyawan, id_indikator, periode, granularity)
);
CREATE INDEX idx_penilaian_karyawan_periode ON penilaian(id_karyawan, periode);

CREATE TABLE feedback_banding (
  id_feedback   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_penilaian  UUID NOT NULL REFERENCES penilaian(id_penilaian) ON DELETE CASCADE,
  pengirim_id   VARCHAR(20) NOT NULL REFERENCES karyawan(id_karyawan),
  tipe          VARCHAR(24) NOT NULL CHECK (tipe IN ('FEEDBACK_ATASAN','KEBERATAN_KARYAWAN')),
  rating        SMALLINT NULL CHECK (rating BETWEEN 1 AND 5),
  catatan       TEXT NOT NULL,
  tanggapan     TEXT NULL,
  status        VARCHAR(16) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_REVIEW','RESOLVED','REJECTED')),
  is_demo       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at   TIMESTAMPTZ NULL
);

CREATE TABLE audit_log (
  id_log        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entitas       VARCHAR(40) NOT NULL,
  entitas_id    VARCHAR(64) NOT NULL,
  divisi        VARCHAR(40) NULL,
  aksi          VARCHAR(40) NOT NULL,
  diubah_oleh   UUID NOT NULL REFERENCES users(id_user),
  nilai_sebelum JSONB NULL,
  nilai_sesudah JSONB NOT NULL,
  alasan        TEXT NULL,
  is_demo       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_divisi_time ON audit_log(divisi, created_at DESC);

CREATE TABLE pengajuan_promosi (
  id_promosi        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_karyawan       VARCHAR(20) NOT NULL REFERENCES karyawan(id_karyawan) ON DELETE CASCADE,
  diajukan_oleh     UUID NOT NULL REFERENCES users(id_user),
  jabatan_lama      VARCHAR(80) NOT NULL,
  jabatan_usulan    VARCHAR(80) NOT NULL,
  ringkasan_kpi     JSONB NOT NULL,
  status_alur       VARCHAR(24) NOT NULL DEFAULT 'MENUNGGU_PENYULUH'
                    CHECK (status_alur IN ('MENUNGGU_PENYULUH','MENUNGGU_MANAJER','APPROVED','REJECTED')),
  penyuluh_id       UUID NULL REFERENCES users(id_user),
  catatan_penyuluh  TEXT NULL,
  manajer_id        UUID NULL REFERENCES users(id_user),
  catatan_manajer   TEXT NULL,
  is_demo           BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rekomendasi_pelatihan (
  id_rekomendasi   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_karyawan      VARCHAR(20) NOT NULL REFERENCES karyawan(id_karyawan) ON DELETE CASCADE,
  periode          VARCHAR(20) NOT NULL,
  id_indikator     VARCHAR(20) NOT NULL REFERENCES indikator(id_indikator),
  nama_pelatihan   VARCHAR(160) NOT NULL,
  skor_pemicu      NUMERIC(6,2) NOT NULL,
  status           VARCHAR(16) NOT NULL DEFAULT 'ASSIGNED'
                   CHECK (status IN ('ASSIGNED','IN_PROGRESS','COMPLETED')),
  is_demo          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import type { BackupArchiveMeta, DatabaseStore } from '@/lib/types';
import { sha256Hex } from './crypto';
import {
  createInitialDemoDb,
  createMasterIndicators,
  createMasterLocations,
  createProductionAdminUser,
} from './seedData';

function resolveDataDir(): string {
  const explicitDir = process.env.KPBS_DATA_DIR?.trim();
  if (explicitDir) {
    return path.resolve(explicitDir);
  }
  if (
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY
  ) {
    return path.join(os.tmpdir(), 'kpbs-kpi-data');
  }
  return path.join(process.cwd(), 'data');
}

function resolvePaths() {
  const dataDir = resolveDataDir();
  return {
    dataDir,
    dbPath: path.join(dataDir, 'kpbs-db.json'),
    backupDir: path.join(dataDir, 'backups'),
  };
}

export function getDataDir(): string {
  return resolveDataDir();
}

const globalStore = globalThis as typeof globalThis & {
  __kpbsDbCache?: DatabaseStore;
  __kpbsBackupMemory?: Map<string, Buffer>;
};

function getMemoryBackups(): Map<string, Buffer> {
  if (!globalStore.__kpbsBackupMemory) {
    globalStore.__kpbsBackupMemory = new Map<string, Buffer>();
  }
  return globalStore.__kpbsBackupMemory;
}

let writeChain: Promise<unknown> = Promise.resolve();

function ensureDirs(): boolean {
  const { dataDir, backupDir } = resolvePaths();
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
    }
    if (!fs.existsSync(/*turbopackIgnore: true*/ backupDir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ backupDir, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function writeDbSync(db: DatabaseStore): void {
  globalStore.__kpbsDbCache = db;
  if (!ensureDirs()) {
    return;
  }
  const { dbPath } = resolvePaths();
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(/*turbopackIgnore: true*/ tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(/*turbopackIgnore: true*/ tmpPath, /*turbopackIgnore: true*/ dbPath);
  } catch (err) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ tmpPath)) {
        fs.unlinkSync(/*turbopackIgnore: true*/ tmpPath);
      }
    } catch {
      // ignore cleanup error
    }
    console.warn('[kpbs-db] Disk write failed, using in-memory store fallback:', err);
  }
}

export function ensureDbInitialized(): DatabaseStore {
  const { dbPath } = resolvePaths();
  if (ensureDirs() && fs.existsSync(/*turbopackIgnore: true*/ dbPath)) {
    try {
      const raw = fs.readFileSync(/*turbopackIgnore: true*/ dbPath, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseStore;
      globalStore.__kpbsDbCache = parsed;
      return parsed;
    } catch {
      // Fall back to memory cache or fresh initial seed below
    }
  }

  if (globalStore.__kpbsDbCache) {
    return globalStore.__kpbsDbCache;
  }

  const initial = createInitialDemoDb();
  writeDbSync(initial);
  return initial;
}

export async function readDb(): Promise<DatabaseStore> {
  await writeChain;
  return ensureDbInitialized();
}

export async function mutateDb<T>(
  mutator: (db: DatabaseStore) => T | Promise<T>
): Promise<T> {
  const run = writeChain.then(async () => {
    const db = ensureDbInitialized();
    const result = await mutator(db);
    db.system_config.updated_at = new Date().toISOString();
    writeDbSync(db);
    return result;
  });

  writeChain = run.catch(() => undefined);
  return run;
}

export function createBackupArchiveSync(
  db: DatabaseStore,
  prefix = 'backup_manual'
): BackupArchiveMeta {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '_',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  const filename = `${prefix}_${stamp}.json.gz`;

  const payload = {
    schema_version: 1,
    created_at: now.toISOString(),
    data_mode: db.system_config.data_mode,
    store: db,
  };
  const jsonBuf = Buffer.from(JSON.stringify(payload), 'utf8');
  const sha256 = sha256Hex(jsonBuf);
  const envelope = {
    ...payload,
    checksum_sha256: sha256,
  };
  const gzBuf = zlib.gzipSync(Buffer.from(JSON.stringify(envelope), 'utf8'));

  getMemoryBackups().set(filename, gzBuf);

  if (ensureDirs()) {
    const { backupDir } = resolvePaths();
    try {
      fs.writeFileSync(
        /*turbopackIgnore: true*/ path.join(backupDir, filename),
        gzBuf
      );
    } catch (err) {
      console.warn('[kpbs-db] Backup disk write failed, retained in memory:', err);
    }
  }

  return {
    filename,
    created_at: now.toISOString(),
    size_bytes: gzBuf.byteLength,
    sha256,
    data_mode: db.system_config.data_mode,
    total_karyawan: db.karyawan.length,
  };
}

export async function createBackupArchive(
  prefix = 'backup_manual'
): Promise<BackupArchiveMeta> {
  const db = await readDb();
  return createBackupArchiveSync(db, prefix);
}

function parseBackupMetadata(
  filename: string,
  gz: Buffer
): BackupArchiveMeta | null {
  try {
    const parsed = JSON.parse(zlib.gunzipSync(gz).toString('utf8')) as {
      created_at: string;
      data_mode: 'DEMO' | 'PRODUCTION';
      checksum_sha256: string;
      store: DatabaseStore;
    };
    return {
      filename,
      created_at: parsed.created_at,
      size_bytes: gz.byteLength,
      sha256: parsed.checksum_sha256,
      data_mode: parsed.data_mode,
      total_karyawan: parsed.store?.karyawan?.length ?? 0,
    };
  } catch {
    return null;
  }
}

export function listBackupArchives(): BackupArchiveMeta[] {
  const byName = new Map<string, BackupArchiveMeta>();

  if (ensureDirs()) {
    const { backupDir } = resolvePaths();
    try {
      const files = fs
        .readdirSync(/*turbopackIgnore: true*/ backupDir)
        .filter((f) => f.endsWith('.json.gz'));

      for (const filename of files) {
        try {
          const gz = fs.readFileSync(
            /*turbopackIgnore: true*/ path.join(backupDir, filename)
          );
          const meta = parseBackupMetadata(filename, gz);
          if (meta) {
            byName.set(filename, meta);
          }
        } catch {
          // skip corrupt archive entry
        }
      }
    } catch {
      // ignore disk listing error and rely on memory backups
    }
  }

  for (const [filename, gz] of getMemoryBackups().entries()) {
    if (!byName.has(filename)) {
      const meta = parseBackupMetadata(filename, gz);
      if (meta) {
        byName.set(filename, meta);
      }
    }
  }

  return Array.from(byName.values()).sort((a, b) =>
    b.filename.localeCompare(a.filename)
  );
}

export function getBackupFileBuffer(filename: string): Buffer | null {
  const safeName = path.basename(filename);
  if (ensureDirs()) {
    const { backupDir } = resolvePaths();
    const fullPath = path.join(backupDir, safeName);
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ fullPath)) {
        return fs.readFileSync(/*turbopackIgnore: true*/ fullPath);
      }
    } catch {
      // fall through to memory cache
    }
  }
  return getMemoryBackups().get(safeName) ?? null;
}

export async function restoreBackupArchive(
  gzBuffer: Buffer
): Promise<{ preRestoreBackup: BackupArchiveMeta; restoredKaryawan: number }> {
  let parsed: {
    schema_version?: number;
    checksum_sha256?: string;
    created_at?: string;
    data_mode?: 'DEMO' | 'PRODUCTION';
    store?: DatabaseStore;
  };

  try {
    const rawJson = zlib.gunzipSync(gzBuffer).toString('utf8');
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  if (!parsed.store || !parsed.checksum_sha256 || !parsed.store.system_config) {
    throw new Error('INVALID_BACKUP_SCHEMA');
  }

  const verifyPayload = {
    schema_version: parsed.schema_version,
    created_at: parsed.created_at,
    data_mode: parsed.data_mode,
    store: parsed.store,
  };
  const actualHash = sha256Hex(Buffer.from(JSON.stringify(verifyPayload), 'utf8'));
  if (actualHash !== parsed.checksum_sha256) {
    throw new Error('CHECKSUM_MISMATCH');
  }

  return mutateDb((currentDb) => {
    const preRestoreBackup = createBackupArchiveSync(currentDb, 'backup_pre_restore');
    const restored = parsed.store!;
    currentDb.system_config = restored.system_config;
    currentDb.lokasi_kpbs = restored.lokasi_kpbs;
    currentDb.karyawan = restored.karyawan;
    currentDb.users = restored.users;
    currentDb.indikator = restored.indikator;
    currentDb.penilaian = restored.penilaian;
    currentDb.feedback_banding = restored.feedback_banding;
    currentDb.audit_log = restored.audit_log;
    currentDb.pengajuan_promosi = restored.pengajuan_promosi;
    currentDb.rekomendasi_pelatihan = restored.rekomendasi_pelatihan;
    return {
      preRestoreBackup,
      restoredKaryawan: currentDb.karyawan.length,
    };
  });
}

export async function wipeDemoData(options: {
  actorUserId: string;
  keepMasterIndicators: boolean;
  keepLocations: boolean;
}): Promise<{
  preWipeBackup: BackupArchiveMeta;
  removedKaryawan: number;
  removedPenilaian: number;
}> {
  return mutateDb((db) => {
    const preWipeBackup = createBackupArchiveSync(db, 'backup_pre_wipe');

    const removedKaryawan = db.karyawan.filter((k) => k.is_demo).length;
    const removedPenilaian = db.penilaian.filter((p) => p.is_demo).length;

    db.rekomendasi_pelatihan = db.rekomendasi_pelatihan.filter((r) => !r.is_demo);
    db.feedback_banding = db.feedback_banding.filter((f) => !f.is_demo);
    db.pengajuan_promosi = db.pengajuan_promosi.filter((p) => !p.is_demo);
    db.penilaian = db.penilaian.filter((p) => !p.is_demo);
    db.audit_log = db.audit_log.filter((a) => !a.is_demo);
    db.users = db.users.filter((u) => !u.is_demo);
    db.karyawan = db.karyawan.filter((k) => !k.is_demo);

    if (options.keepMasterIndicators) {
      db.indikator = db.indikator.map((ind) => ({ ...ind, is_demo: false }));
      if (db.indikator.length === 0) {
        db.indikator = createMasterIndicators(false);
      }
    } else {
      db.indikator = db.indikator.filter((i) => !i.is_demo);
    }

    if (options.keepLocations) {
      db.lokasi_kpbs = db.lokasi_kpbs.map((loc) => ({ ...loc, is_demo: false }));
      if (db.lokasi_kpbs.length === 0) {
        db.lokasi_kpbs = createMasterLocations(false);
      }
    } else {
      db.lokasi_kpbs = db.lokasi_kpbs.filter((l) => !l.is_demo);
    }

    // Pastikan akun Admin HR produksi selalu tersedia
    if (!db.users.some((u) => u.role === 'ADMIN_HR' && !u.is_demo)) {
      db.users.push(createProductionAdminUser());
    }

    const now = new Date().toISOString();
    db.system_config.data_mode = 'PRODUCTION';
    db.system_config.demo_wiped_at = now;
    db.system_config.demo_wiped_by = options.actorUserId;
    db.system_config.updated_at = now;

    db.audit_log.unshift({
      id_log: `log-wipe-${Date.now()}`,
      entitas: 'system_config',
      entitas_id: 'global',
      divisi: null,
      aksi: 'WIPE_DEMO',
      diubah_oleh: options.actorUserId,
      nilai_sebelum: { data_mode: 'DEMO', karyawan_demo: removedKaryawan },
      nilai_sesudah: {
        data_mode: 'PRODUCTION',
        keep_indicators: options.keepMasterIndicators,
        keep_locations: options.keepLocations,
      },
      alasan: 'Pembersihan data demo untuk transisi penuh ke data asli KPBS Pangalengan.',
      is_demo: false,
      created_at: now,
    });

    return { preWipeBackup, removedKaryawan, removedPenilaian };
  });
}

export async function reseedDemoData(): Promise<DatabaseStore> {
  return mutateDb((db) => {
    const fresh = createInitialDemoDb();
    db.system_config = fresh.system_config;
    db.lokasi_kpbs = fresh.lokasi_kpbs;
    db.karyawan = fresh.karyawan;
    db.users = fresh.users;
    db.indikator = fresh.indikator;
    db.penilaian = fresh.penilaian;
    db.feedback_banding = fresh.feedback_banding;
    db.audit_log = fresh.audit_log;
    db.pengajuan_promosi = fresh.pengajuan_promosi;
    db.rekomendasi_pelatihan = fresh.rekomendasi_pelatihan;
    return db;
  });
}

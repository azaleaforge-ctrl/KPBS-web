import { wipeDemoData, readDb } from '../src/server/db';

async function main() {
  const db = await readDb();
  const admin = db.users.find((u) => u.role === 'ADMIN_HR' && !u.is_demo) ?? db.users[0];
  const result = await wipeDemoData({
    actorUserId: admin?.id_user ?? 'cli-admin',
    keepMasterIndicators: true,
    keepLocations: true,
  });
  console.log(
    `[KPBS] Data demo berhasil dibersihkan (${result.removedKaryawan} karyawan, ${result.removedPenilaian} baris penilaian). Backup pra-hapus: ${result.preWipeBackup.filename}`
  );
}

main().catch((err) => {
  console.error('[KPBS] Gagal membersihkan data demo:', err);
  process.exit(1);
});

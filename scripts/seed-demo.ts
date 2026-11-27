import { reseedDemoData } from '../src/server/db';

async function main() {
  const db = await reseedDemoData();
  console.log(
    `[KPBS] Data demo berhasil dimuat: ${db.karyawan.length} karyawan, ${db.indikator.length} indikator, mode=${db.system_config.data_mode}`
  );
}

main().catch((err) => {
  console.error('[KPBS] Gagal memuat data demo:', err);
  process.exit(1);
});

import { jsonOk } from '@/server/auth';
import { readDb } from '@/server/db';

export async function GET() {
  const db = await readDb();
  const demoEmployeesCount = db.karyawan.filter((k) => k.is_demo).length;
  const prodEmployeesCount = db.karyawan.filter((k) => !k.is_demo).length;

  return jsonOk(
    {
      dataMode: db.system_config.data_mode,
      activePeriod: db.system_config.active_period,
      demoWipedAt: db.system_config.demo_wiped_at,
      counts: {
        totalKaryawan: db.karyawan.length,
        demoKaryawan: demoEmployeesCount,
        produksiKaryawan: prodEmployeesCount,
        totalIndikator: db.indikator.length,
        totalLokasi: db.lokasi_kpbs.length,
        totalPenilaian: db.penilaian.length,
      },
      lokasi: db.lokasi_kpbs,
    },
    db
  );
}

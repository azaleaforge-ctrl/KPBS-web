import { NextRequest } from 'next/server';
import type { Granularity } from '@/lib/types';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';
import {
  buildEmployeeSummaries,
  ensureTrainingRecommendationsForPeriod,
} from '@/server/domain';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['MANAJER']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { periode?: string; granularity?: Granularity } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const refRow = auth.db.penilaian.find((p) => p.id_penilaian === id);
  const idKaryawan = refRow ? refRow.id_karyawan : id;
  const periode =
    refRow?.periode ?? body.periode ?? auth.db.system_config.active_period;
  const granularity: Granularity =
    refRow?.granularity ?? body.granularity ?? 'MONTHLY';

  const karyawan = auth.db.karyawan.find((k) => k.id_karyawan === idKaryawan);
  if (!karyawan) {
    return jsonError('NOT_FOUND', 'Penilaian karyawan tidak ditemukan.', 404, auth.db);
  }

  const rows = auth.db.penilaian.filter(
    (p) =>
      p.id_karyawan === idKaryawan &&
      p.periode === periode &&
      p.granularity === granularity
  );
  if (rows.length === 0) {
    return jsonError('NOT_FOUND', 'Baris penilaian tidak ditemukan.', 404, auth.db);
  }

  await mutateDb((db) => {
    const now = new Date().toISOString();
    let totalSkor = 0;
    for (const p of db.penilaian) {
      if (
        p.id_karyawan === idKaryawan &&
        p.periode === periode &&
        p.granularity === granularity
      ) {
        p.status = 'APPROVED';
        p.disetujui_oleh = auth.user.id_user;
        p.updated_at = now;
        totalSkor += p.skor;
      }
    }

    ensureTrainingRecommendationsForPeriod(db, idKaryawan, periode);

    db.audit_log.unshift({
      id_log: `log-approve-${Date.now()}`,
      entitas: 'penilaian',
      entitas_id: `${idKaryawan}-${periode}`,
      divisi: karyawan.divisi,
      aksi: 'APPROVE_KPI',
      diubah_oleh: auth.user.id_user,
      nilai_sebelum: { status: rows[0].status, total_skor: Math.round(totalSkor * 10) / 10 },
      nilai_sesudah: { status: 'APPROVED', total_skor: Math.round(totalSkor * 10) / 10 },
      alasan: `Persetujuan resmi Manajer untuk periode ${periode}.`,
      is_demo: db.system_config.data_mode === 'DEMO',
      created_at: now,
    });
  });

  const latestDb = await readDb();
  const summary =
    buildEmployeeSummaries(latestDb, {
      periode,
      granularity,
      idKaryawan,
    })[0] ?? null;

  return jsonOk({ summary }, latestDb);
}

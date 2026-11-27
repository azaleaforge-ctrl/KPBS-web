import { NextRequest } from 'next/server';
import { round2 } from '@/lib/mbo';
import type { Granularity } from '@/lib/types';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';
import { buildEmployeeSummaries } from '@/server/domain';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['ADMIN_HR', 'KEPALA_DIVISI']);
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
    return jsonError('NOT_FOUND', 'Data penilaian karyawan tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KEPALA_DIVISI' &&
    auth.user.divisi !== karyawan.divisi
  ) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh mengirim penilaian divisinya sendiri.',
      403,
      auth.db
    );
  }

  const rows = auth.db.penilaian.filter(
    (p) =>
      p.id_karyawan === idKaryawan &&
      p.periode === periode &&
      p.granularity === granularity
  );

  if (rows.length === 0) {
    return jsonError(
      'NO_ASSESSMENT_ROWS',
      'Simpan draft realisasi terlebih dahulu sebelum mengirim ke Manajer.',
      422,
      auth.db
    );
  }

  const totalBobot = round2(rows.reduce((s, r) => s + r.bobot_snapshot, 0));
  if (Math.abs(totalBobot - 100) >= 0.001) {
    return jsonError(
      'WEIGHT_NOT_100',
      `Total bobot penilaian adalah ${totalBobot}%. Lengkapi seluruh indikator divisi agar mencapai 100%.`,
      422,
      auth.db
    );
  }

  await mutateDb((db) => {
    const now = new Date().toISOString();
    for (const p of db.penilaian) {
      if (
        p.id_karyawan === idKaryawan &&
        p.periode === periode &&
        p.granularity === granularity
      ) {
        p.status = 'SUBMITTED';
        p.updated_at = now;
      }
    }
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

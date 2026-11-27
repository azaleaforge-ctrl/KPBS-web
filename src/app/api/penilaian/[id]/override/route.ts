import { NextRequest } from 'next/server';
import { z } from 'zod';
import { classifyKategori, round1 } from '@/lib/mbo';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';
import {
  buildEmployeeSummaries,
  ensureTrainingRecommendationsForPeriod,
} from '@/server/domain';

const overrideSchema = z.object({
  skorBaru: z
    .number()
    .min(0, 'Skor baru tidak boleh kurang dari 0.')
    .max(120, 'Skor maksimal adalah 120.'),
  realisasiBaru: z.number().min(0).optional(),
  alasan: z.string().trim(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['MANAJER', 'ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = overrideSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input override tidak valid.',
      400,
      auth.db
    );
  }

  if (parsed.data.alasan.trim().length < 10) {
    return jsonError(
      'OVERRIDE_REASON_REQUIRED',
      'Alasan koreksi manual wajib diisi minimal 10 karakter.',
      422,
      auth.db
    );
  }

  const targetRow = auth.db.penilaian.find((p) => p.id_penilaian === id);
  if (!targetRow) {
    return jsonError('NOT_FOUND', 'Baris penilaian tidak ditemukan.', 404, auth.db);
  }

  const karyawan = auth.db.karyawan.find(
    (k) => k.id_karyawan === targetRow.id_karyawan
  );

  await mutateDb((db) => {
    const now = new Date().toISOString();
    const row = db.penilaian.find((p) => p.id_penilaian === id);
    if (!row) return;

    const nilaiSebelum = {
      realisasi: row.realisasi,
      skor: row.skor,
      kategori: row.kategori,
    };

    const maxIndicatorScore = round1((120 * row.bobot_snapshot) / 100);
    const clampedSkor = round1(Math.min(parsed.data.skorBaru, maxIndicatorScore));

    if (parsed.data.realisasiBaru !== undefined) {
      row.realisasi = parsed.data.realisasiBaru;
    }
    row.skor = clampedSkor;
    row.capaian_persen =
      row.bobot_snapshot > 0
        ? round1((clampedSkor / row.bobot_snapshot) * 100)
        : row.capaian_persen;
    row.is_manual_override = true;
    row.updated_at = now;

    // Hitung ulang total skor & kategori karyawan pada periode tersebut
    const siblings = db.penilaian.filter(
      (p) =>
        p.id_karyawan === row.id_karyawan &&
        p.periode === row.periode &&
        p.granularity === row.granularity
    );
    const totalSkor = round1(siblings.reduce((s, r) => s + r.skor, 0));
    const newKategori = classifyKategori(totalSkor);
    for (const s of siblings) {
      s.kategori = newKategori;
      s.updated_at = now;
    }

    ensureTrainingRecommendationsForPeriod(db, row.id_karyawan, row.periode);

    db.audit_log.unshift({
      id_log: `log-ovr-${Date.now()}`,
      entitas: 'penilaian',
      entitas_id: row.id_penilaian,
      divisi: karyawan?.divisi ?? null,
      aksi: 'OVERRIDE_NILAI',
      diubah_oleh: auth.user.id_user,
      nilai_sebelum: nilaiSebelum,
      nilai_sesudah: {
        realisasi: row.realisasi,
        skor: row.skor,
        total_skor: totalSkor,
        kategori: newKategori,
      },
      alasan: parsed.data.alasan.trim(),
      is_demo: db.system_config.data_mode === 'DEMO',
      created_at: now,
    });
  });

  const latestDb = await readDb();
  const summary =
    buildEmployeeSummaries(latestDb, {
      periode: targetRow.periode,
      granularity: targetRow.granularity,
      idKaryawan: targetRow.id_karyawan,
    })[0] ?? null;

  return jsonOk({ summary }, latestDb);
}

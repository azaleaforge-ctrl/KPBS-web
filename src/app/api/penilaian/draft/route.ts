import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  calculateCapaian,
  calculateSkorIndikator,
  classifyKategori,
  round1,
} from '@/lib/mbo';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';
import { buildEmployeeSummaries } from '@/server/domain';

const draftSchema = z.object({
  id_karyawan: z.string().min(1),
  periode: z.string().min(4),
  granularity: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).default('MONTHLY'),
  id_lokasi: z.string().optional(),
  catatan: z.string().nullable().optional(),
  items: z
    .array(
      z.object({
        id_indikator: z.string().min(1),
        realisasi: z.number().min(0, 'Realisasi tidak boleh bernilai negatif.'),
        catatan: z.string().nullable().optional(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR', 'KEPALA_DIVISI']);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = draftSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input penilaian tidak valid.',
      400,
      auth.db
    );
  }

  const data = parsed.data;
  const karyawan = auth.db.karyawan.find((k) => k.id_karyawan === data.id_karyawan);
  if (!karyawan) {
    return jsonError('NOT_FOUND', 'Karyawan tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KEPALA_DIVISI' &&
    auth.user.divisi !== karyawan.divisi
  ) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh menilai karyawan di divisinya sendiri.',
      403,
      auth.db
    );
  }

  const divIndicators = auth.db.indikator.filter(
    (i) => i.divisi === karyawan.divisi && i.is_active
  );
  const indMap = new Map(divIndicators.map((i) => [i.id_indikator, i]));

  await mutateDb((db) => {
    const now = new Date().toISOString();
    const computed = data.items
      .filter((i) => indMap.has(i.id_indikator))
      .map((item) => {
        const ind = indMap.get(item.id_indikator)!;
        const capaian = calculateCapaian(item.realisasi, ind.target, ind.arah);
        const skor = calculateSkorIndikator(capaian, ind.bobot);
        return {
          ind,
          realisasi: item.realisasi,
          capaian,
          skor,
          catatan: item.catatan ?? data.catatan ?? null,
        };
      });

    const totalSkor = round1(computed.reduce((s, r) => s + r.skor, 0));
    const kategori = classifyKategori(totalSkor);

    for (const row of computed) {
      const idx = db.penilaian.findIndex(
        (p) =>
          p.id_karyawan === karyawan.id_karyawan &&
          p.id_indikator === row.ind.id_indikator &&
          p.periode === data.periode &&
          p.granularity === data.granularity
      );

      if (idx >= 0) {
        db.penilaian[idx] = {
          ...db.penilaian[idx],
          id_lokasi: data.id_lokasi ?? karyawan.id_lokasi,
          target_snapshot: row.ind.target,
          bobot_snapshot: row.ind.bobot,
          realisasi: row.realisasi,
          capaian_persen: row.capaian,
          skor: row.skor,
          kategori,
          status: 'DRAFT',
          catatan: row.catatan,
          dinilai_oleh: auth.user.id_user,
          updated_at: now,
        };
      } else {
        db.penilaian.push({
          id_penilaian: `pen-${karyawan.id_karyawan}-${data.periode}-${data.granularity}-${row.ind.id_indikator}`,
          id_karyawan: karyawan.id_karyawan,
          id_indikator: row.ind.id_indikator,
          periode: data.periode,
          granularity: data.granularity,
          id_lokasi: data.id_lokasi ?? karyawan.id_lokasi,
          target_snapshot: row.ind.target,
          bobot_snapshot: row.ind.bobot,
          realisasi: row.realisasi,
          capaian_persen: row.capaian,
          skor: row.skor,
          is_manual_override: false,
          kategori,
          status: 'DRAFT',
          catatan: row.catatan,
          dinilai_oleh: auth.user.id_user,
          disetujui_oleh: null,
          is_demo: db.system_config.data_mode === 'DEMO',
          created_at: now,
          updated_at: now,
        });
      }
    }
  });

  const latestDb = await readDb();
  const summary =
    buildEmployeeSummaries(latestDb, {
      periode: data.periode,
      granularity: data.granularity,
      idKaryawan: karyawan.id_karyawan,
    })[0] ?? null;

  return jsonOk({ summary }, latestDb, 200);
}

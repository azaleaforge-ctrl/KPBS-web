import { NextRequest } from 'next/server';
import { z } from 'zod';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const periode =
    req.nextUrl.searchParams.get('periode') || auth.db.system_config.active_period;
  const empMap = new Map(auth.db.karyawan.map((k) => [k.id_karyawan, k]));
  const indMap = new Map(auth.db.indikator.map((i) => [i.id_indikator, i]));

  const items = auth.db.rekomendasi_pelatihan
    .filter((r) => {
      if (r.periode !== periode) return false;
      if (auth.user.role === 'KARYAWAN') {
        return r.id_karyawan === auth.user.id_karyawan;
      }
      if (auth.user.role === 'KEPALA_DIVISI') {
        return empMap.get(r.id_karyawan)?.divisi === auth.user.divisi;
      }
      return true;
    })
    .map((r) => ({
      ...r,
      nama_karyawan: empMap.get(r.id_karyawan)?.nama ?? r.id_karyawan,
      divisi: empMap.get(r.id_karyawan)?.divisi,
      nama_indikator: indMap.get(r.id_indikator)?.nama_indikator ?? r.id_indikator,
    }));

  return jsonOk({ items }, auth.db);
}

const updateStatusSchema = z.object({
  id_rekomendasi: z.string().min(1),
  status: z.enum(['ASSIGNED', 'IN_PROGRESS', 'COMPLETED']),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR', 'KEPALA_DIVISI', 'KARYAWAN']);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('VALIDATION_ERROR', 'Status pelatihan tidak valid.', 400, auth.db);
  }

  const existing = auth.db.rekomendasi_pelatihan.find(
    (r) => r.id_rekomendasi === parsed.data.id_rekomendasi
  );
  if (!existing) {
    return jsonError('NOT_FOUND', 'Rekomendasi pelatihan tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KARYAWAN' &&
    existing.id_karyawan !== auth.user.id_karyawan
  ) {
    return jsonError('FORBIDDEN', 'Akses ditolak.', 403, auth.db);
  }

  const updated = await mutateDb((db) => {
    const rec = db.rekomendasi_pelatihan.find(
      (r) => r.id_rekomendasi === parsed.data.id_rekomendasi
    );
    if (!rec) return null;
    rec.status = parsed.data.status;
    return rec;
  });

  const latestDb = await readDb();
  return jsonOk({ item: updated }, latestDb);
}

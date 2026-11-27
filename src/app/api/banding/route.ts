import { NextRequest } from 'next/server';
import { z } from 'zod';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

const createBandingSchema = z.object({
  id_penilaian: z.string().min(1, 'Pilih indikator yang disengketakan.'),
  catatan: z.string().trim().min(10, 'Kronologi keberatan minimal 10 karakter.'),
  tipe: z.enum(['KEBERATAN_KARYAWAN', 'FEEDBACK_ATASAN']).optional(),
  rating: z.number().min(1).max(5).nullable().optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const empMap = new Map(auth.db.karyawan.map((k) => [k.id_karyawan, k]));
  const penMap = new Map(auth.db.penilaian.map((p) => [p.id_penilaian, p]));
  const indMap = new Map(auth.db.indikator.map((i) => [i.id_indikator, i]));

  const items = auth.db.feedback_banding
    .filter((f) => {
      const emp = empMap.get(f.id_karyawan);
      if (auth.user.role === 'KARYAWAN') {
        return f.id_karyawan === auth.user.id_karyawan;
      }
      if (auth.user.role === 'KEPALA_DIVISI') {
        return emp?.divisi === auth.user.divisi;
      }
      return true;
    })
    .map((f) => {
      const emp = empMap.get(f.id_karyawan);
      const pen = penMap.get(f.id_penilaian);
      const ind = pen ? indMap.get(pen.id_indikator) : undefined;
      return {
        ...f,
        nama_karyawan: emp?.nama ?? f.id_karyawan,
        divisi: emp?.divisi,
        nama_indikator: ind?.nama_indikator ?? 'Indikator KPI',
        periode: pen?.periode ?? auth.db.system_config.active_period,
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return jsonOk({ items }, auth.db);
}

export async function POST(req: NextRequest) {
  const auth = await requireSession(['KARYAWAN', 'KEPALA_DIVISI', 'ADMIN_HR']);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = createBandingSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input keberatan tidak valid.',
      400,
      auth.db
    );
  }

  const pen = auth.db.penilaian.find(
    (p) => p.id_penilaian === parsed.data.id_penilaian
  );
  if (!pen) {
    return jsonError('NOT_FOUND', 'Item penilaian tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KARYAWAN' &&
    pen.id_karyawan !== auth.user.id_karyawan
  ) {
    return jsonError(
      'FORBIDDEN',
      'Anda hanya dapat mengajukan banding untuk penilaian Anda sendiri.',
      403,
      auth.db
    );
  }

  const created = await mutateDb((db) => {
    const item = {
      id_feedback: `bnd-${Date.now()}`,
      id_penilaian: pen.id_penilaian,
      id_karyawan: pen.id_karyawan,
      pengirim_id: auth.user.id_karyawan ?? auth.user.id_user,
      tipe:
        parsed.data.tipe ??
        (auth.user.role === 'KARYAWAN'
          ? 'KEBERATAN_KARYAWAN'
          : 'FEEDBACK_ATASAN'),
      rating: parsed.data.rating ?? null,
      catatan: parsed.data.catatan,
      tanggapan: null,
      status: 'OPEN' as const,
      is_demo: db.system_config.data_mode === 'DEMO',
      created_at: new Date().toISOString(),
      resolved_at: null,
    };
    db.feedback_banding.unshift(item);
    return item;
  });

  const latestDb = await readDb();
  return jsonOk({ item: created }, latestDb, 201);
}

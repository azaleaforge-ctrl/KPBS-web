import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  jsonError,
  jsonOk,
  requireSession,
  serializeKaryawan,
} from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

const profilOpsionalSchema = z.object({
  pendidikan_terakhir: z.string().trim().max(80).nullable().optional(),
  alamat_rumah: z.string().trim().max(300).nullable().optional(),
  nomor_telepon: z.string().trim().max(30).nullable().optional(),
  status_kepegawaian: z.string().trim().max(60).nullable().optional(),
  riwayat_pekerjaan: z
    .array(
      z.object({
        periode: z.string().trim().min(1),
        jabatan: z.string().trim().min(1),
        divisi: z.string().trim().min(1),
        catatan: z.string().trim().optional(),
      })
    )
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['ADMIN_HR', 'KARYAWAN']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (
    auth.user.role === 'KARYAWAN' &&
    auth.user.id_karyawan?.toUpperCase() !== id.toUpperCase()
  ) {
    return jsonError(
      'FORBIDDEN',
      'Anda hanya dapat memperbarui profil pribadi Anda sendiri.',
      403,
      auth.db
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = profilOpsionalSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input profil tidak valid.',
      400,
      auth.db
    );
  }

  const updated = await mutateDb((db) => {
    const idx = db.karyawan.findIndex(
      (k) => k.id_karyawan.toUpperCase() === id.toUpperCase()
    );
    if (idx < 0) return null;
    const current = db.karyawan[idx];
    const patch = parsed.data;
    db.karyawan[idx] = {
      ...current,
      ...(patch.pendidikan_terakhir !== undefined
        ? { pendidikan_terakhir: patch.pendidikan_terakhir }
        : {}),
      ...(patch.alamat_rumah !== undefined
        ? { alamat_rumah: patch.alamat_rumah }
        : {}),
      ...(patch.nomor_telepon !== undefined
        ? { nomor_telepon: patch.nomor_telepon }
        : {}),
      ...(patch.status_kepegawaian !== undefined
        ? { status_kepegawaian: patch.status_kepegawaian }
        : {}),
      ...(patch.riwayat_pekerjaan !== undefined
        ? { riwayat_pekerjaan: patch.riwayat_pekerjaan }
        : {}),
      updated_at: new Date().toISOString(),
    };
    return db.karyawan[idx];
  });

  if (!updated) {
    return jsonError('NOT_FOUND', 'Karyawan tidak ditemukan.', 404, auth.db);
  }

  const latestDb = await readDb();
  const lokasiMap = new Map(
    latestDb.lokasi_kpbs.map((l) => [l.id_lokasi, l.nama_lokasi])
  );
  return jsonOk(
    { item: serializeKaryawan(updated, auth.user, lokasiMap) },
    latestDb
  );
}

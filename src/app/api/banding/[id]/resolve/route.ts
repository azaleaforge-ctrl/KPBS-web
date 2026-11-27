import { NextRequest } from 'next/server';
import { z } from 'zod';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

const resolveSchema = z.object({
  status: z.enum(['IN_REVIEW', 'RESOLVED', 'REJECTED']),
  tanggapan: z.string().trim().min(5, 'Tanggapan penyelesaian minimal 5 karakter.'),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['ADMIN_HR', 'MANAJER', 'KEPALA_DIVISI']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = auth.db.feedback_banding.find((f) => f.id_feedback === id);
  if (!existing) {
    return jsonError('NOT_FOUND', 'Tiket banding tidak ditemukan.', 404, auth.db);
  }

  const targetEmp = auth.db.karyawan.find(
    (k) => k.id_karyawan === existing.id_karyawan
  );
  if (
    auth.user.role === 'KEPALA_DIVISI' &&
    targetEmp?.divisi !== auth.user.divisi
  ) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh menanggapi banding di divisinya sendiri.',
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

  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Tanggapan tidak valid.',
      400,
      auth.db
    );
  }

  const updated = await mutateDb((db) => {
    const item = db.feedback_banding.find((f) => f.id_feedback === id);
    if (!item) return null;
    item.status = parsed.data.status;
    item.tanggapan = parsed.data.tanggapan;
    item.resolved_at =
      parsed.data.status === 'RESOLVED' || parsed.data.status === 'REJECTED'
        ? new Date().toISOString()
        : null;
    return item;
  });

  const latestDb = await readDb();
  return jsonOk({ item: updated }, latestDb);
}

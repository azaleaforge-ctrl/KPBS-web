import { NextRequest } from 'next/server';
import { z } from 'zod';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

const targetSchema = z.object({
  target: z.number().positive('Target harus bernilai lebih dari 0.'),
  alasan: z.string().trim().optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['ADMIN_HR', 'KEPALA_DIVISI']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = auth.db.indikator.find((i) => i.id_indikator === id);
  if (!existing) {
    return jsonError('NOT_FOUND', 'Indikator KPI tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KEPALA_DIVISI' &&
    auth.user.divisi !== existing.divisi
  ) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh mengubah target indikator divisinya sendiri.',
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

  const parsed = targetSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Target tidak valid.',
      400,
      auth.db
    );
  }

  const updated = await mutateDb((db) => {
    const ind = db.indikator.find((i) => i.id_indikator === id);
    if (!ind) return null;
    const prevTarget = ind.target;
    ind.target = parsed.data.target;

    db.audit_log.unshift({
      id_log: `log-target-${Date.now()}`,
      entitas: 'indikator',
      entitas_id: ind.id_indikator,
      divisi: ind.divisi,
      aksi: 'UBAH_TARGET',
      diubah_oleh: auth.user.id_user,
      nilai_sebelum: { target: prevTarget, satuan: ind.satuan },
      nilai_sesudah: { target: ind.target, satuan: ind.satuan },
      alasan:
        parsed.data.alasan ||
        `Penyesuaian target indikator ${ind.nama_indikator}.`,
      is_demo: db.system_config.data_mode === 'DEMO',
      created_at: new Date().toISOString(),
    });

    return ind;
  });

  const latestDb = await readDb();
  return jsonOk({ item: updated }, latestDb);
}

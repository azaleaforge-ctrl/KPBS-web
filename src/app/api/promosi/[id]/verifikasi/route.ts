import { NextRequest } from 'next/server';
import { z } from 'zod';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

const verifikasiSchema = z.object({
  keputusan: z.enum(['SETUJU', 'TOLAK']),
  catatan: z.string().trim().min(5, 'Catatan verifikasi minimal 5 karakter.'),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession(['PENYULUH', 'MANAJER']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = auth.db.pengajuan_promosi.find((p) => p.id_promosi === id);
  if (!existing) {
    return jsonError('NOT_FOUND', 'Pengajuan promosi tidak ditemukan.', 404, auth.db);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = verifikasiSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input verifikasi tidak valid.',
      400,
      auth.db
    );
  }

  if (
    auth.user.role === 'PENYULUH' &&
    existing.status_alur !== 'MENUNGGU_PENYULUH'
  ) {
    return jsonError(
      'INVALID_STATE_TRANSITION',
      'Pengajuan ini tidak berada pada tahap verifikasi Penyuluh.',
      422,
      auth.db
    );
  }

  if (
    auth.user.role === 'MANAJER' &&
    existing.status_alur !== 'MENUNGGU_MANAJER'
  ) {
    return jsonError(
      'INVALID_STATE_TRANSITION',
      'Pengajuan ini harus melewati verifikasi Penyuluh sebelum diputus Manajer.',
      422,
      auth.db
    );
  }

  const updated = await mutateDb((db) => {
    const now = new Date().toISOString();
    const promo = db.pengajuan_promosi.find((p) => p.id_promosi === id);
    if (!promo) return null;

    if (auth.user.role === 'PENYULUH') {
      promo.penyuluh_id = auth.user.id_user;
      promo.catatan_penyuluh = parsed.data.catatan;
      promo.status_alur =
        parsed.data.keputusan === 'SETUJU' ? 'MENUNGGU_MANAJER' : 'REJECTED';
      promo.updated_at = now;
      return promo;
    }

    promo.manajer_id = auth.user.id_user;
    promo.catatan_manajer = parsed.data.catatan;
    promo.status_alur =
      parsed.data.keputusan === 'SETUJU' ? 'APPROVED' : 'REJECTED';
    promo.updated_at = now;

    if (parsed.data.keputusan === 'SETUJU') {
      const emp = db.karyawan.find((k) => k.id_karyawan === promo.id_karyawan);
      if (emp) {
        const oldJabatan = emp.jabatan;
        emp.jabatan = promo.jabatan_usulan;
        emp.riwayat_pekerjaan.unshift({
          periode: db.system_config.active_period,
          jabatan: promo.jabatan_usulan,
          divisi: emp.divisi,
          catatan: `Promosi disetujui Manajer dari ${oldJabatan}.`,
        });
        emp.updated_at = now;

        db.audit_log.unshift({
          id_log: `log-promo-${Date.now()}`,
          entitas: 'karyawan',
          entitas_id: emp.id_karyawan,
          divisi: emp.divisi,
          aksi: 'APPROVE_PROMOSI',
          diubah_oleh: auth.user.id_user,
          nilai_sebelum: { jabatan: oldJabatan },
          nilai_sesudah: { jabatan: promo.jabatan_usulan },
          alasan: parsed.data.catatan,
          is_demo: db.system_config.data_mode === 'DEMO',
          created_at: now,
        });
      }
    }

    return promo;
  });

  const latestDb = await readDb();
  return jsonOk({ item: updated }, latestDb);
}

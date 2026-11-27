import { NextRequest } from 'next/server';
import { z } from 'zod';
import { classifyKategori, round1 } from '@/lib/mbo';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';
import { buildTrendSeries } from '@/server/domain';

const createPromosiSchema = z.object({
  id_karyawan: z.string().min(1, 'Karyawan wajib dipilih.'),
  jabatan_usulan: z.string().trim().min(2, 'Jabatan usulan wajib diisi.'),
});

export async function GET() {
  const auth = await requireSession([
    'ADMIN_HR',
    'MANAJER',
    'KEPALA_DIVISI',
    'PENYULUH',
  ]);
  if (!auth.ok) return auth.response;

  const empMap = new Map(auth.db.karyawan.map((k) => [k.id_karyawan, k]));
  const userMap = new Map(auth.db.users.map((u) => [u.id_user, u]));

  const items = auth.db.pengajuan_promosi
    .filter((p) => {
      const emp = empMap.get(p.id_karyawan);
      if (auth.user.role === 'KEPALA_DIVISI') {
        return emp?.divisi === auth.user.divisi;
      }
      return true;
    })
    .map((p) => {
      const emp = empMap.get(p.id_karyawan);
      return {
        ...p,
        nama_karyawan: emp?.nama ?? p.id_karyawan,
        divisi: emp?.divisi,
        pengaju_nama: userMap.get(p.diajukan_oleh)?.nama ?? 'Kepala Divisi',
        penyuluh_nama: p.penyuluh_id ? userMap.get(p.penyuluh_id)?.nama ?? 'Penyuluh' : null,
        manajer_nama: p.manajer_id ? userMap.get(p.manajer_id)?.nama ?? 'Manajer' : null,
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return jsonOk({ items }, auth.db);
}

export async function POST(req: NextRequest) {
  const auth = await requireSession(['KEPALA_DIVISI', 'ADMIN_HR']);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = createPromosiSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input promosi tidak valid.',
      400,
      auth.db
    );
  }

  const emp = auth.db.karyawan.find(
    (k) => k.id_karyawan === parsed.data.id_karyawan
  );
  if (!emp) {
    return jsonError('NOT_FOUND', 'Karyawan tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KEPALA_DIVISI' &&
    auth.user.divisi !== emp.divisi
  ) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh mengajukan promosi karyawan divisinya sendiri.',
      403,
      auth.db
    );
  }

  const histori = buildTrendSeries(auth.db, emp.id_karyawan, 'MONTHLY').slice(-6);
  const avg =
    histori.length > 0
      ? round1(histori.reduce((s, h) => s + h.skor, 0) / histori.length)
      : 0;
  const lastPoint = histori[histori.length - 1];

  const created = await mutateDb((db) => {
    const now = new Date().toISOString();
    const record = {
      id_promosi: `prm-${Date.now()}`,
      id_karyawan: emp.id_karyawan,
      diajukan_oleh: auth.user.id_user,
      jabatan_lama: emp.jabatan,
      jabatan_usulan: parsed.data.jabatan_usulan,
      ringkasan_kpi: {
        rata_rata_skor: avg,
        periode_terakhir: lastPoint?.periode ?? db.system_config.active_period,
        kategori_terakhir: classifyKategori(lastPoint?.skor ?? avg),
        histori: histori.map((h) => ({ periode: h.periode, skor: h.skor })),
      },
      status_alur: 'MENUNGGU_PENYULUH' as const,
      penyuluh_id: null,
      catatan_penyuluh: null,
      manajer_id: null,
      catatan_manajer: null,
      is_demo: db.system_config.data_mode === 'DEMO',
      created_at: now,
      updated_at: now,
    };
    db.pengajuan_promosi.unshift(record);
    return record;
  });

  const latestDb = await readDb();
  return jsonOk({ item: created }, latestDb, 201);
}

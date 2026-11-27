import { NextRequest } from 'next/server';
import { z } from 'zod';
import { DIVISI_LIST, type Divisi } from '@/lib/types';
import { round2 } from '@/lib/mbo';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { mutateDb, readDb } from '@/server/db';

const updateBobotSchema = z.object({
  items: z
    .array(
      z.object({
        id_indikator: z.string().min(1),
        bobot: z.number().positive('Bobot harus lebih besar dari 0.').max(100),
        target: z.number().nonnegative().optional(),
      })
    )
    .min(1),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ divisi: string }> }
) {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const { divisi: rawDivisi } = await context.params;
  const divisi = decodeURIComponent(rawDivisi) as Divisi;
  if (!DIVISI_LIST.includes(divisi)) {
    return jsonError('INVALID_DIVISION', 'Divisi tidak ditemukan.', 404, auth.db);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = updateBobotSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input bobot tidak valid.',
      400,
      auth.db
    );
  }

  const totalBobot = round2(
    parsed.data.items.reduce((sum, item) => sum + item.bobot, 0)
  );
  if (Math.abs(totalBobot - 100) >= 0.001) {
    return jsonError(
      'WEIGHT_NOT_100',
      `Total bobot divisi ${divisi} saat ini ${totalBobot}%. Bobot harus tepat 100%.`,
      422,
      auth.db,
      { totalBobot }
    );
  }

  const updatedItems = await mutateDb((db) => {
    const now = new Date().toISOString();
    const map = new Map(parsed.data.items.map((i) => [i.id_indikator, i]));
    const beforeSnapshot: Record<string, number> = {};
    const afterSnapshot: Record<string, number> = {};

    for (const ind of db.indikator) {
      if (ind.divisi === divisi && map.has(ind.id_indikator)) {
        const next = map.get(ind.id_indikator)!;
        beforeSnapshot[ind.id_indikator] = ind.bobot;
        afterSnapshot[ind.id_indikator] = next.bobot;
        ind.bobot = next.bobot;
        if (next.target !== undefined) {
          ind.target = next.target;
        }
      }
    }

    db.audit_log.unshift({
      id_log: `log-bobot-${Date.now()}`,
      entitas: 'indikator',
      entitas_id: divisi,
      divisi,
      aksi: 'UBAH_BOBOT_DIVISI',
      diubah_oleh: auth.user.id_user,
      nilai_sebelum: beforeSnapshot,
      nilai_sesudah: afterSnapshot,
      alasan: `Pembaruan komposisi bobot 100% divisi ${divisi}.`,
      is_demo: db.system_config.data_mode === 'DEMO',
      created_at: now,
    });

    return db.indikator.filter((i) => i.divisi === divisi);
  });

  const latestDb = await readDb();
  return jsonOk(
    {
      divisi,
      totalBobot: 100,
      isWeightValid: true,
      items: updatedItems,
    },
    latestDb
  );
}

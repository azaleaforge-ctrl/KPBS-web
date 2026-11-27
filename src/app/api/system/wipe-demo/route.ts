import { NextRequest } from 'next/server';
import { z } from 'zod';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { verifyPassword } from '@/server/crypto';
import { readDb, wipeDemoData } from '@/server/db';

const wipeSchema = z.object({
  confirmPhrase: z.string(),
  adminPassword: z.string().min(1, 'Kata sandi Admin HR wajib diisi.'),
  keepMasterIndicators: z.boolean().default(true),
  keepLocations: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = wipeSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Parameter tidak valid.',
      400,
      auth.db
    );
  }

  if (parsed.data.confirmPhrase.trim() !== 'HAPUS DATA DEMO') {
    return jsonError(
      'INVALID_CONFIRM_PHRASE',
      'Ketik persis "HAPUS DATA DEMO" untuk melanjutkan.',
      422,
      auth.db
    );
  }

  const adminRecord = auth.db.users.find((u) => u.id_user === auth.user.id_user);
  if (!adminRecord || !verifyPassword(parsed.data.adminPassword, adminRecord.password_hash)) {
    return jsonError(
      'INVALID_CREDENTIALS',
      'Kata sandi Admin HR tidak sesuai.',
      401,
      auth.db
    );
  }

  const result = await wipeDemoData({
    actorUserId: auth.user.id_user,
    keepMasterIndicators: parsed.data.keepMasterIndicators,
    keepLocations: parsed.data.keepLocations,
  });

  const updatedDb = await readDb();
  return jsonOk(
    {
      ...result,
      dataMode: updatedDb.system_config.data_mode,
    },
    updatedDb,
    200
  );
}

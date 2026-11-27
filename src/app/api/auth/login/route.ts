import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  attachSessionCookie,
  jsonError,
  jsonOk,
} from '@/server/auth';
import { verifyPassword } from '@/server/crypto';
import { readDb } from '@/server/db';

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'ID Karyawan atau Email wajib diisi.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

export async function POST(req: NextRequest) {
  const db = await readDb();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, db);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Input login tidak valid.',
      400,
      db
    );
  }

  const idInput = parsed.data.identifier.trim();
  const user = db.users.find(
    (u) =>
      u.is_active &&
      (u.email.toLowerCase() === idInput.toLowerCase() ||
        (u.id_karyawan && u.id_karyawan.toUpperCase() === idInput.toUpperCase()))
  );

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return jsonError(
      'INVALID_CREDENTIALS',
      'ID Karyawan/Email atau kata sandi tidak sesuai.',
      401,
      db
    );
  }

  const sessionUser = {
    id_user: user.id_user,
    id_karyawan: user.id_karyawan,
    nama: user.nama,
    email: user.email,
    role: user.role,
    divisi: user.divisi,
  };

  const res = jsonOk({ user: sessionUser }, db, 200);
  return attachSessionCookie(res, sessionUser);
}

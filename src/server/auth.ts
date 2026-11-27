import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type {
  ApiResponse,
  DatabaseStore,
  Divisi,
  Karyawan,
  SessionUser,
  UserRole,
} from '@/lib/types';
import { signSessionToken, verifySessionToken } from './crypto';
import { readDb } from './db';

export const SESSION_COOKIE_NAME = 'kpbs_session';

export function jsonOk<T>(
  data: T,
  db: DatabaseStore,
  status = 200,
  pagination?: { page: number; limit: number; total: number }
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      meta: {
        dataMode: db.system_config.data_mode,
        activePeriod: db.system_config.active_period,
        timestamp: new Date().toISOString(),
        ...(pagination ? { pagination } : {}),
      },
      data,
      error: null,
    },
    { status }
  );
}

export function jsonError(
  code: string,
  message: string,
  status = 400,
  db?: DatabaseStore,
  details?: Record<string, unknown>
): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      success: false,
      meta: {
        dataMode: db?.system_config.data_mode ?? 'DEMO',
        activePeriod: db?.system_config.active_period ?? '2025-10',
        timestamp: new Date().toISOString(),
      },
      data: null,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireSession(
  allowedRoles?: UserRole[]
): Promise<
  | { ok: true; user: SessionUser; db: DatabaseStore }
  | { ok: false; response: NextResponse<ApiResponse<null>> }
> {
  const db = await readDb();
  const tokenUser = await getSessionUser();
  if (!tokenUser) {
    return {
      ok: false,
      response: jsonError('UNAUTHORIZED', 'Silakan masuk ke sistem terlebih dahulu.', 401, db),
    };
  }

  // Pastikan user masih ada di database (misal setelah wipe-demo, user demo otomatis invalid)
  const dbUser = db.users.find(
    (u) => u.id_user === tokenUser.id_user && u.is_active
  );
  if (!dbUser) {
    return {
      ok: false,
      response: jsonError(
        'UNAUTHORIZED',
        'Sesi akun tidak berlaku atau data demo telah dibersihkan.',
        401,
        db
      ),
    };
  }

  const sessionUser: SessionUser = {
    id_user: dbUser.id_user,
    id_karyawan: dbUser.id_karyawan,
    nama: dbUser.nama,
    email: dbUser.email,
    role: dbUser.role,
    divisi: dbUser.divisi,
  };

  if (allowedRoles && !allowedRoles.includes(sessionUser.role)) {
    return {
      ok: false,
      response: jsonError(
        'FORBIDDEN',
        'Anda tidak memiliki hak akses untuk modul ini.',
        403,
        db
      ),
    };
  }

  return { ok: true, user: sessionUser, db };
}

export function attachSessionCookie(
  res: NextResponse,
  user: SessionUser
): NextResponse {
  const token = signSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}

/**
 * Field-level DTO serializer:
 * gaji_pokok hanya dikirim ke MANAJER, ADMIN_KEUANGAN, atau pemilik akun sendiri.
 */
export function serializeKaryawan(
  record: Karyawan,
  viewer: SessionUser,
  lokasiMap?: Map<string, string>
): Karyawan {
  const canSeeSalary =
    viewer.role === 'MANAJER' ||
    viewer.role === 'ADMIN_KEUANGAN' ||
    (viewer.id_karyawan !== null && viewer.id_karyawan === record.id_karyawan);

  const cloned: Karyawan = {
    ...record,
    nama_lokasi: lokasiMap?.get(record.id_lokasi) ?? record.nama_lokasi,
  };

  if (!canSeeSalary) {
    delete cloned.gaji_pokok;
  }

  return cloned;
}

export function resolveDivisionScope(
  viewer: SessionUser,
  requestedDivisi?: string | null
): { allowed: true; divisi: Divisi | null } | { allowed: false } {
  if (viewer.role === 'KEPALA_DIVISI') {
    if (requestedDivisi && requestedDivisi !== 'ALL' && requestedDivisi !== viewer.divisi) {
      return { allowed: false };
    }
    return { allowed: true, divisi: viewer.divisi };
  }
  if (!requestedDivisi || requestedDivisi === 'ALL') {
    return { allowed: true, divisi: null };
  }
  return { allowed: true, divisi: requestedDivisi as Divisi };
}

import { NextRequest } from 'next/server';
import type { Granularity } from '@/lib/types';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { buildTrendSeries } from '@/server/domain';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ idKaryawan: string }> }
) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { idKaryawan } = await context.params;
  const karyawan = auth.db.karyawan.find(
    (k) => k.id_karyawan.toUpperCase() === idKaryawan.toUpperCase()
  );
  if (!karyawan) {
    return jsonError('NOT_FOUND', 'Karyawan tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KARYAWAN' &&
    auth.user.id_karyawan !== karyawan.id_karyawan
  ) {
    return jsonError(
      'FORBIDDEN',
      'Anda hanya dapat melihat grafik tren KPI milik Anda sendiri.',
      403,
      auth.db
    );
  }

  if (
    auth.user.role === 'KEPALA_DIVISI' &&
    auth.user.divisi !== karyawan.divisi
  ) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya dapat melihat tren karyawan divisinya.',
      403,
      auth.db
    );
  }

  const granularity = (req.nextUrl.searchParams.get('granularity') ||
    'MONTHLY') as Granularity;
  const points = buildTrendSeries(
    auth.db,
    karyawan.id_karyawan,
    granularity,
    auth.user.role === 'KARYAWAN'
  );

  return jsonOk(
    {
      id_karyawan: karyawan.id_karyawan,
      nama: karyawan.nama,
      granularity,
      points,
    },
    auth.db
  );
}

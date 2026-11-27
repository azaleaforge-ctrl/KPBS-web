import { NextRequest } from 'next/server';
import {
  jsonError,
  jsonOk,
  requireSession,
  serializeKaryawan,
} from '@/server/auth';
import { buildEmployeeSummaries } from '@/server/domain';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const karyawan = auth.db.karyawan.find(
    (k) => k.id_karyawan.toUpperCase() === id.toUpperCase()
  );
  if (!karyawan) {
    return jsonError('NOT_FOUND', 'Data karyawan tidak ditemukan.', 404, auth.db);
  }

  if (
    auth.user.role === 'KARYAWAN' &&
    auth.user.id_karyawan !== karyawan.id_karyawan
  ) {
    return jsonError(
      'FORBIDDEN',
      'Karyawan hanya diizinkan melihat profil dirinya sendiri.',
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
      'Kepala Divisi hanya dapat mengakses karyawan di divisinya.',
      403,
      auth.db
    );
  }

  const lokasiMap = new Map(
    auth.db.lokasi_kpbs.map((l) => [l.id_lokasi, l.nama_lokasi])
  );
  const periode =
    req.nextUrl.searchParams.get('periode') || auth.db.system_config.active_period;
  const kpiSummary =
    buildEmployeeSummaries(auth.db, {
      periode,
      granularity: 'MONTHLY',
      idKaryawan: karyawan.id_karyawan,
      onlyApproved: auth.user.role === 'KARYAWAN',
    })[0] ?? null;

  return jsonOk(
    {
      karyawan: serializeKaryawan(karyawan, auth.user, lokasiMap),
      kpi: kpiSummary,
    },
    auth.db
  );
}

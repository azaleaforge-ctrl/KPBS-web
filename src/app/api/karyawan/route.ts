import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  jsonError,
  jsonOk,
  requireSession,
  resolveDivisionScope,
  serializeKaryawan,
} from '@/server/auth';
import { hashPassword } from '@/server/crypto';
import { mutateDb, readDb } from '@/server/db';

const createKaryawanSchema = z.object({
  id_karyawan: z.string().trim().min(2, 'ID Karyawan wajib diisi.'),
  nama: z.string().trim().min(2, 'Nama karyawan wajib diisi.'),
  divisi: z.enum(['Produksi', 'Logistik', 'SPP', 'KMT', 'Kantor', 'Kendaraan']),
  jabatan: z.string().trim().min(2, 'Jabatan wajib diisi.'),
  shift: z.string().trim().min(2, 'Shift wajib diisi.'),
  lama_bekerja: z.string().trim().min(1, 'Lama bekerja wajib diisi.'),
  id_lokasi: z.string().trim().min(2, 'Lokasi wajib dipilih.'),
  email: z.string().email('Format email tidak valid.').optional().or(z.literal('')),
  gaji_pokok: z.number().nonnegative().optional(),
  buat_akun: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireSession([
    'ADMIN_HR',
    'MANAJER',
    'KEPALA_DIVISI',
    'ADMIN_KEUANGAN',
  ]);
  if (!auth.ok) return auth.response;

  const sp = req.nextUrl.searchParams;
  const search = (sp.get('search') ?? '').trim().toLowerCase();
  const requestedDivisi = sp.get('divisi');
  const jabatan = (sp.get('jabatan') ?? '').trim();
  const lokasi = (sp.get('lokasi') ?? '').trim();

  const scope = resolveDivisionScope(auth.user, requestedDivisi);
  if (!scope.allowed) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya diizinkan melihat karyawan di divisinya sendiri.',
      403,
      auth.db
    );
  }

  const lokasiMap = new Map(
    auth.db.lokasi_kpbs.map((l) => [l.id_lokasi, l.nama_lokasi])
  );

  const filtered = auth.db.karyawan
    .filter((k) => {
      if (scope.divisi && k.divisi !== scope.divisi) return false;
      if (jabatan && jabatan !== 'ALL' && k.jabatan !== jabatan) return false;
      if (lokasi && lokasi !== 'ALL' && k.id_lokasi !== lokasi) return false;
      if (search) {
        const hay = `${k.id_karyawan} ${k.nama} ${k.jabatan} ${k.divisi}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    })
    .map((k) => serializeKaryawan(k, auth.user, lokasiMap));

  return jsonOk(
    {
      items: filtered,
      lokasi: auth.db.lokasi_kpbs,
      canSeeSalary:
        auth.user.role === 'MANAJER' || auth.user.role === 'ADMIN_KEUANGAN',
    },
    auth.db,
    200,
    { page: 1, limit: filtered.length || 20, total: filtered.length }
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('BAD_REQUEST', 'Format payload tidak valid.', 400, auth.db);
  }

  const parsed = createKaryawanSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Data karyawan tidak valid.',
      400,
      auth.db
    );
  }

  const data = parsed.data;
  const dup = auth.db.karyawan.some(
    (k) => k.id_karyawan.toUpperCase() === data.id_karyawan.toUpperCase()
  );
  if (dup) {
    return jsonError(
      'DUPLICATE_ID',
      `ID Karyawan ${data.id_karyawan} sudah terdaftar.`,
      409,
      auth.db
    );
  }

  const locExists = auth.db.lokasi_kpbs.some((l) => l.id_lokasi === data.id_lokasi);
  if (!locExists) {
    return jsonError('INVALID_LOCATION', 'Lokasi KPBS tidak ditemukan.', 422, auth.db);
  }

  const created = await mutateDb((db) => {
    const now = new Date().toISOString();
    const record = {
      id_karyawan: data.id_karyawan.toUpperCase(),
      nama: data.nama,
      divisi: data.divisi,
      jabatan: data.jabatan,
      shift: data.shift,
      lama_bekerja: data.lama_bekerja,
      id_lokasi: data.id_lokasi,
      pendidikan_terakhir: null,
      alamat_rumah: null,
      nomor_telepon: null,
      status_kepegawaian: 'Karyawan Aktif',
      riwayat_pekerjaan: [
        {
          periode: 'Aktif',
          jabatan: data.jabatan,
          divisi: data.divisi,
        },
      ],
      gaji_pokok: data.gaji_pokok ?? null,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    db.karyawan.push(record);

    if (data.buat_akun !== false) {
      const email =
        data.email && data.email.length > 0
          ? data.email.toLowerCase()
          : `${data.id_karyawan.toLowerCase()}@kpbs.co.id`;
      if (!db.users.some((u) => u.email === email)) {
        db.users.push({
          id_user: `usr-prod-${Date.now()}`,
          id_karyawan: record.id_karyawan,
          nama: record.nama,
          email,
          password_hash: hashPassword('Kpbs2025!'),
          role: record.jabatan === 'Kepala Divisi' ? 'KEPALA_DIVISI' : 'KARYAWAN',
          divisi: record.divisi,
          is_active: true,
          is_demo: false,
          created_at: now,
        });
      }
    }

    return record;
  });

  const latestDb = await readDb();
  const lokasiMap = new Map(
    latestDb.lokasi_kpbs.map((l) => [l.id_lokasi, l.nama_lokasi])
  );
  return jsonOk(
    { item: serializeKaryawan(created, auth.user, lokasiMap) },
    latestDb,
    201
  );
}

import { NextRequest } from 'next/server';
import ExcelJS from 'exceljs';
import { DIVISI_LIST, type Divisi } from '@/lib/types';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { hashPassword } from '@/server/crypto';
import { mutateDb, readDb } from '@/server/db';

interface ParsedImportRow {
  rowNumber: number;
  id_karyawan: string;
  nama: string;
  divisi: string;
  jabatan: string;
  shift: string;
  lama_bekerja: string;
  lokasi: string;
  resolved_lokasi_id: string | null;
  email: string;
  gaji_pokok: number | null;
  errors: string[];
}

function cellText(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && 'text' in val) {
    return String(val.text ?? '').trim();
  }
  return String(val).trim();
}

export async function POST(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const dryRun = req.nextUrl.searchParams.get('dryRun') !== 'false';

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return jsonError('BAD_REQUEST', 'Unggah file Excel (.xlsx) atau CSV.', 400, auth.db);
  }

  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    return jsonError('BAD_REQUEST', 'File impor belum dipilih.', 400, auth.db);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const rows: ParsedImportRow[] = [];
  const existingIds = new Set(auth.db.karyawan.map((k) => k.id_karyawan.toUpperCase()));
  const seenIds = new Set<string>();

  const resolveLokasi = (rawLoc: string): string | null => {
    const clean = rawLoc.trim().toLowerCase();
    const match = auth.db.lokasi_kpbs.find(
      (l) =>
        l.id_lokasi.toLowerCase() === clean ||
        l.nama_lokasi.toLowerCase() === clean ||
        l.nama_lokasi.toLowerCase().includes(clean)
    );
    return match ? match.id_lokasi : null;
  };

  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = buffer.toString('utf8');
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return jsonError('EMPTY_FILE', 'File CSV tidak memiliki baris data.', 422, auth.db);
    }
    const delimiter = lines[0].includes(';') ? ';' : ',';
    const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase());
    const idxOf = (name: string) => headers.indexOf(name);

    for (let i = 1; i < lines.length; i += 1) {
      const cols = lines[i].split(delimiter).map((c) => c.trim());
      const id_karyawan = (cols[idxOf('id_karyawan')] ?? '').toUpperCase();
      const nama = cols[idxOf('nama')] ?? '';
      const divisi = cols[idxOf('divisi')] ?? '';
      const jabatan = cols[idxOf('jabatan')] ?? '';
      const shift = cols[idxOf('shift')] || 'Shift Pagi';
      const lama_bekerja = cols[idxOf('lama_bekerja')] || '1 tahun';
      const lokasi = cols[idxOf('lokasi')] || 'KPBS Pangalengan';
      const email =
        cols[idxOf('email')] ||
        (id_karyawan ? `${id_karyawan.toLowerCase()}@kpbs.co.id` : '');
      const gajiRaw = Number(cols[idxOf('gaji_pokok')] ?? '');
      const gaji_pokok = Number.isFinite(gajiRaw) && gajiRaw > 0 ? gajiRaw : null;

      const errors: string[] = [];
      if (!id_karyawan) errors.push('id_karyawan kosong');
      if (id_karyawan && existingIds.has(id_karyawan)) errors.push('ID sudah ada di database');
      if (id_karyawan && seenIds.has(id_karyawan)) errors.push('ID duplikat di file');
      if (!nama) errors.push('nama kosong');
      if (!DIVISI_LIST.includes(divisi as Divisi)) errors.push(`Divisi "${divisi}" tidak valid`);
      const resolvedLoc = resolveLokasi(lokasi);
      if (!resolvedLoc) errors.push(`Lokasi "${lokasi}" tidak ditemukan`);
      if (id_karyawan) seenIds.add(id_karyawan);

      rows.push({
        rowNumber: i + 1,
        id_karyawan,
        nama,
        divisi,
        jabatan,
        shift,
        lama_bekerja,
        lokasi,
        resolved_lokasi_id: resolvedLoc,
        email,
        gaji_pokok,
        errors,
      });
    }
  } else {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    } catch {
      return jsonError(
        'INVALID_EXCEL',
        'Berkas .xlsx tidak dapat dibaca. Gunakan template resmi KPBS.',
        422,
        auth.db
      );
    }
    const sheet = workbook.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      return jsonError('EMPTY_FILE', 'Sheet Excel tidak memiliki data karyawan.', 422, auth.db);
    }

    const headerRow = sheet.getRow(1);
    const colMap = new Map<string, number>();
    headerRow.eachCell((cell, colNumber) => {
      colMap.set(cellText(cell.value).toLowerCase(), colNumber);
    });

    for (let r = 2; r <= sheet.rowCount; r += 1) {
      const row = sheet.getRow(r);
      const getVal = (key: string) => {
        const colIdx = colMap.get(key);
        return colIdx ? cellText(row.getCell(colIdx).value) : '';
      };

      const id_karyawan = getVal('id_karyawan').toUpperCase();
      const nama = getVal('nama');
      if (!id_karyawan && !nama) continue;

      const divisi = getVal('divisi');
      const jabatan = getVal('jabatan') || 'Staf Operasional';
      const shift = getVal('shift') || 'Shift Pagi';
      const lama_bekerja = getVal('lama_bekerja') || '1 tahun';
      const lokasi = getVal('lokasi') || 'KPBS Pangalengan';
      const email = getVal('email') || (id_karyawan ? `${id_karyawan.toLowerCase()}@kpbs.co.id` : '');
      const gajiRaw = Number(getVal('gaji_pokok'));
      const gaji_pokok = Number.isFinite(gajiRaw) && gajiRaw > 0 ? gajiRaw : null;

      const errors: string[] = [];
      if (!id_karyawan) errors.push('id_karyawan kosong');
      if (id_karyawan && existingIds.has(id_karyawan)) errors.push('ID sudah ada di database');
      if (id_karyawan && seenIds.has(id_karyawan)) errors.push('ID duplikat di file');
      if (!nama) errors.push('nama kosong');
      if (!DIVISI_LIST.includes(divisi as Divisi)) errors.push(`Divisi "${divisi}" tidak valid`);
      const resolvedLoc = resolveLokasi(lokasi);
      if (!resolvedLoc) errors.push(`Lokasi "${lokasi}" tidak ditemukan`);
      if (id_karyawan) seenIds.add(id_karyawan);

      rows.push({
        rowNumber: r,
        id_karyawan,
        nama,
        divisi,
        jabatan,
        shift,
        lama_bekerja,
        lokasi,
        resolved_lokasi_id: resolvedLoc,
        email,
        gaji_pokok,
        errors,
      });
    }
  }

  const invalidCount = rows.filter((r) => r.errors.length > 0).length;
  const validRows = rows.filter((r) => r.errors.length === 0);

  if (dryRun) {
    return jsonOk(
      {
        dryRun: true,
        totalRows: rows.length,
        validCount: validRows.length,
        invalidCount,
        rows,
      },
      auth.db
    );
  }

  if (invalidCount > 0 || validRows.length === 0) {
    return jsonError(
      'IMPORT_VALIDATION_FAILED',
      `Terdapat ${invalidCount} baris tidak valid. Perbaiki file sebelum mengimpor ke produksi.`,
      422,
      auth.db,
      { invalidCount }
    );
  }

  const importedCount = await mutateDb((db) => {
    const now = new Date().toISOString();
    let count = 0;
    for (const row of validRows) {
      db.karyawan.push({
        id_karyawan: row.id_karyawan,
        nama: row.nama,
        divisi: row.divisi as Divisi,
        jabatan: row.jabatan,
        shift: row.shift,
        lama_bekerja: row.lama_bekerja,
        id_lokasi: row.resolved_lokasi_id!,
        pendidikan_terakhir: null,
        alamat_rumah: null,
        nomor_telepon: null,
        status_kepegawaian: 'Karyawan Aktif',
        riwayat_pekerjaan: [
          {
            periode: 'Aktif',
            jabatan: row.jabatan,
            divisi: row.divisi,
          },
        ],
        gaji_pokok: row.gaji_pokok,
        is_demo: false,
        created_at: now,
        updated_at: now,
      });

      if (!db.users.some((u) => u.email.toLowerCase() === row.email.toLowerCase())) {
        db.users.push({
          id_user: `usr-imp-${row.id_karyawan}-${Date.now()}`,
          id_karyawan: row.id_karyawan,
          nama: row.nama,
          email: row.email.toLowerCase(),
          password_hash: hashPassword('Kpbs2025!'),
          role: row.jabatan === 'Kepala Divisi' ? 'KEPALA_DIVISI' : 'KARYAWAN',
          divisi: row.divisi as Divisi,
          is_active: true,
          is_demo: false,
          created_at: now,
        });
      }
      count += 1;
    }

    db.audit_log.unshift({
      id_log: `log-import-${Date.now()}`,
      entitas: 'karyawan',
      entitas_id: 'bulk-import',
      divisi: null,
      aksi: 'IMPOR_DATA_ASLI',
      diubah_oleh: auth.user.id_user,
      nilai_sebelum: null,
      nilai_sesudah: { imported_count: count },
      alasan: `Impor massal ${count} data karyawan asli KPBS dari ${file.name}.`,
      is_demo: false,
      created_at: now,
    });

    return count;
  });

  const latestDb = await readDb();
  return jsonOk(
    {
      dryRun: false,
      importedCount,
    },
    latestDb,
    201
  );
}

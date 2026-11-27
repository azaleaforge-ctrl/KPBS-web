import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { requireSession } from '@/server/auth';

export async function GET() {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistem KPI KPBS Pangalengan';

  const sheet = workbook.addWorksheet('Template_Karyawan_KPBS');
  sheet.columns = [
    { header: 'id_karyawan', key: 'id_karyawan', width: 16 },
    { header: 'nama', key: 'nama', width: 26 },
    { header: 'divisi', key: 'divisi', width: 16 },
    { header: 'jabatan', key: 'jabatan', width: 24 },
    { header: 'shift', key: 'shift', width: 16 },
    { header: 'lama_bekerja', key: 'lama_bekerja', width: 18 },
    { header: 'lokasi', key: 'lokasi', width: 22 },
    { header: 'email', key: 'email', width: 28 },
    { header: 'gaji_pokok', key: 'gaji_pokok', width: 16 },
  ];

  sheet.getRow(1).font = { bold: true };
  sheet.addRow({
    id_karyawan: 'K-101',
    nama: 'Contoh Nama Karyawan',
    divisi: 'Produksi',
    jabatan: 'Petugas Penimbangan',
    shift: 'Shift Pagi',
    lama_bekerja: '3 tahun 2 bulan',
    lokasi: 'KPBS Pangalengan',
    email: 'k101@kpbs.co.id',
    gaji_pokok: 4200000,
  });

  const infoSheet = workbook.addWorksheet('Panduan_Pengisian');
  infoSheet.columns = [
    { header: 'Kolom', key: 'kolom', width: 22 },
    { header: 'Aturan Pengisian', key: 'aturan', width: 64 },
  ];
  infoSheet.getRow(1).font = { bold: true };
  infoSheet.addRows([
    { kolom: 'divisi', aturan: 'Harus salah satu: Produksi, Logistik, SPP, KMT, Kantor, Kendaraan' },
    { kolom: 'lokasi', aturan: 'KPBS Pangalengan (LOC-PGL), Kertamanah (LOC-KTM), atau Cikalong / Gununghalu (LOC-CKG)' },
    { kolom: 'gaji_pokok', aturan: 'Opsional. Angka rupiah tanpa titik/simbol (contoh: 4200000).' },
  ]);

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="Template_Impor_Karyawan_KPBS.xlsx"',
    },
  });
}

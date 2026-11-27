import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatPeriodeLabel, formatRupiah, formatScoreID } from '@/lib/mbo';
import type { Divisi } from '@/lib/types';
import {
  jsonError,
  requireSession,
  resolveDivisionScope,
} from '@/server/auth';
import { buildEmployeeSummaries } from '@/server/domain';

export async function GET(req: NextRequest) {
  const auth = await requireSession([
    'ADMIN_HR',
    'MANAJER',
    'KEPALA_DIVISI',
    'ADMIN_KEUANGAN',
  ]);
  if (!auth.ok) return auth.response;

  const sp = req.nextUrl.searchParams;
  const format = (sp.get('format') || 'pdf').toLowerCase();
  const periode = sp.get('periode') || auth.db.system_config.active_period;
  const requestedDivisi = sp.get('divisi');
  const idKaryawan = sp.get('idKaryawan');

  const scope = resolveDivisionScope(auth.user, requestedDivisi);
  if (!scope.allowed) {
    return jsonError(
      'DIVISION_SCOPE_VIOLATION',
      'Kepala Divisi hanya boleh mengekspor laporan divisinya sendiri.',
      403,
      auth.db
    );
  }

  const summaries = buildEmployeeSummaries(auth.db, {
    periode,
    granularity: 'MONTHLY',
    divisi: scope.divisi as Divisi | null,
    idKaryawan: idKaryawan || null,
  });

  const canIncludeSalary =
    auth.user.role === 'MANAJER' || auth.user.role === 'ADMIN_KEUANGAN';
  const empMap = new Map(auth.db.karyawan.map((k) => [k.id_karyawan, k]));

  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistem KPI KPBS Pangalengan';

    // Sheet 1: Rekap Karyawan & Kategori
    const s1 = workbook.addWorksheet('Rekap_Karyawan_KPI');
    s1.columns = [
      { header: 'ID Karyawan', key: 'id_karyawan', width: 14 },
      { header: 'Nama Karyawan', key: 'nama', width: 24 },
      { header: 'Divisi', key: 'divisi', width: 14 },
      { header: 'Jabatan', key: 'jabatan', width: 22 },
      { header: 'Lokasi Pos', key: 'lokasi', width: 20 },
      { header: 'Skor Total', key: 'skor', width: 14 },
      { header: 'Kategori', key: 'kategori', width: 16 },
      { header: 'Status', key: 'status', width: 14 },
      ...(canIncludeSalary
        ? [{ header: 'Gaji Pokok (Rp)', key: 'gaji', width: 18 }]
        : []),
    ];
    s1.getRow(1).font = { bold: true };
    for (const s of summaries) {
      const emp = empMap.get(s.id_karyawan);
      s1.addRow({
        id_karyawan: s.id_karyawan,
        nama: s.nama,
        divisi: s.divisi,
        jabatan: s.jabatan,
        lokasi: s.nama_lokasi,
        skor: s.total_skor,
        kategori: s.kategori,
        status: s.status,
        ...(canIncludeSalary ? { gaji: emp?.gaji_pokok ?? 0 } : {}),
      });
    }

    // Sheet 2: Rincian per Indikator
    const s2 = workbook.addWorksheet('Rincian_Indikator');
    s2.columns = [
      { header: 'ID Karyawan', key: 'id_karyawan', width: 14 },
      { header: 'Nama', key: 'nama', width: 22 },
      { header: 'Divisi', key: 'divisi', width: 14 },
      { header: 'Indikator KPI', key: 'indikator', width: 34 },
      { header: 'Bobot (%)', key: 'bobot', width: 12 },
      { header: 'Target', key: 'target', width: 12 },
      { header: 'Realisasi', key: 'realisasi', width: 12 },
      { header: 'Capaian (%)', key: 'capaian', width: 14 },
      { header: 'Skor Berbobot', key: 'skor', width: 15 },
    ];
    s2.getRow(1).font = { bold: true };
    for (const s of summaries) {
      for (const item of s.items) {
        s2.addRow({
          id_karyawan: s.id_karyawan,
          nama: s.nama,
          divisi: s.divisi,
          indikator: item.nama_indikator,
          bobot: item.bobot_snapshot,
          target: item.target_snapshot,
          realisasi: item.realisasi,
          capaian: item.capaian_persen,
          skor: item.skor,
        });
      }
    }

    // Sheet 3: Rekomendasi Pelatihan
    const s3 = workbook.addWorksheet('Rekomendasi_Pelatihan');
    s3.columns = [
      { header: 'ID Karyawan', key: 'id_karyawan', width: 14 },
      { header: 'Nama', key: 'nama', width: 24 },
      { header: 'Divisi', key: 'divisi', width: 14 },
      { header: 'Periode', key: 'periode', width: 12 },
      { header: 'Skor Pemicu', key: 'skor', width: 14 },
      { header: 'Rekomendasi Pelatihan', key: 'pelatihan', width: 42 },
      { header: 'Status', key: 'status', width: 14 },
    ];
    s3.getRow(1).font = { bold: true };
    const scopedIds = new Set(summaries.map((s) => s.id_karyawan));
    for (const rec of auth.db.rekomendasi_pelatihan) {
      if (rec.periode !== periode) continue;
      if (scopedIds.size > 0 && !scopedIds.has(rec.id_karyawan)) continue;
      const emp = empMap.get(rec.id_karyawan);
      s3.addRow({
        id_karyawan: rec.id_karyawan,
        nama: emp?.nama ?? rec.id_karyawan,
        divisi: emp?.divisi ?? '-',
        periode: rec.periode,
        skor: rec.skor_pemicu,
        pelatihan: rec.nama_pelatihan,
        status: rec.status,
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Laporan_KPI_KPBS_${periode}.xlsx"`,
      },
    });
  }

  // Format PDF resmi berkop KPBS Pangalengan
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(31, 95, 74);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('KOPERASI PETERNAKAN BANDUNG SELATAN (KPBS) PANGALENGAN', 14, 12);
  doc.setFontSize(9.5);
  doc.text(
    `Laporan Resmi Penilaian Kinerja Karyawan (MBO) | Periode: ${formatPeriodeLabel(periode)} | Cakupan: ${scope.divisi ?? 'Seluruh Divisi'}`,
    14,
    20
  );

  doc.setTextColor(29, 43, 39);
  doc.setFontSize(10);
  doc.text(
    `Mode Data: ${auth.db.system_config.data_mode === 'DEMO' ? 'Mode Demo (Okt 2025)' : 'Produksi KPBS'} | Jumlah Karyawan: ${summaries.length}`,
    14,
    36
  );

  const headRow = [
    'ID',
    'Nama Karyawan',
    'Divisi',
    'Jabatan',
    'Skor',
    'Kategori',
    'Status',
    ...(canIncludeSalary ? ['Gaji Pokok'] : []),
  ];

  const bodyRows = summaries.map((s) => {
    const emp = empMap.get(s.id_karyawan);
    return [
      s.id_karyawan,
      s.nama,
      s.divisi,
      s.jabatan,
      formatScoreID(s.total_skor),
      s.kategori,
      s.status,
      ...(canIncludeSalary ? [formatRupiah(emp?.gaji_pokok)] : []),
    ];
  });

  autoTable(doc, {
    startY: 42,
    head: [headRow],
    body: bodyRows,
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [31, 95, 74], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [244, 243, 238] },
  });

  const finalY =
    (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 180;
  const sigY = Math.min(finalY + 18, 255);

  doc.setFontSize(9.5);
  doc.text('Pangalengan, ' + new Date().toLocaleDateString('id-ID'), 135, sigY);
  doc.text('Kepala Divisi Terkait', 20, sigY + 8);
  doc.text('Manajer KPBS Pangalengan', 135, sigY + 8);
  doc.text('( ______________________ )', 20, sigY + 26);
  doc.text('( ______________________ )', 135, sigY + 26);

  const pdfBuffer = doc.output('arraybuffer');
  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Laporan_KPI_KPBS_${periode}.pdf"`,
    },
  });
}

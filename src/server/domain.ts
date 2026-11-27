import { classifyKategori, isIndicatorMet, round1 } from '@/lib/mbo';
import {
  DIVISI_DESKRIPSI,
  DIVISI_LIST,
  type DashboardSummaryData,
  type DatabaseStore,
  type Divisi,
  type DivisiSummaryItem,
  type Granularity,
  type KaryawanSkorSummary,
  type KpiKategori,
  type PenilaianStatus,
  type SessionUser,
} from '@/lib/types';

export function buildEmployeeSummaries(
  db: DatabaseStore,
  options: {
    periode: string;
    granularity?: Granularity;
    divisi?: Divisi | null;
    idKaryawan?: string | null;
    onlyApproved?: boolean;
  }
): KaryawanSkorSummary[] {
  const granularity = options.granularity ?? 'MONTHLY';
  const lokasiMap = new Map(db.lokasi_kpbs.map((l) => [l.id_lokasi, l.nama_lokasi]));
  const indikatorMap = new Map(db.indikator.map((i) => [i.id_indikator, i]));

  const employees = db.karyawan.filter((k) => {
    if (options.divisi && k.divisi !== options.divisi) return false;
    if (options.idKaryawan && k.id_karyawan !== options.idKaryawan) return false;
    return true;
  });

  const summaries: KaryawanSkorSummary[] = [];

  for (const emp of employees) {
    const rows = db.penilaian.filter(
      (p) =>
        p.id_karyawan === emp.id_karyawan &&
        p.periode === options.periode &&
        p.granularity === granularity &&
        (!options.onlyApproved || p.status === 'APPROVED')
    );

    if (rows.length === 0) continue;

    const divIndCount = db.indikator.filter(
      (i) => i.divisi === emp.divisi && i.is_active
    ).length;

    const totalSkor = round1(rows.reduce((sum, r) => sum + r.skor, 0));
    const kategori = classifyKategori(totalSkor);

    let status: PenilaianStatus = 'APPROVED';
    if (rows.some((r) => r.status === 'REVISION')) status = 'REVISION';
    else if (rows.some((r) => r.status === 'DRAFT')) status = 'DRAFT';
    else if (rows.some((r) => r.status === 'SUBMITTED')) status = 'SUBMITTED';

    let metCount = 0;
    const enrichedItems = rows.map((r) => {
      const ind = indikatorMap.get(r.id_indikator);
      const arah = ind?.arah ?? 'higher_is_better';
      if (isIndicatorMet(r.realisasi, r.target_snapshot, arah)) {
        metCount += 1;
      }
      return {
        ...r,
        nama_indikator: ind?.nama_indikator ?? r.id_indikator,
        satuan: ind?.satuan ?? '%',
        arah,
        pelatihan_saran: ind?.pelatihan_saran ?? '',
      };
    });

    summaries.push({
      id_karyawan: emp.id_karyawan,
      nama: emp.nama,
      divisi: emp.divisi,
      jabatan: emp.jabatan,
      shift: emp.shift,
      lama_bekerja: emp.lama_bekerja,
      id_lokasi: emp.id_lokasi,
      nama_lokasi: lokasiMap.get(emp.id_lokasi) ?? emp.id_lokasi,
      periode: options.periode,
      total_skor: totalSkor,
      kategori,
      status,
      indikator_tercapai: metCount,
      total_indikator: divIndCount || rows.length,
      has_override: rows.some((r) => r.is_manual_override),
      items: enrichedItems,
    });
  }

  return summaries.sort((a, b) => b.total_skor - a.total_skor);
}

export function buildDashboardSummary(
  db: DatabaseStore,
  viewer: SessionUser,
  periode: string
): DashboardSummaryData {
  const isKadiv = viewer.role === 'KEPALA_DIVISI';
  const isKaryawan = viewer.role === 'KARYAWAN';
  const scopeDivisi: Divisi | null = isKadiv ? viewer.divisi : null;

  const scopedEmployees = db.karyawan.filter((k) => {
    if (isKaryawan && viewer.id_karyawan) return k.id_karyawan === viewer.id_karyawan;
    if (scopeDivisi) return k.divisi === scopeDivisi;
    return true;
  });

  const summaries = buildEmployeeSummaries(db, {
    periode,
    granularity: 'MONTHLY',
    divisi: scopeDivisi,
    idKaryawan: isKaryawan ? viewer.id_karyawan : null,
    onlyApproved: isKaryawan,
  });

  const distribusi: Record<KpiKategori, number> = {
    'Sangat Baik': 0,
    Baik: 0,
    Cukup: 0,
    Kurang: 0,
  };

  for (const s of summaries) {
    distribusi[s.kategori] += 1;
  }

  const rataRata =
    summaries.length > 0
      ? round1(summaries.reduce((acc, s) => acc + s.total_skor, 0) / summaries.length)
      : 0;

  const highest = summaries[0]
    ? { nama: summaries[0].nama, divisi: summaries[0].divisi, skor: summaries[0].total_skor }
    : null;
  const lowest =
    summaries.length > 0
      ? {
          nama: summaries[summaries.length - 1].nama,
          divisi: summaries[summaries.length - 1].divisi,
          skor: summaries[summaries.length - 1].total_skor,
        }
      : null;

  const targetDivisions: Divisi[] = scopeDivisi
    ? [scopeDivisi]
    : isKaryawan
    ? []
    : DIVISI_LIST;

  const ringkasanDivisi: DivisiSummaryItem[] = targetDivisions.map((div) => {
    const divEmps = db.karyawan.filter((k) => k.divisi === div);
    const divSummaries = summaries.filter((s) => s.divisi === div);
    const avg =
      divSummaries.length > 0
        ? round1(divSummaries.reduce((a, b) => a + b.total_skor, 0) / divSummaries.length)
        : 0;
    return {
      divisi: div,
      deskripsi: DIVISI_DESKRIPSI[div],
      jumlah_karyawan: divEmps.length,
      dinilai: divSummaries.length,
      rata_rata_skor: avg,
      menunggu_persetujuan: divSummaries.filter((s) => s.status === 'SUBMITTED').length,
      perlu_pelatihan: divSummaries.filter((s) => s.total_skor < 70).length,
    };
  });

  const scopedEmployeeIds = new Set(scopedEmployees.map((e) => e.id_karyawan));

  const promosiMenunggu = db.pengajuan_promosi.filter((p) => {
    if (viewer.role === 'PENYULUH') return p.status_alur === 'MENUNGGU_PENYULUH';
    if (viewer.role === 'MANAJER') return p.status_alur === 'MENUNGGU_MANAJER';
    if (isKadiv) {
      return scopedEmployeeIds.has(p.id_karyawan) && p.status_alur !== 'APPROVED' && p.status_alur !== 'REJECTED';
    }
    return p.status_alur === 'MENUNGGU_PENYULUH' || p.status_alur === 'MENUNGGU_MANAJER';
  }).length;

  const bandingTerbuka = db.feedback_banding.filter(
    (b) =>
      scopedEmployeeIds.has(b.id_karyawan) &&
      (b.status === 'OPEN' || b.status === 'IN_REVIEW')
  ).length;

  const empMap = new Map(db.karyawan.map((k) => [k.id_karyawan, k]));
  const indMap = new Map(db.indikator.map((i) => [i.id_indikator, i]));

  const pelatihanAktif = db.rekomendasi_pelatihan
    .filter((r) => scopedEmployeeIds.has(r.id_karyawan) && r.periode === periode)
    .map((r) => ({
      ...r,
      nama_karyawan: empMap.get(r.id_karyawan)?.nama ?? r.id_karyawan,
      divisi: empMap.get(r.id_karyawan)?.divisi,
      nama_indikator: indMap.get(r.id_indikator)?.nama_indikator ?? r.id_indikator,
    }));

  return {
    periode,
    role: viewer.role,
    scope_divisi: scopeDivisi,
    total_karyawan: scopedEmployees.length,
    total_dinilai: summaries.length,
    rata_rata_skor: rataRata,
    skor_tertinggi: highest,
    skor_terendah: lowest,
    menunggu_persetujuan: summaries.filter((s) => s.status === 'SUBMITTED').length,
    perlu_pelatihan: summaries.filter((s) => s.total_skor < 70).length,
    promosi_menunggu: promosiMenunggu,
    banding_terbuka: bandingTerbuka,
    distribusi_kategori: distribusi,
    ringkasan_divisi: ringkasanDivisi,
    daftar_skor: summaries,
    pelatihan_aktif: pelatihanAktif,
  };
}

export function ensureTrainingRecommendationsForPeriod(
  db: DatabaseStore,
  idKaryawan: string,
  periode: string
): void {
  const rows = db.penilaian.filter(
    (p) =>
      p.id_karyawan === idKaryawan &&
      p.periode === periode &&
      p.granularity === 'MONTHLY'
  );
  if (rows.length === 0) return;

  const totalSkor = round1(rows.reduce((sum, r) => sum + r.skor, 0));
  const needsTraining = totalSkor < 70 || rows.some((r) => r.capaian_persen < 85);
  if (!needsTraining) return;

  const weakRows = [...rows]
    .filter((r) => r.capaian_persen < 90)
    .sort((a, b) => a.capaian_persen - b.capaian_persen)
    .slice(0, totalSkor < 70 ? 2 : 1);

  for (const weak of weakRows) {
    const ind = db.indikator.find((i) => i.id_indikator === weak.id_indikator);
    if (!ind) continue;
    const exists = db.rekomendasi_pelatihan.some(
      (r) =>
        r.id_karyawan === idKaryawan &&
        r.periode === periode &&
        r.id_indikator === ind.id_indikator
    );
    if (!exists) {
      db.rekomendasi_pelatihan.push({
        id_rekomendasi: `rek-${idKaryawan}-${periode}-${ind.id_indikator}-${Date.now()}`,
        id_karyawan: idKaryawan,
        periode,
        id_indikator: ind.id_indikator,
        nama_pelatihan: ind.pelatihan_saran,
        skor_pemicu: totalSkor,
        status: 'ASSIGNED',
        is_demo: db.system_config.data_mode === 'DEMO',
        created_at: new Date().toISOString(),
      });
    }
  }
}

export function buildTrendSeries(
  db: DatabaseStore,
  idKaryawan: string,
  granularity: Granularity,
  onlyApproved = false
) {
  const rows = db.penilaian.filter(
    (p) =>
      p.id_karyawan === idKaryawan &&
      p.granularity === granularity &&
      (!onlyApproved || p.status === 'APPROVED')
  );

  const grouped = new Map<string, number>();
  for (const r of rows) {
    grouped.set(r.periode, round1((grouped.get(r.periode) ?? 0) + r.skor));
  }

  return Array.from(grouped.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periode, skor]) => ({
      periode,
      skor,
      kategori: classifyKategori(skor),
    }));
}

import type { ArahIndikator, KpiKategori } from './types';

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Menghitung capaian MBO per indikator (maksimal 120%).
 * - higher_is_better: min((realisasi / target) * 100, 120)
 * - lower_is_better: jika realisasi <= 0 maka 120, selain itu min((target / realisasi) * 100, 120)
 */
export function calculateCapaian(
  realisasi: number,
  target: number,
  arah: ArahIndikator
): number {
  if (!Number.isFinite(realisasi) || realisasi < 0) {
    return 0;
  }

  if (arah === 'lower_is_better') {
    if (realisasi === 0) {
      return 120;
    }
    if (target <= 0) {
      return 0;
    }
    const raw = (target / realisasi) * 100;
    return round1(Math.min(raw, 120));
  }

  if (target <= 0) {
    return 0;
  }
  const raw = (realisasi / target) * 100;
  return round1(Math.min(raw, 120));
}

export function calculateSkorIndikator(capaianPersen: number, bobot: number): number {
  return round1((capaianPersen * bobot) / 100);
}

export function classifyKategori(totalSkor: number): KpiKategori {
  if (totalSkor > 110) return 'Sangat Baik';
  if (totalSkor >= 90) return 'Baik';
  if (totalSkor >= 70) return 'Cukup';
  return 'Kurang';
}

export function isIndicatorMet(
  realisasi: number,
  target: number,
  arah: ArahIndikator
): boolean {
  if (arah === 'lower_is_better') {
    return realisasi <= target;
  }
  return realisasi >= target;
}

export function formatScoreID(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0,0';
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatNumberID(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('id-ID');
}

export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '-';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTanggalID(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPeriodeLabel(periode: string): string {
  const months: Record<string, string> = {
    '01': 'Januari',
    '02': 'Februari',
    '03': 'Maret',
    '04': 'April',
    '05': 'Mei',
    '06': 'Juni',
    '07': 'Juli',
    '08': 'Agustus',
    '09': 'September',
    '10': 'Oktober',
    '11': 'November',
    '12': 'Desember',
  };
  const matchMonth = /^(\d{4})-(\d{2})$/.exec(periode);
  if (matchMonth) {
    return `${months[matchMonth[2]] ?? matchMonth[2]} ${matchMonth[1]}`;
  }
  const matchWeek = /^(\d{4})-W(\d{2})$/.exec(periode);
  if (matchWeek) {
    return `Minggu ${matchWeek[2]}, ${matchWeek[1]}`;
  }
  return periode;
}

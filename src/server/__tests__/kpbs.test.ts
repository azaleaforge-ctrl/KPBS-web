import { describe, expect, it } from 'vitest';
import {
  calculateCapaian,
  calculateSkorIndikator,
  classifyKategori,
  round1,
} from '@/lib/mbo';
import { serializeKaryawan } from '@/server/auth';
import { buildEmployeeSummaries } from '@/server/domain';
import { createInitialDemoDb } from '@/server/seedData';
import type { SessionUser } from '@/lib/types';

describe('Mesin Logika MBO & Seed Acuan Oktober 2025', () => {
  it('menghitung arah naik, arah turun, nol=120%, dan cap maksimal 120%', () => {
    expect(calculateCapaian(114.5, 100, 'higher_is_better')).toBe(114.5);
    expect(calculateCapaian(150, 100, 'higher_is_better')).toBe(120);
    expect(calculateCapaian(0, 1, 'lower_is_better')).toBe(120);
    expect(calculateCapaian(2, 1, 'lower_is_better')).toBe(50);
    expect(calculateSkorIndikator(114.5, 45)).toBe(51.5);
  });

  it('mengklasifikasikan 4 kategori skor KPI dengan tepat', () => {
    expect(classifyKategori(111.1)).toBe('Sangat Baik');
    expect(classifyKategori(110)).toBe('Baik');
    expect(classifyKategori(90)).toBe('Baik');
    expect(classifyKategori(88.2)).toBe('Cukup');
    expect(classifyKategori(70)).toBe('Cukup');
    expect(classifyKategori(59.7)).toBe('Kurang');
  });

  it('memuat 32 karyawan dan 23 indikator dengan total bobot 100% per divisi', () => {
    const db = createInitialDemoDb();
    expect(db.karyawan).toHaveLength(32);
    expect(db.indikator).toHaveLength(23);

    const divisiBobot = new Map<string, number>();
    for (const ind of db.indikator) {
      divisiBobot.set(ind.divisi, (divisiBobot.get(ind.divisi) ?? 0) + ind.bobot);
    }
    for (const [, total] of divisiBobot.entries()) {
      expect(round1(total)).toBe(100);
    }

    const summaries = buildEmployeeSummaries(db, {
      periode: '2025-10',
      granularity: 'MONTHLY',
    });

    const dede = summaries.find((s) => s.id_karyawan === 'K-002');
    const asep = summaries.find((s) => s.id_karyawan === 'K-001');
    const slamet = summaries.find((s) => s.id_karyawan === 'K-030');

    expect(dede?.total_skor).toBe(111.1);
    expect(dede?.kategori).toBe('Sangat Baik');

    expect(asep?.total_skor).toBe(88.2);
    expect(asep?.kategori).toBe('Cukup');

    expect(slamet?.total_skor).toBe(59.7);
    expect(slamet?.kategori).toBe('Kurang');
  });
});

describe('Keamanan RBAC & Proteksi Field Gaji', () => {
  it('menghapus gaji_pokok untuk Kepala Divisi dan Penyuluh, namun membukanya untuk Manajer & Keuangan', () => {
    const db = createInitialDemoDb();
    const emp = db.karyawan[0];

    const kadiv: SessionUser = {
      id_user: 'u1',
      id_karyawan: 'K-001',
      nama: 'Asep',
      email: 'asep@kpbs.co.id',
      role: 'KEPALA_DIVISI',
      divisi: 'Produksi',
    };
    const penyuluh: SessionUser = {
      id_user: 'u2',
      id_karyawan: 'KPBS-PYL01',
      nama: 'Bambang',
      email: 'penyuluh@kpbs.co.id',
      role: 'PENYULUH',
      divisi: null,
    };
    const manajer: SessionUser = {
      id_user: 'u3',
      id_karyawan: 'KPBS-MGR01',
      nama: 'Rahmat',
      email: 'manajer@kpbs.co.id',
      role: 'MANAJER',
      divisi: null,
    };
    const keuangan: SessionUser = {
      id_user: 'u4',
      id_karyawan: 'KPBS-KEU01',
      nama: 'Sari',
      email: 'keuangan@kpbs.co.id',
      role: 'ADMIN_KEUANGAN',
      divisi: null,
    };

    expect(serializeKaryawan({ ...emp }, penyuluh).gaji_pokok).toBeUndefined();
    expect(
      serializeKaryawan({ ...db.karyawan[1] }, kadiv).gaji_pokok
    ).toBeUndefined();
    expect(serializeKaryawan({ ...emp }, manajer).gaji_pokok).toBe(emp.gaji_pokok);
    expect(serializeKaryawan({ ...emp }, keuangan).gaji_pokok).toBe(emp.gaji_pokok);
  });
});

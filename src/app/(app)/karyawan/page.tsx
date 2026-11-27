'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  FileSpreadsheet,
  Lock,
  Plus,
  Search,
  SlidersHorizontal,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Avatar } from '@/components/ui/Avatar';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { MboGauge } from '@/components/ui/MboGauge';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import {
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import { formatRupiah } from '@/lib/mbo';
import {
  DIVISI_LIST,
  type Divisi,
  type Karyawan,
  type KaryawanSkorSummary,
  type LokasiKpbs,
  type SessionUser,
} from '@/lib/types';

interface KaryawanListResponse {
  items: Karyawan[];
  lokasi: LokasiKpbs[];
  canSeeSalary: boolean;
}

function KaryawanWorkspace({
  user,
  createOpen,
  setCreateOpen,
}: {
  user: SessionUser;
  createOpen: boolean;
  setCreateOpen: (open: boolean) => void;
}) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [divisi, setDivisi] = useState<string>(
    user.role === 'KEPALA_DIVISI' && user.divisi ? user.divisi : 'ALL'
  );
  const [lokasi, setLokasi] = useState('ALL');
  const [jabatan, setJabatan] = useState('ALL');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'kpi' | 'profil' | 'gaji'>('kpi');

  const [newEmp, setNewEmp] = useState({
    id_karyawan: '',
    nama: '',
    divisi: 'Produksi' as Divisi,
    jabatan: '',
    shift: 'Shift Pagi',
    lama_bekerja: '1 tahun',
    id_lokasi: 'LOC-PGL',
    email: '',
    gaji_pokok: '',
  });

  const [optDraft, setOptDraft] = useState<{
    pendidikan_terakhir?: string;
    alamat_rumah?: string;
    nomor_telepon?: string;
    status_kepegawaian?: string;
  }>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = {
    search: debouncedSearch,
    divisi,
    lokasi,
    jabatan,
  };

  const listQuery = useQuery({
    queryKey: ['karyawan', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.divisi !== 'ALL') params.set('divisi', filters.divisi);
      if (filters.lokasi !== 'ALL') params.set('lokasi', filters.lokasi);
      if (filters.jabatan !== 'ALL') params.set('jabatan', filters.jabatan);
      return apiFetch<KaryawanListResponse>(
        `/api/karyawan?${params.toString()}`
      );
    },
  });

  const detailQuery = useQuery({
    queryKey: ['karyawan', selectedId],
    queryFn: () =>
      apiFetch<{ karyawan: Karyawan; kpi: KaryawanSkorSummary | null }>(
        `/api/karyawan/${encodeURIComponent(selectedId!)}`
      ),
    enabled: selectedId !== null,
  });

  const optForm = {
    pendidikan_terakhir:
      optDraft.pendidikan_terakhir ??
      detailQuery.data?.karyawan.pendidikan_terakhir ??
      '',
    alamat_rumah:
      optDraft.alamat_rumah ?? detailQuery.data?.karyawan.alamat_rumah ?? '',
    nomor_telepon:
      optDraft.nomor_telepon ??
      detailQuery.data?.karyawan.nomor_telepon ??
      '',
    status_kepegawaian:
      optDraft.status_kepegawaian ??
      detailQuery.data?.karyawan.status_kepegawaian ??
      '',
  };

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch('/api/karyawan', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      notify('Karyawan asli KPBS berhasil ditambahkan.');
      setCreateOpen(false);
      setNewEmp({
        id_karyawan: '',
        nama: '',
        divisi: 'Produksi',
        jabatan: '',
        shift: 'Shift Pagi',
        lama_bekerja: '1 tahun',
        id_lokasi: 'LOC-PGL',
        email: '',
        gaji_pokok: '',
      });
      queryClient.invalidateQueries({ queryKey: ['karyawan'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menambah karyawan.',
        'error'
      );
    },
  });

  const saveOptionalMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch(
        `/api/karyawan/${encodeURIComponent(selectedId!)}/profil-opsional`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      ),
    onSuccess: () => {
      notify('Profil pribadi karyawan berhasil diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['karyawan'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menyimpan profil.',
        'error'
      );
    },
  });

  const canSeeSalary =
    user.role === 'MANAJER' || user.role === 'ADMIN_KEUANGAN';

  const items = listQuery.data?.items ?? [];
  const lokasiList = listQuery.data?.lokasi ?? [];
  const uniqueJabatan = Array.from(new Set(items.map((i) => i.jabatan))).sort();

  const activeFilterCount =
    (user.role !== 'KEPALA_DIVISI' && divisi !== 'ALL' ? 1 : 0) +
    (jabatan !== 'ALL' ? 1 : 0) +
    (lokasi !== 'ALL' ? 1 : 0);

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...newEmp,
      gaji_pokok: newEmp.gaji_pokok ? Number(newEmp.gaji_pokok) : undefined,
    });
  };

  return (
    <div className="space-y-5">
      {/* Bilah Pencarian & Filter */}
      <Panel padded={false} className="p-4">
        <div className="flex items-center gap-2.5 md:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <TextInput
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama atau ID..."
              aria-label="Cari karyawan"
              className="pl-9"
            />
          </div>
          <Button
            variant="secondary"
            icon={SlidersHorizontal}
            onClick={() => setMobileFilterOpen(true)}
          >
            Filter
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>

        <div className="hidden grid-cols-4 gap-3 md:grid">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <TextInput
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama atau ID (mis. K-002)..."
              aria-label="Cari karyawan"
              className="pl-9"
            />
          </div>

          <SelectInput
            aria-label="Filter divisi"
            value={divisi}
            disabled={user.role === 'KEPALA_DIVISI'}
            onChange={(e) => setDivisi(e.target.value)}
          >
            {user.role !== 'KEPALA_DIVISI' && (
              <option value="ALL">Semua Divisi</option>
            )}
            {DIVISI_LIST.map((d) => (
              <option key={d} value={d}>
                Divisi {d}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            aria-label="Filter jabatan"
            value={jabatan}
            onChange={(e) => setJabatan(e.target.value)}
          >
            <option value="ALL">Semua Jabatan</option>
            {uniqueJabatan.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            aria-label="Filter lokasi KPBS"
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
          >
            <option value="ALL">Semua Lokasi Pos</option>
            {lokasiList.map((l) => (
              <option key={l.id_lokasi} value={l.id_lokasi}>
                {l.nama_lokasi}
              </option>
            ))}
          </SelectInput>
        </div>
      </Panel>

      {listQuery.isLoading ? (
        <TableSkeleton rows={8} />
      ) : listQuery.isError ? (
        <ErrorState
          message="Gagal memuat daftar karyawan."
          onRetry={() => listQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <GuidedEmptyState
          title="Belum Ada Data Karyawan"
          description="Belum ada data karyawan yang sesuai filter atau data demo telah dibersihkan."
          action={
            user.role === 'ADMIN_HR' ? (
              <ButtonLink
                href="/pengaturan"
                variant="primary"
                icon={FileSpreadsheet}
              >
                Impor Data Karyawan Asli
              </ButtonLink>
            ) : null
          }
        />
      ) : (
        <Panel padded={false} className="overflow-hidden">
          {/* Tabel Desktop & Tablet */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs font-semibold text-ink-2">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nama & Jabatan</th>
                  <th className="px-4 py-3">Divisi</th>
                  <th className="hidden px-4 py-3 lg:table-cell">
                    Shift & Masa Kerja
                  </th>
                  <th className="hidden px-4 py-3 lg:table-cell">Lokasi Pos</th>
                  {canSeeSalary && (
                    <th className="px-4 py-3 text-right">Gaji Pokok</th>
                  )}
                  <th className="w-8 px-2 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((emp) => (
                  <tr
                    key={emp.id_karyawan}
                    onClick={() => {
                      setSelectedId(emp.id_karyawan);
                      setOptDraft({});
                      setDrawerTab('kpi');
                    }}
                    className="group h-[50px] cursor-pointer transition-colors hover:bg-brand-soft/40"
                  >
                    <td className="font-mono-tabular px-4 py-2 text-xs font-semibold text-brand">
                      {emp.id_karyawan}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={emp.nama} size="sm" />
                        <div>
                          <p className="font-semibold text-ink group-hover:text-brand">
                            {emp.nama}
                          </p>
                          <p className="text-xs text-ink-3">{emp.jabatan}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-xs font-medium text-ink">
                      {emp.divisi}
                    </td>
                    <td className="hidden px-4 py-2 text-xs text-ink-2 lg:table-cell">
                      {emp.shift} · {emp.lama_bekerja}
                    </td>
                    <td className="hidden px-4 py-2 text-xs text-ink-2 lg:table-cell">
                      {emp.nama_lokasi ?? emp.id_lokasi}
                    </td>
                    {canSeeSalary && (
                      <td className="font-mono-tabular px-4 py-2 text-right text-xs font-semibold text-ink">
                        {formatRupiah(emp.gaji_pokok)}
                      </td>
                    )}
                    <td className="px-2 py-2 text-right">
                      <ChevronRight className="h-4 w-4 -translate-x-1 text-brand opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu Mobile (< md) */}
          <div className="space-y-3 p-4 md:hidden">
            {items.map((emp) => (
              <button
                key={emp.id_karyawan}
                type="button"
                onClick={() => {
                  setSelectedId(emp.id_karyawan);
                  setOptDraft({});
                  setDrawerTab('kpi');
                }}
                className="w-full rounded-2xl border border-line bg-canvas/50 p-4 text-left transition-colors hover:bg-surface"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={emp.nama} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{emp.nama}</p>
                    <p className="truncate text-xs text-ink-2">
                      {emp.id_karyawan} · {emp.divisi} · {emp.jabatan}
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-ink-3">
                  {emp.shift} · {emp.lama_bekerja} ·{' '}
                  {emp.nama_lokasi ?? emp.id_lokasi}
                </p>
                {canSeeSalary && (
                  <p className="font-mono-tabular mt-2 border-t border-line pt-2 text-xs font-semibold text-brand">
                    Gaji Pokok: {formatRupiah(emp.gaji_pokok)}
                  </p>
                )}
              </button>
            ))}
          </div>
        </Panel>
      )}

      {/* Sheet Filter Mobile */}
      <SlideOverDrawer
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="Saring Karyawan"
        subtitle="Pilih divisi, jabatan, atau lokasi pos"
      >
        <div className="space-y-4">
          <Field label="Divisi">
            <SelectInput
              value={divisi}
              disabled={user.role === 'KEPALA_DIVISI'}
              onChange={(e) => setDivisi(e.target.value)}
            >
              {user.role !== 'KEPALA_DIVISI' && (
                <option value="ALL">Semua Divisi</option>
              )}
              {DIVISI_LIST.map((d) => (
                <option key={d} value={d}>
                  Divisi {d}
                </option>
              ))}
            </SelectInput>
          </Field>

          <Field label="Jabatan">
            <SelectInput
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
            >
              <option value="ALL">Semua Jabatan</option>
              {uniqueJabatan.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </SelectInput>
          </Field>

          <Field label="Lokasi Pos KPBS">
            <SelectInput
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
            >
              <option value="ALL">Semua Lokasi Pos</option>
              {lokasiList.map((l) => (
                <option key={l.id_lokasi} value={l.id_lokasi}>
                  {l.nama_lokasi}
                </option>
              ))}
            </SelectInput>
          </Field>

          <div className="flex gap-2.5 pt-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                if (user.role !== 'KEPALA_DIVISI') setDivisi('ALL');
                setJabatan('ALL');
                setLokasi('ALL');
              }}
            >
              Reset
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => setMobileFilterOpen(false)}
            >
              Terapkan
            </Button>
          </div>
        </div>
      </SlideOverDrawer>

      {/* Drawer Detail Karyawan */}
      <SlideOverDrawer
        open={selectedId !== null}
        onClose={() => setSelectedId(null)}
        title={detailQuery.data?.karyawan.nama ?? 'Memuat Profil...'}
        subtitle={
          detailQuery.data?.karyawan
            ? `${detailQuery.data.karyawan.id_karyawan} · ${detailQuery.data.karyawan.divisi} · ${detailQuery.data.karyawan.jabatan}`
            : ''
        }
      >
        {detailQuery.isLoading || !detailQuery.data ? (
          <TableSkeleton rows={4} />
        ) : (
          <div className="space-y-5">
            <SegmentedControl
              options={[
                { value: 'kpi' as const, label: 'Ringkasan & KPI' },
                { value: 'profil' as const, label: 'Profil Pribadi' },
                ...(canSeeSalary
                  ? [{ value: 'gaji' as const, label: 'Info Gaji' }]
                  : []),
              ]}
              value={drawerTab}
              onChange={setDrawerTab}
              layoutId="karyawan-drawer-tab"
              size="sm"
              scrollable
            />

            {drawerTab === 'kpi' && (
              <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-canvas p-4 text-xs">
                  <div>
                    <dt className="text-ink-3">Shift Kerja</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {detailQuery.data.karyawan.shift}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-3">Lama Bekerja</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {detailQuery.data.karyawan.lama_bekerja}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-ink-3">Lokasi Penugasan</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {detailQuery.data.karyawan.nama_lokasi}
                    </dd>
                  </div>
                </dl>

                {detailQuery.data.kpi ? (
                  <div className="rounded-2xl border border-line bg-surface p-5">
                    <MboGauge score={detailQuery.data.kpi.total_skor} />
                  </div>
                ) : (
                  <p className="rounded-xl border border-line bg-surface p-4 text-xs text-ink-2">
                    Belum ada penilaian KPI pada periode aktif ini.
                  </p>
                )}
              </div>
            )}

            {drawerTab === 'profil' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveOptionalMutation.mutate(optForm);
                }}
                className="space-y-4"
              >
                <Field label="Pendidikan Terakhir">
                  <TextInput
                    type="text"
                    value={optForm.pendidikan_terakhir}
                    disabled={user.role !== 'ADMIN_HR'}
                    onChange={(e) =>
                      setOptDraft((prev) => ({
                        ...prev,
                        pendidikan_terakhir: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Nomor Telepon / WhatsApp">
                  <TextInput
                    type="text"
                    value={optForm.nomor_telepon}
                    disabled={user.role !== 'ADMIN_HR'}
                    onChange={(e) =>
                      setOptDraft((prev) => ({
                        ...prev,
                        nomor_telepon: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Alamat Rumah">
                  <TextArea
                    rows={3}
                    value={optForm.alamat_rumah}
                    disabled={user.role !== 'ADMIN_HR'}
                    onChange={(e) =>
                      setOptDraft((prev) => ({
                        ...prev,
                        alamat_rumah: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Status Kepegawaian">
                  <TextInput
                    type="text"
                    value={optForm.status_kepegawaian}
                    disabled={user.role !== 'ADMIN_HR'}
                    onChange={(e) =>
                      setOptDraft((prev) => ({
                        ...prev,
                        status_kepegawaian: e.target.value,
                      }))
                    }
                  />
                </Field>

                {user.role === 'ADMIN_HR' && (
                  <Button
                    type="submit"
                    variant="primary"
                    icon={UserCheck}
                    fullWidth
                    loading={saveOptionalMutation.isPending}
                  >
                    Simpan Profil Opsional
                  </Button>
                )}
              </form>
            )}

            {drawerTab === 'gaji' && canSeeSalary && (
              <div className="space-y-3 rounded-2xl border border-brand-line bg-brand-soft p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-brand">
                  <Wallet className="h-4 w-4" />
                  <span>Informasi Gaji & Kompensasi (Akses Terbatas)</span>
                </div>
                <p className="font-mono-tabular font-display text-2xl font-bold text-ink">
                  {formatRupiah(detailQuery.data.karyawan.gaji_pokok)}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-ink-2">
                  <Lock className="h-3.5 w-3.5" />
                  Data kompensasi hanya dapat diakses oleh Manajer dan Admin
                  Keuangan.
                </p>
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>

      {/* Modal Tambah Karyawan Baru (Admin HR) */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Karyawan KPBS"
        subtitle="Data baru tersimpan sebagai data produksi resmi (non-demo)."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="ID Karyawan">
              <TextInput
                type="text"
                required
                placeholder="Mis. K-101"
                value={newEmp.id_karyawan}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, id_karyawan: e.target.value })
                }
              />
            </Field>
            <Field label="Nama Lengkap">
              <TextInput
                type="text"
                required
                value={newEmp.nama}
                onChange={(e) => setNewEmp({ ...newEmp, nama: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Divisi">
              <SelectInput
                value={newEmp.divisi}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, divisi: e.target.value as Divisi })
                }
              >
                {DIVISI_LIST.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Jabatan">
              <TextInput
                type="text"
                required
                placeholder="Mis. Petugas Penimbangan"
                value={newEmp.jabatan}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, jabatan: e.target.value })
                }
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Shift">
              <SelectInput
                value={newEmp.shift}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, shift: e.target.value })
                }
              >
                <option value="Shift Pagi">Shift Pagi</option>
                <option value="Shift Siang">Shift Siang</option>
                <option value="Shift Malam">Shift Malam</option>
                <option value="Shift Reguler">Shift Reguler</option>
              </SelectInput>
            </Field>
            <Field label="Lama Bekerja">
              <TextInput
                type="text"
                required
                value={newEmp.lama_bekerja}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, lama_bekerja: e.target.value })
                }
              />
            </Field>
            <Field label="Lokasi KPBS">
              <SelectInput
                value={newEmp.id_lokasi}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, id_lokasi: e.target.value })
                }
              >
                {lokasiList.map((l) => (
                  <option key={l.id_lokasi} value={l.id_lokasi}>
                    {l.nama_lokasi}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Email Akun (Opsional)">
              <TextInput
                type="email"
                placeholder="nama@kpbs.co.id"
                value={newEmp.email}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, email: e.target.value })
                }
              />
            </Field>
            <Field label="Gaji Pokok Rp (Opsional)">
              <TextInput
                type="number"
                min={0}
                placeholder="4000000"
                value={newEmp.gaji_pokok}
                onChange={(e) =>
                  setNewEmp({ ...newEmp, gaji_pokok: e.target.value })
                }
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createMutation.isPending}
            >
              Simpan Karyawan
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

export default function KaryawanPage() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <AuthenticatedPage
      pageTitle="Manajemen Data Karyawan"
      pageSubtitle="Pencarian cepat, rincian atribut wajib KPBS, dan profil pribadi karyawan."
      breadcrumbs={['Sistem KPI KPBS', 'Karyawan']}
      backHref="/dashboard"
      primaryAction={(user) =>
        user.role === 'ADMIN_HR' ? (
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => setCreateOpen(true)}
          >
            Tambah Karyawan
          </Button>
        ) : null
      }
    >
      {({ user }) => (
        <KaryawanWorkspace
          user={user}
          createOpen={createOpen}
          setCreateOpen={setCreateOpen}
        />
      )}
    </AuthenticatedPage>
  );
}

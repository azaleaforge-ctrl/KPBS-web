'use client';

import { Save } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field, TextArea, TextInput } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { ErrorState, TableSkeleton } from '@/components/ui/StateViews';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import type { Karyawan, SessionUser } from '@/lib/types';

function ProfilWorkspace({ user }: { user: SessionUser }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const idKaryawan = user.id_karyawan ?? '';

  const query = useQuery({
    queryKey: ['karyawan', idKaryawan],
    queryFn: () =>
      apiFetch<{ karyawan: Karyawan }>(
        `/api/karyawan/${encodeURIComponent(idKaryawan)}`
      ),
    enabled: Boolean(idKaryawan),
  });

  const [formDraft, setFormDraft] = useState<{
    pendidikan_terakhir?: string;
    alamat_rumah?: string;
    nomor_telepon?: string;
    status_kepegawaian?: string;
  }>({});

  const form = {
    pendidikan_terakhir:
      formDraft.pendidikan_terakhir ??
      query.data?.karyawan.pendidikan_terakhir ??
      '',
    alamat_rumah:
      formDraft.alamat_rumah ?? query.data?.karyawan.alamat_rumah ?? '',
    nomor_telepon:
      formDraft.nomor_telepon ?? query.data?.karyawan.nomor_telepon ?? '',
    status_kepegawaian:
      formDraft.status_kepegawaian ??
      query.data?.karyawan.status_kepegawaian ??
      '',
  };

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch(
        `/api/karyawan/${encodeURIComponent(idKaryawan)}/profil-opsional`,
        {
          method: 'PATCH',
          body: JSON.stringify(form),
        }
      ),
    onSuccess: () => {
      notify('Data profil pribadi berhasil disimpan.');
      queryClient.invalidateQueries({ queryKey: ['karyawan', idKaryawan] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menyimpan profil.',
        'error'
      );
    },
  });

  if (query.isLoading) return <TableSkeleton rows={5} />;
  if (query.isError || !query.data) {
    return (
      <ErrorState
        message="Gagal memuat profil karyawan."
        onRetry={() => query.refetch()}
      />
    );
  }

  const emp = query.data.karyawan;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Panel title="Identitas Kepegawaian KPBS">
          <div className="mb-5 flex items-center gap-3.5 rounded-2xl border border-line bg-canvas p-4">
            <Avatar name={emp.nama} size="lg" />
            <div>
              <p className="font-display text-lg font-bold text-ink">
                {emp.nama}
              </p>
              <p className="text-xs text-ink-2">
                {emp.divisi} · {emp.jabatan}
              </p>
            </div>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-line pb-2">
              <dt className="text-ink-3">ID Karyawan</dt>
              <dd className="font-mono-tabular font-semibold">{emp.id_karyawan}</dd>
            </div>
            <div className="flex justify-between border-b border-line pb-2">
              <dt className="text-ink-3">Shift & Masa Kerja</dt>
              <dd className="text-right">
                {emp.shift} · {emp.lama_bekerja}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-3">Lokasi Pos</dt>
              <dd className="font-medium">{emp.nama_lokasi}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <div className="lg:col-span-7">
        <Panel
          title="Lengkapi Profil Pribadi Opsional"
          description="Anda dapat memperbarui informasi kontak dan riwayat pendidikan secara mandiri."
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Pendidikan Terakhir">
              <TextInput
                type="text"
                value={form.pendidikan_terakhir}
                onChange={(e) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    pendidikan_terakhir: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Nomor Telepon / WhatsApp">
              <TextInput
                type="text"
                value={form.nomor_telepon}
                onChange={(e) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    nomor_telepon: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Alamat Rumah">
              <TextArea
                rows={3}
                value={form.alamat_rumah}
                onChange={(e) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    alamat_rumah: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Status Kepegawaian">
              <TextInput
                type="text"
                value={form.status_kepegawaian}
                onChange={(e) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    status_kepegawaian: e.target.value,
                  }))
                }
              />
            </Field>
            <Button
              type="submit"
              variant="primary"
              icon={Save}
              loading={mutation.isPending}
            >
              Simpan Profil
            </Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

export default function ProfilPage() {
  return (
    <AuthenticatedPage
      pageTitle="Profil Pribadi Opsional"
      pageSubtitle="Kelengkapan data pribadi mandiri karyawan KPBS Pangalengan."
      breadcrumbs={['Sistem KPI KPBS', 'Profil Opsional']}
      backHref="/kpi-saya"
    >
      {({ user }) => <ProfilWorkspace user={user} />}
    </AuthenticatedPage>
  );
}

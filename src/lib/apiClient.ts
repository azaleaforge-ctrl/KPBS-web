import type { ApiMeta, ApiResponse } from './types';

export class ApiClientError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    code = 'UNKNOWN_ERROR',
    status = 500,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const ERROR_MESSAGES_ID: Record<string, string> = {
  WEIGHT_NOT_100: 'Total bobot indikator harus tepat 100% sebelum disimpan.',
  DIVISION_SCOPE_VIOLATION: 'Akses ditolak: Anda hanya dapat mengelola data divisi Anda sendiri.',
  OVERRIDE_REASON_REQUIRED: 'Alasan koreksi manual wajib diisi minimal 10 karakter.',
  UNAUTHORIZED: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  FORBIDDEN: 'Role akun Anda tidak memiliki izin untuk melakukan aksi ini.',
  INVALID_CREDENTIALS: 'ID Karyawan/Email atau kata sandi tidak sesuai.',
  INVALID_CONFIRM_PHRASE: 'Frasa konfirmasi harus persis "HAPUS DATA DEMO".',
};

export async function apiFetchWithMeta<T>(
  input: string,
  init?: RequestInit
): Promise<{ data: T; meta: ApiMeta }> {
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const headers = new Headers(init?.headers);
  if (!isFormData && !headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      'Gagal membaca respon dari server.',
      'INVALID_JSON',
      res.status
    );
  }

  if (!res.ok || !payload.success || payload.data === null) {
    const code = payload?.error?.code ?? 'HTTP_ERROR';
    const fallbackMessage = ERROR_MESSAGES_ID[code] ?? 'Terjadi kesalahan pada server.';
    throw new ApiClientError(
      payload?.error?.message || fallbackMessage,
      code,
      res.status,
      payload?.error?.details
    );
  }

  return { data: payload.data, meta: payload.meta };
}

export async function apiFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const { data } = await apiFetchWithMeta<T>(input, init);
  return data;
}

export async function downloadFromApi(url: string, fallbackFilename: string): Promise<void> {
  const res = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!res.ok) {
    let msg = 'Gagal mengunduh berkas.';
    try {
      const json = (await res.json()) as ApiResponse<unknown>;
      if (json?.error?.message) msg = json.error.message;
    } catch {
      // keep default message
    }
    throw new ApiClientError(msg, 'DOWNLOAD_FAILED', res.status);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const match = /filename="?([^"]+)"?/i.exec(disposition);
  const filename = match?.[1] ?? fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

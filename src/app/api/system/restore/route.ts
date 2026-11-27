import { NextRequest } from 'next/server';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import { restoreBackupArchive } from '@/server/db';

export async function POST(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return jsonError('BAD_REQUEST', 'Unggah file cadangan (.json.gz) dalam form data.', 400, auth.db);
  }

  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    return jsonError('BAD_REQUEST', 'File cadangan belum dipilih.', 400, auth.db);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    const result = await restoreBackupArchive(buffer);
    return jsonOk(result, auth.db, 200);
  } catch (err) {
    const code = err instanceof Error ? err.message : 'RESTORE_FAILED';
    const messageMap: Record<string, string> = {
      INVALID_BACKUP_FORMAT: 'Format file cadangan tidak valid (harus .json.gz hasil ekspor sistem).',
      INVALID_BACKUP_SCHEMA: 'Struktur skema cadangan tidak dikenali.',
      CHECKSUM_MISMATCH: 'Validasi checksum SHA-256 gagal. File cadangan mungkin rusak.',
    };
    return jsonError(
      code,
      messageMap[code] ?? 'Gagal memulihkan cadangan database.',
      422,
      auth.db
    );
  }
}

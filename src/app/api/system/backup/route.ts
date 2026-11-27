import { NextRequest, NextResponse } from 'next/server';
import { jsonError, jsonOk, requireSession } from '@/server/auth';
import {
  createBackupArchive,
  getBackupFileBuffer,
  listBackupArchives,
} from '@/server/db';

export async function GET(req: NextRequest) {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const fileParam = req.nextUrl.searchParams.get('file');
  if (fileParam) {
    const buffer = getBackupFileBuffer(fileParam);
    if (!buffer) {
      return jsonError('NOT_FOUND', 'File cadangan tidak ditemukan.', 404, auth.db);
    }
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/gzip',
        'Content-Disposition': `attachment; filename="${fileParam}"`,
      },
    });
  }

  const archives = listBackupArchives();
  return jsonOk({ archives }, auth.db);
}

export async function POST() {
  const auth = await requireSession(['ADMIN_HR']);
  if (!auth.ok) return auth.response;

  const archive = await createBackupArchive('backup_manual');
  const archives = listBackupArchives();
  return jsonOk({ archive, archives }, auth.db, 201);
}

import { clearSessionCookie, jsonOk } from '@/server/auth';
import { readDb } from '@/server/db';

export async function POST() {
  const db = await readDb();
  const res = jsonOk({ loggedOut: true }, db, 200);
  return clearSessionCookie(res);
}

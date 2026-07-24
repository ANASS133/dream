import { cookies } from "next/headers";

import { decryptSession, YOUTUBE_SESSION_COOKIE } from "@/lib/youtube-oauth";
import { revokeYouTubeToken } from "@/lib/youtube-oauth-core";

export async function POST() {
  const cookieStore = await cookies();
  const value = cookieStore.get(YOUTUBE_SESSION_COOKIE)?.value;
  const session = value ? decryptSession(value) : null;
  if (session?.accessToken) {
    await revokeYouTubeToken(session.refreshToken ?? session.accessToken).catch(() => false);
  }
  cookieStore.delete(YOUTUBE_SESSION_COOKIE);
  return Response.json({ connected: false });
}

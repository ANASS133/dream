import { cookies } from "next/headers";

import { decryptSession, getOAuthConfiguration, YOUTUBE_SESSION_COOKIE } from "@/lib/youtube-oauth";
import { getUploadPermissionStatus } from "@/lib/youtube-oauth-core";

export const dynamic = "force-dynamic";

export async function GET() {
  const configuration = getOAuthConfiguration();
  const value = (await cookies()).get(YOUTUBE_SESSION_COOKIE)?.value;
  const session = value ? decryptSession(value) : null;
  const uploadPermission = getUploadPermissionStatus(session?.grantedScopes);
  return Response.json({ configured: configuration.configured, connected: Boolean(session), channel: session?.channel ?? null, uploadEnabled: uploadPermission.enabled, uploadPermissionLabel: uploadPermission.label });
}

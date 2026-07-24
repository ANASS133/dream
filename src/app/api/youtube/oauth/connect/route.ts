import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

import { getOAuthConfiguration, oauthRedirectUri, secureCookie, YOUTUBE_STATE_COOKIE } from "@/lib/youtube-oauth";
import { buildYouTubeAuthorizationUrl } from "@/lib/youtube-oauth-core";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { clientId, configured } = getOAuthConfiguration();
  if (!configured || !clientId) return Response.redirect(new URL("/football/settings?youtube=not-configured", request.url));

  const state = randomBytes(32).toString("base64url");
  (await cookies()).set(YOUTUBE_STATE_COOKIE, state, { ...secureCookie, maxAge: 10 * 60 });
  return Response.redirect(buildYouTubeAuthorizationUrl({ clientId, redirectUri: oauthRedirectUri(request.url), state }));
}

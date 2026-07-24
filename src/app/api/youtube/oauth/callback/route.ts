import { cookies } from "next/headers";

import { encryptSession, getOAuthConfiguration, oauthRedirectUri, secureCookie, YOUTUBE_SESSION_COOKIE, YOUTUBE_STATE_COOKIE, type YouTubeSession } from "@/lib/youtube-oauth";
import { hasUploadScope, isValidOAuthState, normalizeGrantedScopes } from "@/lib/youtube-oauth-core";

type TokenResponse = { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error_description?: string };
type ChannelResponse = { items?: Array<{ id: string; snippet: { title: string; thumbnails?: Record<string, { url: string }> }; statistics?: { subscriberCount?: string; videoCount?: string } }>; error?: { message?: string } };

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(YOUTUBE_STATE_COOKIE)?.value;
  cookieStore.delete(YOUTUBE_STATE_COOKIE);
  if (!isValidOAuthState(expectedState, url.searchParams.get("state"))) return Response.redirect(new URL("/football/settings?youtube=invalid-state", request.url));
  const code = url.searchParams.get("code");
  const { clientId, clientSecret, configured } = getOAuthConfiguration();
  if (!code || !configured || !clientId || !clientSecret) return Response.redirect(new URL("/football/settings?youtube=failed", request.url));

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: oauthRedirectUri(request.url), grant_type: "authorization_code" }),
      cache: "no-store",
    });
    const tokens = (await tokenResponse.json()) as TokenResponse;
    if (!tokenResponse.ok || !tokens.access_token) throw new Error(tokens.error_description ?? "Token exchange failed.");

    const channelResponse = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true", { headers: { Authorization: `Bearer ${tokens.access_token}` }, cache: "no-store" });
    const channels = (await channelResponse.json()) as ChannelResponse;
    const channel = channels.items?.[0];
    if (!channelResponse.ok || !channel) throw new Error(channels.error?.message ?? "No YouTube channel was found for this account.");

    const grantedScopes = normalizeGrantedScopes(tokens.scope);
    const session: YouTubeSession = {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000,
      grantedScopes,
      channel: {
        id: channel.id,
        title: channel.snippet.title,
        thumbnailUrl: channel.snippet.thumbnails?.high?.url ?? channel.snippet.thumbnails?.default?.url ?? "",
        subscriberCount: Number(channel.statistics?.subscriberCount ?? 0),
        videoCount: Number(channel.statistics?.videoCount ?? 0),
      },
    };
    cookieStore.set(YOUTUBE_SESSION_COOKIE, encryptSession(session), { ...secureCookie, maxAge: 60 * 60 * 24 * 30 });
    return Response.redirect(new URL(hasUploadScope(grantedScopes) ? "/football/settings?youtube=connected" : "/football/settings?youtube=missing-upload-scope", request.url));
  } catch (error) {
    console.error("YouTube OAuth callback error:", error);
    return Response.redirect(new URL("/football/settings?youtube=failed", request.url));
  }
}

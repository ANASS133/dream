import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export const YOUTUBE_SESSION_COOKIE = "football-youtube-session";
export const YOUTUBE_STATE_COOKIE = "football-youtube-oauth-state";
export { YOUTUBE_READ_SCOPE, YOUTUBE_UPLOAD_SCOPE } from "./youtube-oauth-core";

export type YouTubeSession = {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  grantedScopes: string[];
  channel: { id: string; title: string; thumbnailUrl: string; subscriberCount: number; videoCount: number };
};

export function getOAuthConfiguration() {
  const clientId = process.env.YOUTUBE_CLIENT_ID?.trim();
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET?.trim();
  return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
}

function encryptionKey() {
  const { clientSecret } = getOAuthConfiguration();
  if (!clientSecret) throw new Error("YouTube OAuth credentials are not configured.");
  return createHash("sha256").update(clientSecret).digest();
}

export function encryptSession(session: YouTubeSession) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function decryptSession(value: string): YouTubeSession | null {
  try {
    const payload = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), payload.subarray(0, 12));
    decipher.setAuthTag(payload.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8")) as YouTubeSession;
  } catch {
    return null;
  }
}

export function oauthRedirectUri(requestUrl: string) {
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  return `${configuredOrigin || new URL(requestUrl).origin}/api/youtube/oauth/callback`;
}

export async function refreshYouTubeSession(session: YouTubeSession, fetchImpl: typeof fetch = fetch) {
  if (session.expiresAt > Date.now() + 60_000) return session;
  if (!session.refreshToken) throw new Error("Reconnect YouTube to refresh authorization.");
  const { clientId, clientSecret } = getOAuthConfiguration();
  if (!clientId || !clientSecret) throw new Error("YouTube OAuth credentials are not configured.");
  const response = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: session.refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  const result = await response.json() as { access_token?: string; expires_in?: number; error_description?: string };
  if (!response.ok || !result.access_token) throw new Error(result.error_description ?? "Unable to refresh YouTube authorization.");
  return { ...session, accessToken: result.access_token, expiresAt: Date.now() + (result.expires_in ?? 3600) * 1000 };
}

export const secureCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

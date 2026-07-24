export const YOUTUBE_READ_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
export const YOUTUBE_UPLOAD_SCOPE = "https://www.googleapis.com/auth/youtube.upload";
export const YOUTUBE_OAUTH_SCOPES = [YOUTUBE_READ_SCOPE, YOUTUBE_UPLOAD_SCOPE] as const;

export function normalizeGrantedScopes(value: string | string[] | undefined) {
  const scopes = Array.isArray(value) ? value : (value ?? "").split(/\s+/);
  return [...new Set(scopes.map((scope) => scope.trim()).filter(Boolean))];
}

export function hasUploadScope(scopes: readonly string[] | undefined) {
  return scopes?.includes(YOUTUBE_UPLOAD_SCOPE) ?? false;
}

export function getUploadPermissionStatus(scopes: readonly string[] | undefined) {
  return hasUploadScope(scopes)
    ? { enabled: true, label: "Upload permission enabled" }
    : { enabled: false, label: "Reconnect to enable uploads" };
}

export function isValidOAuthState(expected: string | undefined, received: string | null) {
  return Boolean(expected && received && expected === received);
}

export function buildYouTubeAuthorizationUrl(input: { clientId: string; redirectUri: string; state: string }) {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: "code",
    scope: YOUTUBE_OAUTH_SCOPES.join(" "),
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent",
    state: input.state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function revokeYouTubeToken(token: string | undefined, fetchImpl: typeof fetch = fetch) {
  if (!token) return false;
  const response = await fetchImpl(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST" });
  return response.ok;
}

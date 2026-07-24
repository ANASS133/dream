import { describe, expect, it, vi } from "vitest";

import {
  buildYouTubeAuthorizationUrl,
  getUploadPermissionStatus,
  hasUploadScope,
  isValidOAuthState,
  normalizeGrantedScopes,
  revokeYouTubeToken,
  YOUTUBE_READ_SCOPE,
  YOUTUBE_UPLOAD_SCOPE,
} from "./youtube-oauth-core";

describe("YouTube publishing OAuth", () => {
  const authorizationUrl = new URL(buildYouTubeAuthorizationUrl({ clientId: "client", redirectUri: "https://studio.test/api/youtube/oauth/callback", state: "csrf-state" }));

  it("requests both readonly and upload scopes with offline consent", () => {
    const scopes = authorizationUrl.searchParams.get("scope")?.split(" ");
    expect(scopes).toContain(YOUTUBE_READ_SCOPE);
    expect(scopes).toContain(YOUTUBE_UPLOAD_SCOPE);
    expect(authorizationUrl.searchParams.get("access_type")).toBe("offline");
    expect(authorizationUrl.searchParams.get("prompt")).toBe("consent");
    expect(authorizationUrl.searchParams.get("include_granted_scopes")).toBe("true");
  });

  it("validates granted upload scope and reports a missing-scope warning", () => {
    expect(hasUploadScope(normalizeGrantedScopes(`${YOUTUBE_READ_SCOPE} ${YOUTUBE_UPLOAD_SCOPE}`))).toBe(true);
    expect(getUploadPermissionStatus([YOUTUBE_READ_SCOPE])).toEqual({ enabled: false, label: "Reconnect to enable uploads" });
  });

  it("requires an exact CSRF state match", () => {
    expect(isValidOAuthState("expected", "expected")).toBe(true);
    expect(isValidOAuthState("expected", "wrong")).toBe(false);
    expect(isValidOAuthState(undefined, "expected")).toBe(false);
  });

  it("revokes the refresh token when disconnecting", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
    await expect(revokeYouTubeToken("refresh-token", fetchMock)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("https://oauth2.googleapis.com/revoke?token=refresh-token", { method: "POST" });
  });
});

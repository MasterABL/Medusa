import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { decryptOAuthToken, encryptOAuthToken } from '@/lib/google/tokenCrypto';

const TABLE = 'spotify_oauth_connections';
const OWNER_CONNECTION = `${TABLE}?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}`;

interface SpotifyConnection {
  access_token_enc: string;
  refresh_token_enc: string;
  token_expires_at: string;
}

interface SpotifyTokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

async function requestTokens(clientId: string, params: Record<string, string>): Promise<SpotifyTokens | null> {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: clientId, ...params }),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    if (params.grant_type === 'refresh_token' && response.status === 400) {
      const error = await response.json().catch(() => null);
      if (error?.error === 'invalid_grant') return null;
    }
    throw new Error('Spotify token request failed.');
  }

  const tokens: Partial<SpotifyTokens> | null = await response.json();
  if (
    !tokens ||
    typeof tokens.access_token !== 'string' || !tokens.access_token.trim() ||
    typeof tokens.expires_in !== 'number' || !Number.isSafeInteger(tokens.expires_in) ||
    tokens.expires_in <= 0 ||
    (tokens.refresh_token !== undefined &&
      (typeof tokens.refresh_token !== 'string' || !tokens.refresh_token.trim()))
  ) {
    throw new Error('Invalid Spotify token response.');
  }

  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_in: tokens.expires_in,
  };
}

function encryptConnection(tokens: SpotifyTokens, previousRefreshToken?: string): SpotifyConnection {
  const refreshToken = tokens.refresh_token ? encryptOAuthToken(tokens.refresh_token) : previousRefreshToken;
  if (!refreshToken) throw new Error('Spotify did not supply a refresh token.');

  return {
    access_token_enc: encryptOAuthToken(tokens.access_token),
    refresh_token_enc: refreshToken,
    token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
  };
}

export async function connectSpotify(clientId: string, code: string, codeVerifier: string, redirectUri: string) {
  const tokens = await requestTokens(clientId, {
    grant_type: 'authorization_code',
    code,
    code_verifier: codeVerifier,
    redirect_uri: redirectUri,
  });
  if (!tokens) throw new Error('Spotify authorization failed.');

  await sbRest(`${TABLE}?on_conflict=owner_key`, {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      ...encryptConnection(tokens),
    },
  });
}

export async function hasSpotifyConnection(): Promise<boolean> {
  const rows = await sbRest<Array<{ owner_key: string }>>(
    `${OWNER_CONNECTION}&select=owner_key&limit=1`,
  );
  if (!Array.isArray(rows)) throw new Error('Invalid Spotify connection response.');
  return rows.length > 0;
}

export async function getSpotifyAccessToken(clientId: string): Promise<string | null> {
  const rows = await sbRest<SpotifyConnection[]>(
    `${OWNER_CONNECTION}&select=access_token_enc,refresh_token_enc,token_expires_at&limit=1`,
  );
  const connection = rows[0];
  if (!connection) return null;

  if (Date.parse(connection.token_expires_at) > Date.now() + 30_000) {
    return decryptOAuthToken(connection.access_token_enc);
  }

  const tokens = await requestTokens(clientId, {
    grant_type: 'refresh_token',
    refresh_token: decryptOAuthToken(connection.refresh_token_enc),
  });
  if (!tokens) return null;

  // Match the token read above so a refresh cannot overwrite a newer authorization.
  const previousToken = encodeURIComponent(connection.access_token_enc);
  const updated = await sbRest<Array<{ owner_key: string }>>(
    `${OWNER_CONNECTION}&access_token_enc=eq.${previousToken}&select=owner_key`,
    {
      method: 'PATCH',
      prefer: 'return=representation',
      body: encryptConnection(tokens, connection.refresh_token_enc),
    },
  );
  if (updated.length !== 1) throw new Error('Spotify connection changed during refresh.');
  return tokens.access_token;
}

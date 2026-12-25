import { describe, expect, it } from 'vitest';
import {
  decryptOAuthToken,
  encryptOAuthToken,
  generateOAuthState,
  generatePkcePair,
} from '../tokenCrypto';
import {
  buildGoogleAuthUrl,
  classifyGmailPriorityBucket,
  GOOGLE_OAUTH_SCOPES,
} from '../googleClient';

const TEST_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('Fase 4 — Google OAuth Crypto & Sync Helpers', () => {
  it('criptografa e descriptografa tokens com AES-256-GCM e IV único', () => {
    const secret = '1//0g_google_refresh_token_real_example';
    const enc1 = encryptOAuthToken(secret, TEST_KEY);
    const enc2 = encryptOAuthToken(secret, TEST_KEY);

    expect(enc1).toMatch(/^v1:/);
    expect(enc1).not.toContain(secret);
    expect(enc1).not.toBe(enc2); // IV aleatório por gravação
    expect(decryptOAuthToken(enc1, TEST_KEY)).toBe(secret);
    expect(decryptOAuthToken(enc2, TEST_KEY)).toBe(secret);
  });

  it('rejeita token adulterado (integridade GCM)', () => {
    const enc = encryptOAuthToken('ya29.a0_access_token', TEST_KEY);
    const parts = enc.split(':');
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3].slice(0, -2)}AA`;
    expect(() => decryptOAuthToken(tampered, TEST_KEY)).toThrow();
  });

  it('gera par PKCE S256 e state anti-CSRF válidos', () => {
    const state = generateOAuthState();
    const { codeVerifier, codeChallenge } = generatePkcePair();
    expect(state.length).toBeGreaterThanOrEqual(30);
    expect(codeVerifier.length).toBeGreaterThanOrEqual(43);
    expect(codeChallenge).not.toBe(codeVerifier);
    expect(codeChallenge).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('classifica prioridades do Gmail com precisão para rotina do Abimael', () => {
    expect(
      classifyGmailPriorityBucket({
        from: 'RH TOPPAN <rh@toppan.com.br>',
        subject: 'Holerite Dezembro',
        snippet: 'Seu demonstrativo está disponível.',
      }),
    ).toBe('urgente');

    expect(
      classifyGmailPriorityBucket({
        from: 'Banco Inter <fatura@inter.co>',
        subject: 'Sua fatura fechou',
        snippet: 'Vencimento em 10/01.',
      }),
    ).toBe('acao');

    expect(
      classifyGmailPriorityBucket({
        from: 'Loja X <ofertas@lojax.com>',
        subject: 'Cupom 50% OFF',
        snippet: 'Aproveite a promoção',
        labels: ['CATEGORY_PROMOTIONS'],
      }),
    ).toBe('excluir');
  });

  it('monta URL de autorização Google com PKCE S256, offline e escopos oficiais', () => {
    process.env.GOOGLE_OAUTH_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
    const urlStr = buildGoogleAuthUrl({
      state: 'state_abc',
      codeChallenge: 'challenge_xyz',
      redirectUri: 'https://medusa-livid-iota.vercel.app/api/google/oauth/callback',
    });
    const u = new URL(urlStr);
    expect(u.origin).toBe('https://accounts.google.com');
    expect(u.searchParams.get('access_type')).toBe('offline');
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(u.searchParams.get('state')).toBe('state_abc');
    expect(u.searchParams.get('scope')).toBe(GOOGLE_OAUTH_SCOPES.join(' '));
  });
});

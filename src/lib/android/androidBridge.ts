/**
 * MEDUSA — Ponte Backend Android Nativo (Fase 5B)
 *
 * Responsável por:
 * - Autenticação de aparelhos Android via token revogável com hash SHA-256 (nunca texto puro no banco).
 * - Filtro duplo anti-OTP / 2FA e anti-PII para notificações capturadas pelo NotificationListenerService.
 * - Classificação limpa por domínio (finance, work, education, health, message, general).
 */

import { createHash, randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { shieldSensitivePayload } from '@/lib/security/aiPrivacyShield';

export interface AndroidDeviceLinkRow {
  id: string;
  owner_key: string;
  device_name: string;
  device_model: string | null;
  allowed_packages: string[];
  dnd_sync_enabled: boolean;
  health_connect_enabled: boolean;
  is_active: boolean;
  last_seen_at: string | null;
  created_at: string;
}

export function generateAndroidDeviceToken(): { plaintext: string; hash: string } {
  const plaintext = `medusa_and_${randomBytes(24).toString('base64url')}`;
  return { plaintext, hash: hashAndroidDeviceToken(plaintext) };
}

export function hashAndroidDeviceToken(token: string): string {
  return createHash('sha256').update(String(token || '').trim(), 'utf8').digest('hex');
}

export async function authenticateAndroidDevice(
  req: NextRequest,
): Promise<AndroidDeviceLinkRow | null> {
  const auth = (req.headers.get('authorization') || '').trim();
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const rawToken = auth.slice(7).trim();
  if (rawToken.length < 24) return null;

  const hash = hashAndroidDeviceToken(rawToken);
  const rows = await sbRest<AndroidDeviceLinkRow[]>(
    `android_device_links?token_hash=eq.${encodeURIComponent(hash)}&is_active=eq.true&limit=1`,
  ).catch(() => []);

  if (!Array.isArray(rows) || rows.length === 0) return null;
  const device = rows[0];

  // Atualiza heartbeat em background (best-effort)
  void sbRest(`android_device_links?id=eq.${encodeURIComponent(device.id)}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: { last_seen_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  }).catch(() => null);

  return device;
}

/**
 * Filtro rígido anti-OTP / 2FA: códigos de autenticação NUNCA sobem para o banco.
 */
export function isOtpOrSecurityCode(title: string, body: string): boolean {
  const text = `${title} ${body}`.toLowerCase();
  if (
    /(c[oó]digo de verifica[çc][ãa]o|c[oó]digo de seguran[çc]a|verification code|security code|one[- ]time password|\botp\b|2fa|token de acesso|n[ãa]o compartilhe este c[oó]digo|nao compartilhe este codigo|seu c[oó]digo [eé]|c[oó]digo sms|senha tempor[aá]ria|confirmar login)/.test(
      text,
    )
  ) {
    return true;
  }
  // Padrão explícito de "código: 123456" ou "code 123-456"
  if (/(c[oó]digo|code|pin|token)\s*[:#-]?\s*\d{4,8}\b/.test(text)) {
    return true;
  }
  return false;
}

export function sanitizeCapturedAndroidNotification(
  title: string,
  body: string,
): { title: string; body: string } {
  const safeTitle = shieldSensitivePayload(String(title || '').slice(0, 120)).shieldedText;
  const safeBody = shieldSensitivePayload(String(body || '').slice(0, 280)).shieldedText;
  return { title: safeTitle, body: safeBody };
}

export function classifyAndroidNotificationCategory(
  packageName: string,
  title: string,
  body: string,
): 'finance' | 'work' | 'education' | 'health' | 'message' | 'general' {
  const pkg = String(packageName || '').toLowerCase();
  const text = `${title} ${body}`.toLowerCase();

  if (
    pkg.includes('inter') ||
    pkg.includes('nu.production') ||
    pkg.includes('picpay') ||
    /(fatura|pix|compra aprovada|boleto|vencimento|cart[ãa]o)/.test(text)
  ) {
    return 'finance';
  }
  if (/(toppan|\brh\b|ciee|holerite|reuni[ãa]o)/.test(text)) {
    return 'work';
  }
  if (/(cruzeiro|blackboard|unicid|prova|aula|enem)/.test(text)) {
    return 'education';
  }
  if (pkg.includes('health') || pkg.includes('fitness') || pkg.includes('zepp') || /(sono|passos|treino|consulta|exame)/.test(text)) {
    return 'health';
  }
  if (pkg.includes('whatsapp') || pkg.includes('telegram') || pkg.includes('gm')) {
    return 'message';
  }
  return 'general';
}

export async function getAndroidBridgeOverview(ownerKey = FINANCE_OWNER_KEY) {
  const [devices, latestHealth, recentNotifications, pendingCommands] = await Promise.all([
    sbRest<AndroidDeviceLinkRow[]>(
      `android_device_links?owner_key=eq.${encodeURIComponent(ownerKey)}&is_active=eq.true&order=created_at.desc&limit=10`,
    ).catch(() => []),
    sbRest<Array<Record<string, unknown>>>(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&order=snapshot_date.desc&limit=7`,
    ).catch(() => []),
    sbRest<Array<Record<string, unknown>>>(
      `android_captured_notifications?owner_key=eq.${encodeURIComponent(ownerKey)}&order=posted_at.desc&limit=15`,
    ).catch(() => []),
    sbRest<Array<Record<string, unknown>>>(
      `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&status=eq.pending&order=created_at.desc&limit=5`,
    ).catch(() => []),
  ]);

  return {
    devices: Array.isArray(devices) ? devices : [],
    latestHealth: Array.isArray(latestHealth) ? latestHealth : [],
    recentNotifications: Array.isArray(recentNotifications) ? recentNotifications : [],
    pendingCommands: Array.isArray(pendingCommands) ? pendingCommands : [],
  };
}
